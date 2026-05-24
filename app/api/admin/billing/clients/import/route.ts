import { NextResponse } from "next/server";
import { requireStaffAdminApi } from "@/lib/billing/api-auth";
import {
  EXCEL_TO_DB_MAP,
  CREDENTIAL_COLUMNS,
  validateImportRow,
  normalizeForTextField,
  buildClientDuplicateIndex,
  type ExistingClientRef,
} from "@/lib/billing/excel-mapping";
import { encrypt } from "@/lib/billing/crypto";
import type { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const maxDuration = 120;

async function loadAllClientsForImport(
  admin: ReturnType<typeof createAdminClient>
): Promise<ExistingClientRef[]> {
  const all: ExistingClientRef[] = [];
  const pageSize = 1000;
  let from = 0;

  while (true) {
    const { data, error } = await admin
      .from("clients")
      .select("id, ice, if_fiscal, rc, client_code, raison_sociale, ville")
      .range(from, from + pageSize - 1);

    if (error) throw new Error(`Lecture clients: ${error.message}`);

    const batch = (data ?? []) as ExistingClientRef[];
    all.push(...batch);
    if (batch.length < pageSize) break;
    from += pageSize;
  }

  return all;
}

async function parseExcelFile(buffer: Buffer) {
  const XLSX = await import("xlsx");
  const workbook = XLSX.read(buffer, { type: "buffer", cellText: true, cellDates: false });

  const sheetName =
    workbook.SheetNames.find(
      (s) => s.toUpperCase().includes("SOCIETE") || s.toUpperCase().includes("SOCIÉTÉ")
    ) || workbook.SheetNames[0];

  const sheet = workbook.Sheets[sheetName];
  const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, {
    raw: true,
    defval: "",
  });

  return { rows, sheetName };
}

export async function POST(request: Request) {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action") || "validate";

  const formData = await request.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ ok: false, error: "Fichier Excel requis" }, { status: 400 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const { rows, sheetName } = await parseExcelFile(buffer);

    if (rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Fichier vide ou format invalide" },
        { status: 400 }
      );
    }

    const headers = Object.keys(rows[0]);
    const mappedHeaders = headers.filter((h) => h in EXCEL_TO_DB_MAP || h in CREDENTIAL_COLUMNS);
    const unmappedHeaders = headers.filter(
      (h) => !(h in EXCEL_TO_DB_MAP) && !(h in CREDENTIAL_COLUMNS)
    );

    const existingClients = await loadAllClientsForImport(ctx.admin);
    const duplicateIndex = buildClientDuplicateIndex(existingClients);

    const validationResults = rows.map((row, idx) =>
      validateImportRow(row, idx + 1, duplicateIndex)
    );

    const summary = {
      total_rows: validationResults.length,
      valid: validationResults.filter((r) => r.status === "valid").length,
      warnings: validationResults.filter((r) => r.status === "warning").length,
      errors: validationResults.filter((r) => r.status === "error").length,
      duplicates: validationResults.filter((r) => r.status === "duplicate").length,
      headers: { mapped: mappedHeaders, unmapped: unmappedHeaders },
      sheet_name: sheetName,
      has_credentials: headers.some((h) => h in CREDENTIAL_COLUMNS),
    };

    if (action === "validate") {
      return NextResponse.json({
        ok: true,
        summary,
        rows: validationResults.map((r) => ({
          row_number: r.row_number,
          status: r.status,
          company_name: r.mapped_data.raison_sociale || "",
          client_code: r.mapped_data.client_code || "",
          errors: r.errors,
          warnings: r.warnings,
          duplicate_of: r.duplicate_of,
        })),
      });
    }

    // action === "import"
    const { data: batch } = await ctx.admin
      .from("client_import_batches")
      .insert({
        file_name: file.name,
        total_rows: validationResults.length,
        status: "processing",
        imported_by: ctx.session.userId,
      })
      .select("id")
      .single();

    if (!batch) {
      return NextResponse.json(
        { ok: false, error: "Impossible de créer le batch d'import" },
        { status: 500 }
      );
    }

    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;

    for (const validation of validationResults) {
      if (validation.status === "error") {
        await logImport(ctx.admin, batch.id, validation, "error", validation.errors.join("; "));
        errorCount++;
        continue;
      }

      const mappedData = validation.mapped_data;
      mappedData.name = mappedData.raison_sociale || "";
      mappedData.import_batch_id = batch.id;
      mappedData.source_file_name = file.name;
      mappedData.imported_at = new Date().toISOString();
      mappedData.imported_by = ctx.session.userId;
      mappedData.updated_at = new Date().toISOString();

      const rawDataForStorage = { ...validation.raw_data };
      for (const credCol of Object.keys(CREDENTIAL_COLUMNS)) {
        if (credCol.includes("PASSWORD")) {
          delete rawDataForStorage[credCol];
        }
      }
      mappedData.raw_import_data = rawDataForStorage;

      try {
        if (validation.duplicate_of) {
          const updateFields: Record<string, unknown> = {};
          for (const [key, value] of Object.entries(mappedData)) {
            if (value !== null && value !== undefined && value !== "" && key !== "raw_import_data") {
              updateFields[key] = value;
            }
          }
          updateFields.raw_import_data = rawDataForStorage;
          updateFields.updated_at = new Date().toISOString();

          await ctx.admin.from("clients").update(updateFields).eq("id", validation.duplicate_of);

          await handleCredentials(
            ctx.admin,
            validation.duplicate_of,
            validation.credentials,
            ctx.session.userId
          );
          await logImport(ctx.admin, batch.id, validation, "updated", "Client mis à jour");
          updatedCount++;
        } else {
          const { data: newClient } = await ctx.admin
            .from("clients")
            .insert(mappedData)
            .select("id")
            .single();

          if (newClient) {
            await handleCredentials(
              ctx.admin,
              newClient.id,
              validation.credentials,
              ctx.session.userId
            );
            await logImport(ctx.admin, batch.id, validation, "created", "Client créé");
            createdCount++;
          } else {
            await logImport(ctx.admin, batch.id, validation, "error", "Échec insertion");
            errorCount++;
          }
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Erreur inconnue";
        await logImport(ctx.admin, batch.id, validation, "error", msg);
        errorCount++;
      }
    }

    await ctx.admin
      .from("client_import_batches")
      .update({
        created_count: createdCount,
        updated_count: updatedCount,
        skipped_count: skippedCount,
        error_count: errorCount,
        warning_count: summary.warnings,
        status: "completed",
      })
      .eq("id", batch.id);

    return NextResponse.json({
      ok: true,
      batch_id: batch.id,
      summary: {
        ...summary,
        created: createdCount,
        updated: updatedCount,
        skipped: skippedCount,
        errors: errorCount,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur serveur";
    console.error("[clients/import]", message);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

async function handleCredentials(
  admin: ReturnType<typeof createAdminClient>,
  clientId: number,
  credentials: Record<string, { login?: string; password?: string }>,
  userId: string
) {
  for (const [portalType, creds] of Object.entries(credentials)) {
    if (!creds.login && !creds.password) continue;

    const { data: existing } = await admin
      .from("client_portal_credentials")
      .select("id")
      .eq("client_id", clientId)
      .eq("portal_type", portalType)
      .single();

    const payload: Record<string, unknown> = {
      client_id: clientId,
      portal_type: portalType,
      updated_by: userId,
      last_updated_at: new Date().toISOString(),
    };

    if (creds.login) payload.login = creds.login;
    if (creds.password) payload.password_encrypted = encrypt(creds.password);

    if (existing) {
      await admin.from("client_portal_credentials").update(payload).eq("id", existing.id);
      await admin.from("credential_audit_logs").insert({
        client_id: clientId,
        credential_id: existing.id,
        action: "updated",
        performed_by: userId,
      });
    } else {
      payload.created_by = userId;
      const { data: newCred } = await admin
        .from("client_portal_credentials")
        .insert(payload)
        .select("id")
        .single();
      if (newCred) {
        await admin.from("credential_audit_logs").insert({
          client_id: clientId,
          credential_id: newCred.id,
          action: "created",
          performed_by: userId,
        });
      }
    }
  }
}

async function logImport(
  admin: ReturnType<typeof createAdminClient>,
  batchId: string,
  validation: { row_number: number; mapped_data: Record<string, unknown>; raw_data: Record<string, unknown> },
  status: string,
  message: string
) {
  const rawClean = { ...validation.raw_data };
  for (const key of Object.keys(rawClean)) {
    if (key.includes("PASSWORD")) delete rawClean[key];
  }

  await admin.from("client_import_logs").insert({
    batch_id: batchId,
    row_number: validation.row_number,
    client_code: String(validation.mapped_data.client_code || ""),
    company_name: String(validation.mapped_data.raison_sociale || ""),
    status,
    message,
    raw_data: rawClean,
  });
}

export async function GET(request: Request) {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const batchId = searchParams.get("batch_id");

  if (batchId) {
    const { data: logs } = await ctx.admin
      .from("client_import_logs")
      .select("*")
      .eq("batch_id", batchId)
      .order("row_number", { ascending: true });
    return NextResponse.json({ ok: true, logs: logs || [] });
  }

  const { data: batches } = await ctx.admin
    .from("client_import_batches")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  return NextResponse.json({ ok: true, batches: batches || [] });
}
