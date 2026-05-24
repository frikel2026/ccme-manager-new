import { Suspense } from "react";
import { CreationDemandeConfirmation } from "@/components/creation-entreprise/CreationDemandeConfirmation";

function ConfirmationFallback() {
  return (
    <div className="h-64 animate-pulse rounded-xl border border-[var(--ccme-border)] bg-white p-8 shadow-sm" />
  );
}

export default function CreationDemandeConfirmationPage() {
  return (
    <div className="bg-[var(--ccme-surface)]">
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
        <Suspense fallback={<ConfirmationFallback />}>
          <CreationDemandeConfirmation />
        </Suspense>
      </div>
    </div>
  );
}
