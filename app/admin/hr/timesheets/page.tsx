import { HrSectionShell } from "@/components/hr/HrSectionShell";
import { TimesheetWorkClient } from "@/components/hr/timesheet/TimesheetWorkClient";
import { requireStaff } from "@/lib/auth/require-staff";
import { loadStaffList } from "@/lib/hr/data";
import { loadTimesheetCategories } from "@/lib/hr/timesheet/categories";
import {
  canEditPerformanceReviews,
  canSelectStaffOnTimesheet,
  canValidateTimesheets,
} from "@/lib/hr/timesheet/permissions";
import { resolveTimesheetAccess } from "@/lib/hr/timesheet/team";
import { listTimesheetEntries } from "@/lib/hr/timesheet/repository";

export const dynamic = "force-dynamic";

export default async function HrTimesheetsPage() {
  const session = await requireStaff();
  const scope = await resolveTimesheetAccess(session.userId, session.role);
  const canSelect = canSelectStaffOnTimesheet(session.role);
  const canValidate = canValidateTimesheets(session.role);
  const canEditPerformance = canEditPerformanceReviews(session.role);

  const listFilters =
    scope.mode === "all"
      ? { limit: 50 }
      : scope.mode === "team"
        ? { staffIds: scope.staffIds ?? [], limit: 50 }
        : { staffId: session.userId, limit: 50 };

  const [categories, { entries }, { staff }] = await Promise.all([
    loadTimesheetCategories(true),
    listTimesheetEntries(listFilters),
    loadStaffList(),
  ]);

  const categoryLabels = Object.fromEntries(categories.map((c) => [c.code, c.label]));
  const enrichedEntries = entries.map((e) => ({
    ...e,
    categoryLabel: categoryLabels[e.categoryCode] ?? e.categoryCode,
  }));

  const staffOptions = staff
    .filter((s) => scope.mode === "all" || (scope.staffIds?.includes(s.id) ?? s.id === session.userId))
    .map((s) => ({
      id: s.id,
      label: `${s.first_name} ${s.last_name}`.trim(),
    }));

  return (
    <HrSectionShell
      title="Timesheet"
      description="Suivi du temps par client, dossier, obligation et mission — facturation, productivité et évaluation des collaborateurs."
    >
      <TimesheetWorkClient
        initialEntries={enrichedEntries}
        categories={categories}
        staffId={scope.mode === "self" ? session.userId : undefined}
        canViewAll={canSelect}
        canValidate={canValidate}
        canEditPerformance={canEditPerformance}
        staffOptions={staffOptions}
      />
    </HrSectionShell>
  );
}
