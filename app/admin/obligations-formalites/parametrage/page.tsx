import { redirect } from "next/navigation";
import Link from "next/link";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { canManageFormalities } from "@/lib/compliance/formalities/permissions";
import { FORMALITIES_BASE } from "@/lib/compliance/constants";
import { CatalogConfigClient } from "@/components/compliance/formalities/CatalogConfigClient";

export const dynamic = "force-dynamic";

export default async function FormalitiesParametragePage() {
  const session = await getStaffSessionFromRequest();
  if (!session) redirect("/admin/login");
  if (!canManageFormalities(session.role)) {
    return (
      <div className="p-8">
        <p className="text-sm text-amber-800">Configuration réservée aux administrateurs.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 lg:p-8">
      <div>
        <Link href={FORMALITIES_BASE} className="text-sm text-[var(--ccme-primary)] hover:underline">
          ← Retour au module
        </Link>
        <h1 className="mt-4 text-2xl font-bold text-[var(--ccme-primary)]">
          Paramétrage — Obligations & Formalités
        </h1>
        <p className="mt-2 text-sm text-[var(--ccme-muted)]">
          Catégories, sous-catégories et types du catalogue (
          <code className="text-xs">obligations_catalog</code>
          ). Source Supabase — données modifiables sans redéploiement.
        </p>
      </div>

      <CatalogConfigClient />
    </div>
  );
}
