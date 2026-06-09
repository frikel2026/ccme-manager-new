/** Message affiché lorsque les variables publiques Supabase sont absentes. */
export const SUPABASE_MISSING_ENV_FR =
  "Supabase non configuré : variables d'environnement manquantes";

/** Message affiché côté client lorsque Supabase n'est pas utilisable. */
export const SUPABASE_CONFIG_ERROR_FR =
  "Configuration Supabase manquante ou incorrecte. Vérifiez .env.local.";

const PLACEHOLDER_PATTERN =
  /xxxx|xxx+|your-project|your_project|TON-PROJET|TON_ANON_KEY|TON_SERVICE_ROLE_KEY|example\.com|placeholder|changeme|replace/i;

export type SupabasePublicConfig = {
  url: string;
  anonKey: string;
};

export type SupabaseAdminConfig = {
  url: string;
  serviceRoleKey: string;
};

export type SupabaseConfigDiagnostics = {
  publicConfigured: boolean;
  adminConfigured: boolean;
  publicMessage: string | null;
  adminMessage: string | null;
  startupMessage: string | null;
  urlPresent: boolean;
  anonKeyPresent: boolean;
  serviceRoleKeyPresent: boolean;
  urlHost: string | null;
};

function isPlaceholder(value: string): boolean {
  return PLACEHOLDER_PATTERN.test(value);
}

function isValidPublicSupabaseUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.endsWith(".supabase.co") &&
      parsed.hostname.length > ".supabase.co".length &&
      !isPlaceholder(url)
    );
  } catch {
    return false;
  }
}

function isValidAnonKey(key: string): boolean {
  if (isPlaceholder(key)) return false;
  if (key.startsWith("eyJ") && key.length > 100) return true;
  if (key.startsWith("sb_publishable_") && key.length > 20) return true;
  return false;
}

function isValidServiceRoleKey(key: string): boolean {
  if (isPlaceholder(key)) return false;
  if (key.startsWith("eyJ") && key.length > 100) return true;
  if (key.startsWith("sb_secret_") && key.length > 20) return true;
  return false;
}

function resolvePublicUrl(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
}

function resolveAnonKey(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ??
    ""
  );
}

function resolveAdminUrl(): string {
  return process.env.SUPABASE_URL?.trim() ?? resolvePublicUrl();
}

export function validateSupabasePublicConfig():
  | { ok: true; config: SupabasePublicConfig }
  | { ok: false; reason: string } {
  const url = resolvePublicUrl();
  const anonKey = resolveAnonKey();

  if (!url || !anonKey) {
    return { ok: false, reason: SUPABASE_MISSING_ENV_FR };
  }

  if (!isValidPublicSupabaseUrl(url)) {
    return {
      ok: false,
      reason:
        "Supabase non configuré : NEXT_PUBLIC_SUPABASE_URL invalide (attendu https://<ref>.supabase.co).",
    };
  }

  if (!isValidAnonKey(anonKey)) {
    return {
      ok: false,
      reason:
        "Supabase non configuré : NEXT_PUBLIC_SUPABASE_ANON_KEY invalide ou placeholder.",
    };
  }

  return { ok: true, config: { url, anonKey } };
}

export function isSupabasePublicConfigured(): boolean {
  return validateSupabasePublicConfig().ok;
}

export function validateSupabaseAdminConfig():
  | { ok: true; config: SupabaseAdminConfig }
  | { ok: false; reason: string } {
  const url = resolveAdminUrl();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";

  if (!url || !serviceRoleKey) {
    return {
      ok: false,
      reason:
        "Configuration Supabase serveur manquante : SUPABASE_URL (ou NEXT_PUBLIC_SUPABASE_URL) et SUPABASE_SERVICE_ROLE_KEY requis dans .env.local.",
    };
  }

  if (!isValidPublicSupabaseUrl(url)) {
    return { ok: false, reason: "SUPABASE_URL invalide dans .env.local." };
  }

  if (!isValidServiceRoleKey(serviceRoleKey)) {
    return {
      ok: false,
      reason: "SUPABASE_SERVICE_ROLE_KEY invalide ou placeholder dans .env.local.",
    };
  }

  return { ok: true, config: { url, serviceRoleKey } };
}

export function isSupabaseAdminConfigured(): boolean {
  return validateSupabaseAdminConfig().ok;
}

/** Message bandeau au démarrage (null = OK). */
export function getSupabaseStartupMessage(): string | null {
  const url = resolvePublicUrl();
  const anonKey = resolveAnonKey();
  if (!url || !anonKey) return SUPABASE_MISSING_ENV_FR;
  const validated = validateSupabasePublicConfig();
  return validated.ok ? null : validated.reason;
}

export function getSupabaseConfigDiagnostics(): SupabaseConfigDiagnostics {
  const url = resolvePublicUrl();
  const anonKey = resolveAnonKey();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
  const publicResult = validateSupabasePublicConfig();
  const adminResult = validateSupabaseAdminConfig();

  let urlHost: string | null = null;
  try {
    urlHost = url ? new URL(url).hostname : null;
  } catch {
    urlHost = null;
  }

  return {
    publicConfigured: publicResult.ok,
    adminConfigured: adminResult.ok,
    publicMessage: publicResult.ok ? null : publicResult.reason,
    adminMessage: adminResult.ok ? null : adminResult.reason,
    startupMessage: getSupabaseStartupMessage(),
    urlPresent: Boolean(url),
    anonKeyPresent: Boolean(anonKey),
    serviceRoleKeyPresent: Boolean(serviceRoleKey),
    urlHost,
  };
}

/**
 * Convertit les erreurs réseau Supabase (URL placeholder, DNS, CORS) en message clair.
 */
export function formatSupabaseAuthError(error: unknown): string {
  if (error instanceof TypeError) {
    const msg = error.message.toLowerCase();
    if (msg.includes("fetch") || msg.includes("network")) {
      return `${SUPABASE_CONFIG_ERROR_FR} Cause probable : connexion réseau ou URL Supabase incorrecte.`;
    }
  }

  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    if (
      msg.includes("networkerror") ||
      msg.includes("failed to fetch") ||
      msg.includes("fetch failed")
    ) {
      return `${SUPABASE_CONFIG_ERROR_FR} Cause probable : connexion réseau ou URL Supabase incorrecte.`;
    }
    return error.message;
  }

  return "Une erreur inattendue s'est produite.";
}

/** En-têtes proxy / Next → pathname courant pour les Server Components. */
export function readRequestPathname(headerList: Headers): string {
  const candidates = [
    headerList.get("x-pathname"),
    headerList.get("x-middleware-rewrite"),
    headerList.get("x-invoke-path"),
    headerList.get("next-url"),
  ];

  for (const raw of candidates) {
    if (!raw) continue;
    try {
      if (raw.startsWith("http://") || raw.startsWith("https://")) {
        return new URL(raw).pathname;
      }
    } catch {
      /* ignore */
    }
    return raw.split("?")[0];
  }

  return "";
}

export const ADMIN_PATHNAME_COOKIE = "ccme-admin-pathname";

export function withPathnameHeader(request: Request, pathname: string): Headers {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);
  return requestHeaders;
}

/** CCME Copilot — configuration et validation (lib/ai/copilot-config.ts). */
export {
  getCopilotConfig,
  getCopilotOrganizationId,
  isCopilotEnabled,
  validateCopilotReady,
} from "@/lib/ai/copilot-config";
export type { CopilotConfig, CopilotReadyResult } from "@/lib/ai/copilot-config";
