import { HrSectionShell } from "@/components/hr/HrSectionShell";
import { EmployeesListClient } from "@/components/hr/EmployeesListClient";
import { loadStaffList } from "@/lib/hr/data";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { canManageUsers } from "@/lib/auth/staff-roles";
import {
  canViewSensitiveHrData,
  canEditSensitiveHrData,
} from "@/lib/hr/permissions";

export const dynamic = "force-dynamic";

export default async function HrEmployeesPage() {
  const session = await getStaffSessionFromRequest();
  const { staff, source } = await loadStaffList({ includeInactive: false });
  const canManage = session ? canManageUsers(session.role) : false;
  const canViewSensitive = session ? canViewSensitiveHrData(session.role) : false;
  const canEditSensitive = session ? canEditSensitiveHrData(session.role) : false;

  return (
    <HrSectionShell
      title="Collaborateurs"
      description="Profils, performances, affectations et données RH — données Supabase en temps réel."
    >
      <EmployeesListClient
        initialStaff={staff}
        source={source}
        canManage={canManage}
        canViewSensitive={canViewSensitive}
        canEditSensitive={canEditSensitive}
      />
    </HrSectionShell>
  );
}
