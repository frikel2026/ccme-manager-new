"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Pencil, Trash2, UserCheck, UserX } from "lucide-react";
import { EmployeeCard } from "./EmployeeCard";
import { HrEmptyState } from "./HrEmptyState";
import { EmployeeFormModal } from "./employee-profile/EmployeeFormModal";
import {
  BACK_OFFICE_ROLES,
  STAFF_ROLE_LABELS,
  staffFullName,
} from "@/lib/auth/staff-roles";
import { formatHrScore, type StaffMember } from "@/lib/hr/types";
import type { HrDataSource } from "@/lib/hr/data";

type Props = {
  initialStaff: StaffMember[];
  source: HrDataSource;
  canManage: boolean;
  canViewSensitive: boolean;
  canEditSensitive: boolean;
};

export function EmployeesListClient({
  initialStaff,
  source,
  canManage,
  canViewSensitive,
  canEditSensitive,
}: Props) {
  const router = useRouter();
  const [staff, setStaff] = useState(initialStaff);
  const [showInactive, setShowInactive] = useState(false);
  const [search, setSearch] = useState("");
  const [filterDept, setFilterDept] = useState("");
  const [filterRole, setFilterRole] = useState("");
  const [filterStatus, setFilterStatus] = useState<"" | "active" | "inactive">("");
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editId, setEditId] = useState<string | null>(null);

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const s of staff) {
      if (s.department?.trim()) set.add(s.department.trim());
    }
    return [...set].sort();
  }, [staff]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((s) => {
      if (!showInactive && !s.is_active) return false;
      if (filterStatus === "active" && !s.is_active) return false;
      if (filterStatus === "inactive" && s.is_active) return false;
      if (filterDept && (s.department ?? "") !== filterDept) return false;
      if (filterRole && s.role !== filterRole) return false;
      if (!q) return true;
      const name = staffFullName(s.first_name, s.last_name).toLowerCase();
      return (
        name.includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.department ?? "").toLowerCase().includes(q)
      );
    });
  }, [staff, search, showInactive, filterDept, filterRole, filterStatus]);

  function openCreate() {
    setFormMode("create");
    setEditId(null);
    setFormOpen(true);
  }

  function openEdit(emp: StaffMember) {
    setFormMode("edit");
    setEditId(emp.id);
    setFormOpen(true);
  }

  async function refreshList() {
    const res = await fetch(`/api/admin/hr/employees?include_inactive=${showInactive}`);
    const data = await res.json();
    if (data.ok && data.staff) setStaff(data.staff);
    router.refresh();
  }

  async function toggleActive(emp: StaffMember) {
    const action = emp.is_active ? "deactivate" : "reactivate";
    if (emp.is_active && !confirm(`Désactiver ${staffFullName(emp.first_name, emp.last_name)} ?`)) return;
    await fetch(`/api/admin/hr/employees?id=${emp.id}&action=${action}`, { method: "DELETE" });
    await refreshList();
  }

  async function handleDelete(emp: StaffMember) {
    if (!confirm(`Désactiver définitivement l'accès de ${staffFullName(emp.first_name, emp.last_name)} ?`)) return;
    await toggleActive(emp);
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher un collaborateur..."
          className="min-w-[240px] flex-1 rounded-lg border border-[var(--ccme-border)] px-4 py-2 text-sm"
        />
        <select
          value={filterDept}
          onChange={(e) => setFilterDept(e.target.value)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
        >
          <option value="">Tous les services</option>
          {departments.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
        >
          <option value="">Tous les rôles</option>
          {BACK_OFFICE_ROLES.map((r) => (
            <option key={r} value={r}>{STAFF_ROLE_LABELS[r]}</option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as "" | "active" | "inactive")}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
        >
          <option value="">Tous statuts</option>
          <option value="active">Actifs</option>
          <option value="inactive">Inactifs</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-[var(--ccme-muted)]">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => {
              setShowInactive(e.target.checked);
              fetch(`/api/admin/hr/employees?include_inactive=${e.target.checked}`)
                .then((r) => r.json())
                .then((d) => { if (d.ok) setStaff(d.staff); });
            }}
          />
          Afficher inactifs
        </label>
        {canManage && (
          <button type="button" onClick={openCreate} className="btn-primary text-sm">
            <Plus className="mr-1 inline h-4 w-4" />
            Ajouter un collaborateur
          </button>
        )}
      </div>

      {source === "unconfigured" && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Supabase non configuré. Ajoutez les variables d&apos;environnement pour charger les collaborateurs.
        </div>
      )}

      {filtered.length === 0 ? (
        <HrEmptyState
          title="Aucun collaborateur enregistré pour le moment."
          description="Créez le premier profil collaborateur lié à un compte back-office (Supabase Auth + staff_profiles)."
          action={
            canManage ? (
              <button type="button" onClick={openCreate} className="btn-primary">
                Ajouter un collaborateur
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="mb-4 hidden overflow-hidden rounded-xl border border-[var(--ccme-border)] bg-white lg:block">
            <table className="w-full text-sm">
              <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
                <tr>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Collaborateur</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Poste</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Service</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Statut</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Productivité</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Présence</th>
                  {canManage && <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ccme-border)]">
                {filtered.map((emp) => (
                  <tr key={emp.id} className="hover:bg-[var(--ccme-surface)]/50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/hr/employees/${emp.id}`} className="font-medium text-[var(--ccme-primary)] hover:underline">
                        {staffFullName(emp.first_name, emp.last_name)}
                      </Link>
                      <p className="text-[11px] text-[var(--ccme-muted)]">{emp.email}</p>
                    </td>
                    <td className="px-4 py-3">{emp.job_title ?? "—"}</td>
                    <td className="px-4 py-3">{emp.department ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${emp.is_active ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-600"}`}>
                        {emp.is_active ? "Actif" : "Inactif"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatHrScore(emp.productivity_score)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatHrScore(emp.attendance_score)}</td>
                    {canManage && (
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Link href={`/admin/hr/employees/${emp.id}`} className="rounded p-1.5 text-[var(--ccme-muted)] hover:bg-[var(--ccme-surface)]" title="Voir fiche">
                            <UserCheck className="h-4 w-4" />
                          </Link>
                          <button type="button" onClick={() => openEdit(emp)} className="rounded p-1.5 text-[var(--ccme-muted)] hover:bg-[var(--ccme-surface)]" title="Modifier">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => toggleActive(emp)} className="rounded p-1.5 text-[var(--ccme-muted)] hover:bg-[var(--ccme-surface)]" title={emp.is_active ? "Désactiver" : "Réactiver"}>
                            {emp.is_active ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                          </button>
                          <button type="button" onClick={() => handleDelete(emp)} className="rounded p-1.5 text-red-600 hover:bg-red-50" title="Supprimer">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 lg:hidden">
            {filtered.map((emp) => (
              <EmployeeCard key={emp.id} employee={emp} />
            ))}
          </div>
        </>
      )}

      <EmployeeFormModal
        key={`${formMode}-${editId ?? "new"}`}
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSuccess={refreshList}
        mode={formMode}
        employeeId={editId}
        canViewSensitive={canViewSensitive}
        canEditSensitive={canEditSensitive}
      />
    </>
  );
}
