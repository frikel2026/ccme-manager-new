/**
 * Excel column → DB column mapping for client import
 * DB uses French column names from the live schema
 */

export const EXCEL_TO_DB_MAP: Record<string, string> = {
  CSOCIETE: "client_code",
  ISOCIETE: "raison_sociale",
  SSOCIAL: "adresse",
  FORM_JURID: "forme_juridique",
  ACTIVITE: "activite",
  CPOSTAL: "postal_code",
  DEXERCIC: "cloture_exercice",
  DCREATIO: "incorporation_date",
  TELEPHONE: "telephone",
  EMAIL: "email",
  FAX: "fax",
  RC: "rc",
  IF: "if_fiscal",
  PERSONPHYS: "is_individual",
  TVA: "regime_tva",
  IGR: "income_tax_regime",
  VILLE: "ville",
  CNSS: "cnss",
  PATENTE: "patente",
  REGIME: "regime_fiscal",
  BILAN: "balance_sheet_regime",
  ICE_STE: "ice",
};

export const CREDENTIAL_COLUMNS: Record<string, { portal: string; field: "login" | "password" }> = {
  DGI_LOGIN: { portal: "dgi", field: "login" },
  DGI_PASSWORD: { portal: "dgi", field: "password" },
  DGI_ADMIN_LOGIN: { portal: "dgi_admin", field: "login" },
  DGI_ADMIN_PASSWORD: { portal: "dgi_admin", field: "password" },
  CNSS_LOGIN: { portal: "cnss", field: "login" },
  CNSS_PASSWORD: { portal: "cnss", field: "password" },
  ANAPEC_LOGIN: { portal: "anapec", field: "login" },
  ANAPEC_PASSWORD: { portal: "anapec", field: "password" },
};

export const TEXT_FIELDS = new Set([
  "ice", "if_fiscal", "rc", "cnss", "patente", "telephone", "postal_code", "tp", "fax",
]);

export function normalizeText(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = String(value).trim().replace(/\s{2,}/g, " ");
  return str;
}

export function normalizeForTextField(value: unknown): string {
  const str = normalizeText(value);
  return str;
}

export interface ImportRowValidation {
  row_number: number;
  raw_data: Record<string, unknown>;
  mapped_data: Record<string, unknown>;
  credentials: Record<string, { login?: string; password?: string }>;
  errors: string[];
  warnings: string[];
  duplicate_of?: number;
  status: "valid" | "warning" | "error" | "duplicate";
}

export function validateImportRow(
  row: Record<string, unknown>,
  rowIndex: number,
  duplicateIndex: ClientDuplicateIndex
): ImportRowValidation {
  const result: ImportRowValidation = {
    row_number: rowIndex,
    raw_data: { ...row },
    mapped_data: {},
    credentials: {},
    errors: [],
    warnings: [],
    status: "valid",
  };

  for (const [excelCol, dbCol] of Object.entries(EXCEL_TO_DB_MAP)) {
    const rawVal = row[excelCol];
    if (rawVal === null || rawVal === undefined || rawVal === "") continue;

    if (TEXT_FIELDS.has(dbCol)) {
      result.mapped_data[dbCol] = normalizeForTextField(rawVal);
    } else if (dbCol === "is_individual") {
      const v = String(rawVal).trim().toUpperCase();
      result.mapped_data[dbCol] = v === "OUI" || v === "1" || v === "TRUE" || v === "O";
    } else if (dbCol === "incorporation_date") {
      const parsed = parseExcelDate(rawVal);
      if (parsed) result.mapped_data[dbCol] = parsed;
    } else {
      result.mapped_data[dbCol] = normalizeText(rawVal);
    }
  }

  for (const [excelCol, config] of Object.entries(CREDENTIAL_COLUMNS)) {
    const rawVal = row[excelCol];
    if (rawVal === null || rawVal === undefined || rawVal === "") continue;
    if (!result.credentials[config.portal]) {
      result.credentials[config.portal] = {};
    }
    result.credentials[config.portal][config.field] = normalizeText(rawVal);
  }

  if (!result.mapped_data.raison_sociale) {
    result.errors.push("Nom de société (ISOCIETE) est obligatoire");
  }

  if (result.mapped_data.email) {
    const emailStr = String(result.mapped_data.email);
    if (emailStr && !emailStr.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      result.warnings.push(`Email format invalide: ${emailStr}`);
    }
  }

  const ice = String(result.mapped_data.ice || "");
  const ifFiscal = String(result.mapped_data.if_fiscal || "");
  const rc = String(result.mapped_data.rc || "");
  const clientCode = String(result.mapped_data.client_code || "");
  const raisonSociale = String(result.mapped_data.raison_sociale || "").toLowerCase();
  const ville = String(result.mapped_data.ville || "").toLowerCase();

  const duplicateId = duplicateIndex.find({
    ice,
    if_fiscal: ifFiscal,
    rc,
    client_code: clientCode,
    raison_sociale: raisonSociale,
    ville,
  });

  if (duplicateId != null) {
    result.duplicate_of = duplicateId;
    result.status = "duplicate";
  }

  if (result.errors.length > 0) {
    result.status = "error";
  } else if (result.status !== "duplicate" && result.warnings.length > 0) {
    result.status = "warning";
  }

  return result;
}

export type ExistingClientRef = {
  id: number;
  ice: string | null;
  if_fiscal: string | null;
  rc: string | null;
  client_code: string | null;
  raison_sociale: string | null;
  ville: string | null;
};

export type ClientDuplicateIndex = {
  find: (keys: {
    ice: string;
    if_fiscal: string;
    rc: string;
    client_code: string;
    raison_sociale: string;
    ville: string;
  }) => number | undefined;
};

/** Index O(1) pour détection doublons (évite boucle n×m). */
export function buildClientDuplicateIndex(clients: ExistingClientRef[]): ClientDuplicateIndex {
  const byIce = new Map<string, number>();
  const byIf = new Map<string, number>();
  const byRc = new Map<string, number>();
  const byCode = new Map<string, number>();
  const byNameCity = new Map<string, number>();

  for (const c of clients) {
    if (c.ice) byIce.set(c.ice, c.id);
    if (c.if_fiscal) byIf.set(c.if_fiscal, c.id);
    if (c.rc) byRc.set(c.rc, c.id);
    if (c.client_code) byCode.set(c.client_code, c.id);
    if (c.raison_sociale) {
      const key = `${c.raison_sociale.toLowerCase()}|${(c.ville || "").toLowerCase()}`;
      byNameCity.set(key, c.id);
    }
  }

  return {
    find(keys) {
      if (keys.ice && byIce.has(keys.ice)) return byIce.get(keys.ice);
      if (keys.if_fiscal && byIf.has(keys.if_fiscal)) return byIf.get(keys.if_fiscal);
      if (keys.rc && byRc.has(keys.rc)) return byRc.get(keys.rc);
      if (keys.client_code && byCode.has(keys.client_code)) return byCode.get(keys.client_code);
      const nameKey = `${keys.raison_sociale}|${keys.ville}`;
      if (keys.raison_sociale && byNameCity.has(nameKey)) return byNameCity.get(nameKey);
      return undefined;
    },
  };
}

function parseExcelDate(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === "number") {
    const excelEpoch = new Date(1899, 11, 30);
    const date = new Date(excelEpoch.getTime() + value * 86400000);
    return date.toISOString().slice(0, 10);
  }
  const str = String(value).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return isoMatch[0];
  const frMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (frMatch) return `${frMatch[3]}-${frMatch[2]}-${frMatch[1]}`;
  return null;
}
