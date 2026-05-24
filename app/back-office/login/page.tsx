import { BackOfficeAuthShell } from "@/components/back-office/BackOfficeAuthShell";
import { BackOfficeLoginForm } from "@/components/back-office/BackOfficeLoginForm";
import { Suspense } from "react";

export const metadata = {
  title: "Connexion back-office | CCME Manager",
};

export default function BackOfficeLoginPage() {
  return (
    <BackOfficeAuthShell>
      <Suspense fallback={<p className="text-sm text-[var(--ccme-muted)]">Chargement…</p>}>
        <BackOfficeLoginForm />
      </Suspense>
    </BackOfficeAuthShell>
  );
}
