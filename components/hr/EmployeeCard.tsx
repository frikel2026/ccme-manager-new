import Link from "next/link";
import { staffFullName, STAFF_ROLE_LABELS, isBackOfficeRole } from "@/lib/auth/staff-roles";
import { formatHrScore, type StaffMember } from "@/lib/hr/types";

export function EmployeeCard({ employee }: { employee: StaffMember }) {
  const name = staffFullName(employee.first_name, employee.last_name);
  const roleLabel = isBackOfficeRole(employee.role)
    ? STAFF_ROLE_LABELS[employee.role]
    : employee.role;

  return (
    <Link
      href={`/admin/hr/employees/${employee.id}`}
      className="group block rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--ccme-primary)] text-sm font-bold text-white">
          {employee.first_name[0]}
          {employee.last_name[0]}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-[var(--ccme-primary)] group-hover:text-[var(--ccme-accent)]">
            {name}
          </p>
          <p className="text-sm text-[var(--ccme-muted)]">{roleLabel}</p>
          {employee.department && (
            <p className="mt-1 text-xs text-[var(--ccme-muted)]">{employee.department}</p>
          )}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[var(--ccme-border)] pt-4">
        <div>
          <p className="text-xs text-[var(--ccme-muted)]">Productivité</p>
          <p className="text-sm font-semibold text-emerald-700">
            {formatHrScore(employee.productivity_score)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--ccme-muted)]">Présence</p>
          <p className="text-sm font-semibold text-sky-700">
            {formatHrScore(employee.attendance_score)}
          </p>
        </div>
      </div>
    </Link>
  );
}
