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

export function validateSupabasePublicConfig():
  | { ok: true; config: SupabasePublicConfig }
  | { ok: false; reason: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

  if (!url || !anonKey) {
    return { ok: false, reason: SUPABASE_CONFIG_ERROR_FR };
  }

  if (!isValidPublicSupabaseUrl(url)) {
    return { ok: false, reason: SUPABASE_CONFIG_ERROR_FR };
  }

  if (!isValidAnonKey(anonKey)) {
    return { ok: false, reason: SUPABASE_CONFIG_ERROR_FR };
  }

  return { ok: true, config: { url, anonKey } };
}

export function isSupabasePublicConfigured(): boolean {
  return validateSupabasePublicConfig().ok;
}

export function validateSupabaseAdminConfig():
  | { ok: true; config: SupabaseAdminConfig }
  | { ok: false; reason: string } {
  const url = process.env.SUPABASE_URL?.trim() ?? "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";

  if (!url || !serviceRoleKey) {
    return {
      ok: false,
      reason:
        "Configuration Supabase serveur manquante : SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY requis dans .env.local.",
    };
  }

  if (!isValidPublicSupabaseUrl(url)) {
    return { ok: false, reason: "SUPABASE_URL invalide dans .env.local." };
  }

  if (!isValidServiceRoleKey(serviceRoleKey)) {
    return {
      ok: false,
      reason: "SUPABASE_SERVICE_ROLE_KEY invalide dans .env.local.",
    };
  }

  return { ok: true, config: { url, serviceRoleKey } };
}

export function isSupabaseAdminConfigured(): boolean {
  return validateSupabaseAdminConfig().ok;
}

/**
 * Convertit les erreurs réseau Supabase (URL placeholder, DNS, CORS) en message clair.
 */
export function formatSupabaseAuthError(error: unknown): string {
  if (error instanceof TypeError) {
    const msg = error.message.toLowerCase();
    if (msg.includes("fetch") || msg.includes("network")) {
      return SUPABASE_CONFIG_ERROR_FR;
    }
  }

  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    if (
      msg.includes("networkerror") ||
      msg.includes("failed to fetch") ||
      msg.includes("fetch failed")
    ) {
      return SUPABASE_CONFIG_ERROR_FR;
    }
    return error.message;
  }

  return "Une erreur inattendue s'est produite.";
}
