/** Message d'erreur Supabase lisible (détail complet en développement). */
export function formatSupabaseError(
  error: unknown,
  fallback = "Erreur de chargement"
): string {
  if (!error || typeof error !== "object") {
    return error instanceof Error ? error.message : fallback;
  }

  const err = error as {
    message?: string;
    code?: string;
    details?: string;
    hint?: string;
  };

  const parts = [err.message, err.code, err.details, err.hint].filter(Boolean);

  if (process.env.NODE_ENV === "development" && parts.length > 0) {
    return parts.join(" — ");
  }

  return err.message || fallback;
}
