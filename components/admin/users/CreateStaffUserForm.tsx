"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BACK_OFFICE_ROLES,
  STAFF_ROLE_LABELS,
  type BackOfficeRole,
} from "@/lib/auth/staff-roles";

type Props = {
  onCreated?: () => void;
};

export function CreateStaffUserForm({ onCreated }: Props) {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<BackOfficeRole>("assistant");
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch("/api/admin/users/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          email,
          role,
          temporary_password: temporaryPassword,
          is_active: isActive,
        }),
      });

      const data = (await response.json()) as { error?: string; ok?: boolean };

      if (!response.ok) {
        throw new Error(data.error ?? "Création impossible.");
      }

      setMessage(`Utilisateur ${email} créé avec succès.`);
      setFirstName("");
      setLastName("");
      setEmail("");
      setRole("assistant");
      setTemporaryPassword("");
      setIsActive(true);
      router.refresh();
      onCreated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Création impossible.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Nouvel utilisateur back-office</CardTitle>
        <CardDescription>
          Création sécurisée via Supabase Auth (mot de passe temporaire).
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="first_name" className="text-sm font-medium">
              Prénom
            </label>
            <input
              id="first_name"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="last_name" className="text-sm font-medium">
              Nom
            </label>
            <input
              id="last_name"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="role" className="text-sm font-medium">
              Rôle
            </label>
            <select
              id="role"
              required
              value={role}
              onChange={(e) => setRole(e.target.value as BackOfficeRole)}
              className={inputClass}
            >
              {BACK_OFFICE_ROLES.map((r) => (
                <option key={r} value={r}>
                  {STAFF_ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="temporary_password" className="text-sm font-medium">
              Mot de passe temporaire
            </label>
            <input
              id="temporary_password"
              type="password"
              required
              minLength={8}
              value={temporaryPassword}
              onChange={(e) => setTemporaryPassword(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex items-center gap-2 sm:col-span-2">
            <input
              id="is_active"
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-[var(--ccme-border)]"
            />
            <label htmlFor="is_active" className="text-sm">
              Compte actif
            </label>
          </div>
          {error && (
            <p className="text-sm text-red-600 sm:col-span-2" role="alert">
              {error}
            </p>
          )}
          {message && (
            <p className="text-sm text-green-700 sm:col-span-2" role="status">
              {message}
            </p>
          )}
          <div className="sm:col-span-2">
            <Button type="submit" disabled={loading}>
              {loading ? "Création…" : "Créer l'utilisateur"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
