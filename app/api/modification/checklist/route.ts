/**
 * POST /api/modification/checklist
 *
 * Corps :
 * {
 *   legalFormCode: string,
 *   modifications: Array<{ code: string; subtypeCode?: string | null }>,
 *   organizationId?: string
 * }
 *
 * Réponse :
 * {
 *   ok: boolean,
 *   isMixed: boolean,
 *   documents: ChecklistItem[],
 *   availableClauses: AvailableClause[]
 * }
 *
 * Ce endpoint est appelé côté serveur depuis ModificationRedactionStep
 * et ne doit jamais exposer la service role key côté navigateur.
 */

import { NextResponse } from "next/server";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { FormalityDocRequirement, ModificationInput } from "@/lib/modification-engine/types";
import { mergeRequirements } from "@/lib/modification-engine/merge-checklist";
import {
  loadAvailableClauses,
  resolveTemplates,
} from "@/lib/modification-engine/select-templates";

export const runtime = "nodejs";

const DEFAULT_ORG_ID =
  process.env.CCME_ORGANIZATION_ID ?? "00000000-0000-4000-8000-000000000001";

function jsonError(message: string, status: number, details?: unknown) {
  const payload: Record<string, unknown> = { error: message };
  if (process.env.NODE_ENV === "development" && details !== undefined) {
    payload.details = details;
  }
  return NextResponse.json(payload, { status });
}

type RequestBody = {
  legalFormCode: string;
  modifications: Array<{ code: string; subtypeCode?: string | null }>;
  organizationId?: string;
};

export async function POST(request: Request) {
  try {
    if (!isSupabaseAdminConfigured()) {
      return jsonError(
        "Supabase non configuré (SUPABASE_SERVICE_ROLE_KEY requis).",
        503
      );
    }

    const body = (await request.json()) as RequestBody;

    if (!Array.isArray(body.modifications) || body.modifications.length === 0) {
      return jsonError("Au moins une modification est requise.", 400);
    }

    const legalFormCode = body.legalFormCode?.trim() || "";
    const organizationId = body.organizationId ?? DEFAULT_ORG_ID;
    const isMixed = body.modifications.length > 1;

    // Construire la liste ModificationInput
    const modifications: ModificationInput[] = body.modifications.map((m, i) => ({
      id: `${m.code}-${i}`,
      code: m.code,
      subtypeCode: m.subtypeCode ?? null,
    }));

    const admin = createAdminClient();

    // ── 1. Charger les exigences de documents pour chaque modification ──────
    const requirementSets: {
      modification: ModificationInput;
      requirements: FormalityDocRequirement[];
    }[] = [];

    for (const mod of modifications) {
      const { data, error } = await admin
        .from("formality_document_requirements")
        .select(
          "modification_code, modification_subtype_code, legal_form_code, " +
            "document_type, document_label, is_required, is_default_checked, " +
            "can_be_unchecked, generation_order, requires_template, merge_key"
        )
        .eq("modification_code", mod.code)
        .eq("is_active", true)
        .or(
          [
            // Documents génériques (sans sous-type)
            `modification_subtype_code.is.null`,
            // Documents spécifiques au sous-type sélectionné
            mod.subtypeCode
              ? `modification_subtype_code.eq.${mod.subtypeCode}`
              : null,
          ]
            .filter(Boolean)
            .join(",")
        )
        .or(
          [
            "legal_form_code.is.null",
            legalFormCode ? `legal_form_code.eq.${legalFormCode}` : null,
          ]
            .filter(Boolean)
            .join(",")
        )
        .order("generation_order", { ascending: true });

      if (error) {
        return jsonError(
          `Erreur chargement documents pour ${mod.code}: ${error.message}`,
          500,
          error
        );
      }

      requirementSets.push({
        modification: mod,
        requirements: (data ?? []) as unknown as FormalityDocRequirement[],
      });
    }

    // ── 2. Fusionner les checklists ──────────────────────────────────────
    let merged = mergeRequirements(requirementSets);

    // Fallback : si Supabase est vide pour cette modification, ne pas renvoyer de liste vide
    if (merged.length === 0) {
      return NextResponse.json({
        ok: true,
        isMixed,
        documents: [],
        availableClauses: [],
        warning:
          "Aucune exigence de document configurée pour ce contexte. " +
          "Appliquez supabase/012_seed_modification_documents.sql.",
      });
    }

    // ── 3. Résoudre les templates ─────────────────────────────────────────
    merged = await resolveTemplates(
      admin,
      organizationId,
      legalFormCode,
      modifications,
      merged
    );

    // ── 4. Charger les clauses disponibles ───────────────────────────────
    const availableClauses = await loadAvailableClauses(
      admin,
      modifications,
      legalFormCode
    );

    return NextResponse.json({
      ok: true,
      isMixed,
      documents: merged,
      availableClauses,
    });
  } catch (e) {
    return jsonError(
      e instanceof Error ? e.message : "Erreur serveur",
      500,
      e
    );
  }
}
