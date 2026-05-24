import { redirect } from "next/navigation";
import { HrSectionShell } from "@/components/hr/HrSectionShell";
import { HrTasksClient } from "@/components/hr/tasks/HrTasksClient";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { canManageHrTasks, canViewAllHrTasks } from "@/lib/hr/tasks/permissions";
import { loadTaskLookups } from "@/lib/hr/tasks/repository";
import { hasHrPermission } from "@/lib/hr/permissions";

export const dynamic = "force-dynamic";

export default async function HrTasksInternalPage() {
  const session = await getStaffSessionFromRequest();
  if (!session) redirect("/admin/login");

  if (!hasHrPermission(session.role, "hr.view") && !canManageHrTasks(session.role)) {
    return (
      <HrSectionShell title="Tâches internes RH" description="Accès non autorisé.">
        <p className="text-sm text-amber-800">Vous n&apos;avez pas accès à ce module.</p>
      </HrSectionShell>
    );
  }

  const lookups = await loadTaskLookups();

  return (
    <HrSectionShell
      title="Tâches internes RH"
      description="Workflow RH interne (distinct du module Obligations & Formalités clients)."
    >
      <HrTasksClient
        canManage={canManageHrTasks(session.role)}
        canGenerate={canViewAllHrTasks(session.role)}
        initialLookups={lookups}
      />
    </HrSectionShell>
  );
}
