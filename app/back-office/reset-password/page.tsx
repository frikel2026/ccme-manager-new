import { BackOfficeAuthShell } from "@/components/back-office/BackOfficeAuthShell";
import { ResetPasswordForm } from "@/components/back-office/ResetPasswordForm";
import { Suspense } from "react";

export const metadata = {
  title: "Nouveau mot de passe | CCME Manager",
};

export default function ResetPasswordPage() {
  return (
    <BackOfficeAuthShell>
      <Suspense
        fallback={<p className="text-sm text-[var(--ccme-muted)]">Chargement…</p>}
      >
        <ResetPasswordForm />
      </Suspense>
    </BackOfficeAuthShell>
  );
}
