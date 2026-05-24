import { redirect } from "next/navigation";
import { HrSectionShell } from "@/components/hr/HrSectionShell";
import { HrReferentialSettingsClient } from "@/components/hr/settings/HrReferentialSettingsClient";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { canManageHrReferentials } from "@/lib/hr/permissions";
import { loadSettingsLookups } from "@/lib/hr/referentials/repository";

export const dynamic = "force-dynamic";

export default async function HrParametragePage() {
  const session = await getStaffSessionFromRequest();
  if (!session) redirect("/admin/login");

  const canManage = canManageHrReferentials(session.role);
  if (!canManage) {
    return (
      <HrSectionShell
        title="Paramétrage RH & Paie"
        description="Accès réservé à l'administration, la direction et la paie."
      >
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          Vous n&apos;avez pas les droits pour modifier les référentiels RH et paie.
        </div>
      </HrSectionShell>
    );
  }

  const lookup = await loadSettingsLookups();

  return (
    <HrSectionShell
      title="Paramétrage RH & Paie"
      description="Fichiers de base : catégories, départements, rubriques, banques, congés et référentiels paie Maroc."
    >
      <HrReferentialSettingsClient canManage={canManage} lookup={lookup} />
    </HrSectionShell>
  );
}
