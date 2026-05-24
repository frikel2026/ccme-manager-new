import { redirect } from "next/navigation";
import Link from "next/link";
import { ObligationsFormalitiesClient } from "@/components/compliance/formalities/ObligationsFormalitiesClient";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { loadLookups } from "@/lib/compliance/formalities/repository";
import {
  canManageFormalities,
  canViewAllFormalities,
  formalitiesStaffScope,
} from "@/lib/compliance/formalities/permissions";
import { FORMALITIES_BASE } from "@/lib/compliance/constants";
import { Settings } from "lucide-react";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ client_id?: string }> };

export default async function ObligationsFormalitiesPage({ searchParams }: Props) {
  const session = await getStaffSessionFromRequest();
  if (!session) redirect("/admin/login");

  const scope = formalitiesStaffScope(session.role, session.userId);
  if (scope === null && !canViewAllFormalities(session.role) && session.role === "viewer") {
    return (
      <div className="p-8">
        <p className="text-sm text-amber-800">Accès non autorisé.</p>
      </div>
    );
  }

  const params = await searchParams;
  const lookups = await loadLookups();

  return (
    <div className="space-y-6 p-6 lg:p-8">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ccme-primary)]">
            Obligations & Formalités du Cabinet
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-[var(--ccme-muted)]">
            Pilotage des obligations fiscales, sociales, juridiques, Office des Changes,
            administratives et autres formalités des clients du cabinet comptable et juridique au
            Maroc.
          </p>
        </div>
        {canManageFormalities(session.role) && (
          <Link
            href={`${FORMALITIES_BASE}/parametrage`}
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-white"
          >
            <Settings className="h-4 w-4" />
            Configuration
          </Link>
        )}
      </header>

      <ObligationsFormalitiesClient
        canManage={canManageFormalities(session.role)}
        canGenerate={canViewAllFormalities(session.role)}
        initialLookups={lookups}
        initialClientId={params.client_id}
      />
    </div>
  );
}
