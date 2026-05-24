"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { backOfficeInputClassName } from "@/components/back-office/BackOfficeAuthShell";
import {
  createClient,
  formatSupabaseAuthError,
  isSupabaseConfigured,
  SUPABASE_CONFIG_ERROR_FR,
} from "@/lib/supabase/client";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setConfigError(SUPABASE_CONFIG_ERROR_FR);
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!isSupabaseConfigured()) {
      setError(SUPABASE_CONFIG_ERROR_FR);
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        {
          redirectTo: `${window.location.origin}/back-office/reset-password`,
        }
      );

      if (resetError) throw resetError;

      setSuccess(
        "Si un compte back-office existe pour cette adresse, un e-mail de réinitialisation vient d'être envoyé. Vérifiez votre boîte de réception."
      );
    } catch (err) {
      setError(formatSupabaseAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  const formDisabled = Boolean(configError);

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Mot de passe oublié</CardTitle>
        <CardDescription>
          Saisissez votre e-mail professionnel pour recevoir un lien de réinitialisation.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {configError && (
          <p className="mb-4 text-sm text-red-600" role="alert">
            {configError}
          </p>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              disabled={formDisabled}
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={backOfficeInputClassName}
            />
          </div>
          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="text-sm text-green-700" role="status">
              {success}
            </p>
          )}
          <Button
            type="submit"
            className="w-full"
            disabled={loading || formDisabled || Boolean(success)}
          >
            {loading ? "Envoi…" : "Envoyer le lien"}
          </Button>
        </form>
        <p className="mt-4 text-center text-xs text-[var(--ccme-muted)]">
          <Link href="/back-office/login" className="hover:underline">
            ← Retour à la connexion
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
