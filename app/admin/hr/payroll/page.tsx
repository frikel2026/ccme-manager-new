import { redirect } from "next/navigation";
import { HrSectionShell } from "@/components/hr/HrSectionShell";
import { PayrollPreparationClient } from "@/components/hr/payroll/PayrollPreparationClient";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { canViewSensitiveHrData, canEditSensitiveHrData } from "@/lib/hr/permissions";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function currentPeriod(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default async function HrPayrollPage() {
  const session = await getStaffSessionFromRequest();
  if (!session) redirect("/admin/login");

  const canView = canViewSensitiveHrData(session.role);
  const canEdit = canEditSensitiveHrData(session.role);

  if (!canView) {
    return (
      <HrSectionShell
        title="Préparation paie"
        description="Accès réservé à la direction, l'administration et la paie."
      >
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          Vous n&apos;avez pas les droits pour consulter la préparation de paie.
        </div>
      </HrSectionShell>
    );
  }

  return (
    <HrSectionShell
      title="Préparation paie"
      description="Consolidation mensuelle : heures, pointage, rémunération et enregistrement dans payroll_metrics."
    >
      {!isSupabaseAdminConfigured() && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Supabase non configuré — configurez les variables d&apos;environnement pour activer la paie.
        </div>
      )}
      <PayrollPreparationClient initialPeriod={currentPeriod()} canEdit={canEdit} />
    </HrSectionShell>
  );
}
