export type GedDocumentLinkType =
  | "client"
  | "dossier"
  | "obligation"
  | "invoice"
  | "legal_act"
  | "accounting"
  | "other";

export type GedDocument = {
  id: string;
  fileName: string;
  category: string;
  mimeType: string;
  fileExtension: string | null;
  fileSizeBytes: number | null;
  createdAt: string;
  updatedAt: string;
  clientId: string | null;
  clientName: string | null;
  dossierId: string | null;
  obligationId: string | null;
  isConfidential: boolean;
  storagePath: string | null;
  tags: string[];
  isPinned: boolean;
  links: { type: GedDocumentLinkType; label: string; href: string }[];
};

export type GedConnectionStatus =
  | { mode: "mock"; reason: "unconfigured" }
  | { mode: "mock"; reason: "demo_data" }
  | { mode: "supabase"; tablesReady: true }
  | { mode: "supabase"; tablesReady: false; reason: "schema_missing" };
