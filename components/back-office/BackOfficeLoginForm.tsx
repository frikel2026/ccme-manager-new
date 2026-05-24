"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { backOfficeInputClassName } from "@/components/back-office/BackOfficeAuthShell";
import { assertBackOfficeStaff } from "@/lib/auth/staff-roles";
import {
  createClient,
  formatSupabaseAuthError,
  isSupabaseConfigured,
  SUPABASE_CONFIG_ERROR_FR,
} from "@/lib/supabase/client";

function loginErrorMessage(errorParam: string | null): string | null {
  if (errorParam === "inactive") {
    return "Compte désactivé. Veuillez contacter l'administrateur.";
  }
  if (errorParam === "unauthorized") {
    return "Accès refusé : compte back-office requis.";
  }
  if (errorParam === "supabase_not_configured") {
    return SUPABASE_CONFIG_ERROR_FR;
  }
  return null;
}

export function BackOfficeLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") ?? "/admin/dashboard";
  const errorParam = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(loginErrorMessage(errorParam));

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

    try {
      const supabase = createClient();
      const { data: signInData, error: signInError } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });
      if (signInError) throw signInError;

      const userId = signInData.user?.id;
      if (!userId) {
        throw new Error("Connexion impossible.");
      }

      const { data: staff, error: staffError } = await supabase
        .from("staff_profiles")
        .select("role, is_active")
        .eq("id", userId)
        .maybeSingle();

      if (staffError) {
        await supabase.auth.signOut();
        if (
          staffError.message.includes("staff_profiles") ||
          staffError.code === "PGRST205" ||
          staffError.code === "42P01"
        ) {
          setError(
            "Table staff_profiles absente. Exécutez supabase/002_staff_profiles.sql puis npm run seed:admin."
          );
        } else {
          setError(`Accès refusé : ${staffError.message}`);
        }
        return;
      }

      if (!assertBackOfficeStaff(staff)) {
        await supabase.auth.signOut();
        setError(
          "Accès refusé : compte back-office requis. Exécutez npm run seed:admin pour lier votre profil."
        );
        return;
      }

      if (!staff.is_active) {
        await supabase.auth.signOut();
        setError("Compte désactivé. Veuillez contacter l'administrateur.");
        return;
      }

      router.push(redirectTo);
      router.refresh();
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
        <CardTitle>Connexion back-office</CardTitle>
        <CardDescription>CCME Manager — personnel autorisé uniquement</CardDescription>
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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={backOfficeInputClassName}
            />
          </div>
          <div>
            <label htmlFor="password" className="text-sm font-medium">
              Mot de passe
            </label>
            <input
              id="password"
              type="password"
              required
              disabled={formDisabled}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={backOfficeInputClassName}
            />
            <div className="mt-1 flex justify-end">
              <Link
                href="/back-office/forgot-password"
                className="text-xs text-[var(--ccme-accent)] hover:underline"
              >
                Mot de passe oublié ?
              </Link>
            </div>
          </div>
          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={loading || formDisabled}>
            {loading ? "Connexion…" : "Se connecter"}
          </Button>
        </form>
        <p className="mt-4 text-center text-xs text-[var(--ccme-muted)]">
          <Link href="/" className="hover:underline">
            Retour au site public
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
