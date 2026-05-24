import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { mockDocuments } from "@/lib/mock/data";
import { getGedConnectionStatus, shouldUseMockGed } from "./connection";
import type { GedConnectionStatus, GedDocument, GedDocumentLinkType } from "./types";

type RepoRow = {
  id: string;
  client_id: string | null;
  dossier_id: string | null;
  obligation_id: string | null;
  category: string | null;
  file_name: string;
  mime_type: string | null;
  file_extension: string | null;
  file_size_bytes: number | null;
  storage_path: string | null;
  is_confidential: boolean;
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  clients?: { name: string } | { name: string }[] | null;
};

function clientNameFromRow(row: RepoRow): string | null {
  const c = row.clients;
  if (!c) return null;
  if (Array.isArray(c)) return c[0]?.name ?? null;
  return c.name ?? null;
}

function buildLinks(row: RepoRow): GedDocument["links"] {
  const links: GedDocument["links"] = [];
  if (row.client_id) {
    links.push({ type: "client", label: "Client", href: "/admin/clients" });
  }
  if (row.dossier_id) {
    links.push({ type: "dossier", label: "Dossier", href: `/admin/dossiers/${row.dossier_id}` });
  }
  if (row.obligation_id) {
    links.push({
      type: "obligation",
      label: "Obligation",
      href: `/admin/obligations/${row.obligation_id}`,
    });
  }
  const meta = row.metadata ?? {};
  if (meta.invoice_id) {
    links.push({ type: "invoice", label: "Facture", href: "/admin/facturation/factures" });
  }
  if (meta.legal_act_id) {
    links.push({ type: "legal_act", label: "Acte juridique", href: "/admin/actes-juridiques" });
  }
  if (meta.accounting_dossier_id) {
    links.push({
      type: "accounting",
      label: "Comptabilité",
      href: `/admin/comptabilite/dossiers/${meta.accounting_dossier_id}`,
    });
  }
  return links;
}

function mapRow(row: RepoRow): GedDocument {
  const meta = row.metadata ?? {};
  const tags = Array.isArray(meta.tags) ? (meta.tags as string[]) : [];
  return {
    id: row.id,
    fileName: row.file_name,
    category: row.category ?? "autre",
    mimeType: row.mime_type ?? "application/octet-stream",
    fileExtension: row.file_extension,
    fileSizeBytes: row.file_size_bytes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    clientId: row.client_id,
    clientName: clientNameFromRow(row),
    dossierId: row.dossier_id,
    obligationId: row.obligation_id,
    isConfidential: row.is_confidential,
    storagePath: row.storage_path,
    tags,
    isPinned: Boolean(meta.is_pinned),
    links: buildLinks(row),
  };
}

function mockToGed(): GedDocument[] {
  return mockDocuments.map((d) => ({
    id: d.id,
    fileName: d.name,
    category: d.category,
    mimeType: "application/pdf",
    fileExtension: "pdf",
    fileSizeBytes: 240_000,
    createdAt: d.uploadedAt,
    updatedAt: d.uploadedAt,
    clientId: null,
    clientName: null,
    dossierId: null,
    obligationId: null,
    isConfidential: false,
    storagePath: null,
    tags: [],
    isPinned: d.id === "doc-001",
    links: [
      { type: "dossier" as GedDocumentLinkType, label: "Dossiers", href: "/admin/dossiers" },
    ],
  }));
}

export async function loadGedDocuments(): Promise<{
  connection: GedConnectionStatus;
  documents: GedDocument[];
  error: string | null;
}> {
  const connection = await getGedConnectionStatus();

  if (shouldUseMockGed(connection)) {
    return {
      connection: connection.mode === "mock" && connection.reason === "unconfigured"
        ? { mode: "mock", reason: "demo_data" }
        : connection,
      documents: mockToGed(),
      error: null,
    };
  }

  if (connection.mode === "supabase" && !connection.tablesReady) {
    return {
      connection,
      documents: mockToGed(),
      error: "Table documents_repository absente — exécutez la migration Supabase (999_activate_all_ccme_services.sql). Données de démonstration affichées.",
    };
  }

  if (!isSupabaseAdminConfigured()) {
    return { connection, documents: mockToGed(), error: null };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("documents_repository_list")
    .select(
      "id, client_id, dossier_id, obligation_id, category, file_name, mime_type, file_extension, file_size_bytes, storage_path, is_confidential, metadata, created_at, updated_at"
    )
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) {
    const missing = /schema cache|does not exist/i.test(error.message);
    return {
      connection: missing
        ? { mode: "supabase", tablesReady: false, reason: "schema_missing" }
        : connection,
      documents: mockToGed(),
      error: error.message,
    };
  }

  const documents = (data ?? []).map((row) => mapRow(row as RepoRow));
  return { connection, documents, error: null };
}
