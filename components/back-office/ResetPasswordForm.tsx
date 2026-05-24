"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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

function resetLinkErrorMessage(code: string | null): string | null {
  if (code === "invalid_link") {
    return "Le lien de réinitialisation est invalide ou expiré. Demandez un nouveau lien.";
  }
  return null;
}

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const linkError = resetLinkErrorMessage(searchParams.get("error"));
  const code = searchParams.get("code");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [canReset, setCanReset] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(linkError);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setCheckingSession(false);
      setConfigError(SUPABASE_CONFIG_ERROR_FR);
      return;
    }

    let cancelled = false;

    async function initSession() {
      try {
        const supabase = createClient();

        if (code) {
          const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            if (!cancelled) {
              setError(
                "Le lien de réinitialisation est invalide ou expiré. Demandez un nouveau lien."
              );
              setCheckingSession(false);
            }
            return;
          }
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!cancelled && session) {
          setCanReset(true);
        }
      } catch (err) {
        if (!cancelled) {
          setError(formatSupabaseAuthError(err));
        }
      } finally {
        if (!cancelled) {
          setCheckingSession(false);
        }
      }
    }

    void initSession();

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) {
        setCanReset(true);
        setCheckingSession(false);
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [code]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isSupabaseConfigured()) {
      setError(SUPABASE_CONFIG_ERROR_FR);
      return;
    }

    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) throw updateError;

      setSuccess("Votre mot de passe a été mis à jour. Vous pouvez vous connecter.");
      setTimeout(() => {
        router.push("/back-office/login");
        router.refresh();
      }, 2000);
    } catch (err) {
      setError(formatSupabaseAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  if (checkingSession) {
    return (
      <Card className="w-full max-w-md">
        <CardContent className="py-10 text-center text-sm text-[var(--ccme-muted)]">
          Vérification du lien…
        </CardContent>
      </Card>
    );
  }

  if (configError) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Configuration requise</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-red-600" role="alert">
            {configError}
          </p>
          <p className="mt-4 text-center text-xs text-[var(--ccme-muted)]">
            <Link href="/back-office/login" className="hover:underline">
              ← Retour à la connexion
            </Link>
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!canReset && !success) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Lien invalide</CardTitle>
          <CardDescription>
            Ce lien de réinitialisation n&apos;est plus valide.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}
          <Link
            href="/back-office/forgot-password"
            className="inline-flex h-10 w-full items-center justify-center rounded-md bg-[var(--ccme-primary)] text-sm font-medium text-white hover:bg-[var(--ccme-primary-light)]"
          >
            Demander un nouveau lien
          </Link>
          <p className="text-center text-xs text-[var(--ccme-muted)]">
            <Link href="/back-office/login" className="hover:underline">
              ← Retour à la connexion
            </Link>
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Nouveau mot de passe</CardTitle>
        <CardDescription>Choisissez un mot de passe sécurisé pour votre compte.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="password" className="text-sm font-medium">
              Nouveau mot de passe
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={backOfficeInputClassName}
            />
          </div>
          <div>
            <label htmlFor="confirmPassword" className="text-sm font-medium">
              Confirmer le mot de passe
            </label>
            <input
              id="confirmPassword"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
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
          <Button type="submit" className="w-full" disabled={loading || Boolean(success)}>
            {loading ? "Enregistrement…" : "Enregistrer le mot de passe"}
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
