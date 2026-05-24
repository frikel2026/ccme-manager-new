import { notFound } from "next/navigation";
import Link from "next/link";
import { HrSectionShell } from "@/components/hr/HrSectionShell";
import { TimesheetWorkClient } from "@/components/hr/timesheet/TimesheetWorkClient";
import { requireStaff } from "@/lib/auth/require-staff";
import { staffFullName } from "@/lib/auth/staff-roles";
import { loadStaffList } from "@/lib/hr/data";
import { loadTimesheetCategories } from "@/lib/hr/timesheet/categories";
import {
  canEditPerformanceReviews,
  canSelectStaffOnTimesheet,
  canValidateTimesheets,
} from "@/lib/hr/timesheet/permissions";
import { canAccessStaff, resolveTimesheetAccess } from "@/lib/hr/timesheet/team";
import { listTimesheetEntries } from "@/lib/hr/timesheet/repository";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function EmployeeTimesheetPage({ params }: Props) {
  const { id } = await params;
  const session = await requireStaff();
  const scope = await resolveTimesheetAccess(session.userId, session.role);

  if (!canAccessStaff(scope, id)) {
    notFound();
  }

  let employeeName = id;
  if (isSupabaseAdminConfigured()) {
    const admin = createAdminClient();
    const { data } = await admin
      .from("staff_profiles")
      .select("first_name, last_name, is_active")
      .eq("id", id)
      .maybeSingle();
    if (!data?.is_active) notFound();
    employeeName = staffFullName(data.first_name, data.last_name);
  }

  const [categories, { entries }, { staff }] = await Promise.all([
    loadTimesheetCategories(true),
    listTimesheetEntries({ staffId: id, limit: 50 }),
    loadStaffList(),
  ]);

  const categoryLabels = Object.fromEntries(categories.map((c) => [c.code, c.label]));
  const enrichedEntries = entries.map((e) => ({
    ...e,
    categoryLabel: categoryLabels[e.categoryCode] ?? e.categoryCode,
  }));

  const staffOptions = staff.map((s) => ({
    id: s.id,
    label: `${s.first_name} ${s.last_name}`.trim(),
  }));

  const canSelect = canSelectStaffOnTimesheet(session.role);

  return (
    <HrSectionShell
      title={`Timesheet — ${employeeName}`}
      description="Suivi du temps, missions, obligations et rentabilité pour ce collaborateur."
    >
      <Link
        href={`/admin/hr/employees/${id}`}
        className="mb-4 inline-block text-sm text-[var(--ccme-accent)] hover:underline"
      >
        ← Fiche collaborateur
      </Link>
      <TimesheetWorkClient
        initialEntries={enrichedEntries}
        categories={categories}
        staffId={id}
        canViewAll={canSelect}
        canValidate={canValidateTimesheets(session.role)}
        canEditPerformance={canEditPerformanceReviews(session.role)}
        staffOptions={staffOptions}
      />
    </HrSectionShell>
  );
}
