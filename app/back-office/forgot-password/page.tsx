import { BackOfficeAuthShell } from "@/components/back-office/BackOfficeAuthShell";
import { ForgotPasswordForm } from "@/components/back-office/ForgotPasswordForm";
import { Suspense } from "react";

export const metadata = {
  title: "Mot de passe oublié | CCME Manager",
};

export default function ForgotPasswordPage() {
  return (
    <BackOfficeAuthShell>
      <Suspense
        fallback={<p className="text-sm text-[var(--ccme-muted)]">Chargement…</p>}
      >
        <ForgotPasswordForm />
      </Suspense>
    </BackOfficeAuthShell>
  );
}
