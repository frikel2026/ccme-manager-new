import { Suspense } from "react";
import { notFound } from "next/navigation";
import { HrSectionShell } from "@/components/hr/HrSectionShell";
import { EmployeeProfileClient } from "@/components/hr/employee-profile/EmployeeProfileClient";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import {
  canViewSensitiveHrData,
  canEditSensitiveHrData,
} from "@/lib/hr/permissions";
import { canManageUsers } from "@/lib/auth/staff-roles";
import { loadStaffCompleteProfile } from "@/lib/hr/staff-complete/repository";
import { staffFullName } from "@/lib/auth/staff-roles";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function EmployeeProfilePage({ params }: Props) {
  const { id } = await params;
  const session = await getStaffSessionFromRequest();
  const { profile } = await loadStaffCompleteProfile(id);

  if (!profile) notFound();

  const canViewSensitive = session ? canViewSensitiveHrData(session.role) : false;
  const canEdit = session ? canManageUsers(session.role) : false;
  const canEditSensitive = session ? canEditSensitiveHrData(session.role) : false;

  const name = staffFullName(profile.first_name, profile.last_name);

  return (
    <HrSectionShell title={name} description="Fiche collaborateur — RH, paie & conformité Maroc">
      <Suspense fallback={<p className="text-sm text-[var(--ccme-muted)]">Chargement…</p>}>
        <EmployeeProfileClient
          initialProfile={profile}
          canViewSensitive={canViewSensitive}
          canEdit={canEdit}
          canEditSensitive={canEditSensitive}
        />
      </Suspense>
    </HrSectionShell>
  );
}
