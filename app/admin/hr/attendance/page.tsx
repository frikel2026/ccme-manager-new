import { HrSectionShell } from "@/components/hr/HrSectionShell";
import { HrDataTable } from "@/components/hr/HrDataTable";
import { HrEmptyState } from "@/components/hr/HrEmptyState";
import { KpiCard } from "@/components/hr/KpiCard";
import { loadAttendance } from "@/lib/hr/data";

export const dynamic = "force-dynamic";

export default async function HrAttendancePage() {
  const { records } = await loadAttendance();
  const present = records.filter((r) => r.status === "present").length;
  const late = records.filter((r) => r.is_late).length;
  const absent = records.filter((r) => r.status === "absent").length;
  const remote = records.filter((r) => r.status === "remote").length;

  return (
    <HrSectionShell title="Pointage & présence" description="Check-in, retards, télétravail et rapports.">
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Présents" value={present} accent="bg-emerald-100 text-emerald-800" />
        <KpiCard label="Retards" value={late} accent="bg-amber-100 text-amber-800" />
        <KpiCard label="Absents" value={absent} accent="bg-red-100 text-red-800" />
        <KpiCard label="Télétravail" value={remote} accent="bg-sky-100 text-sky-800" />
      </div>
      {records.length === 0 ? (
        <HrEmptyState
          title="Aucun pointage aujourd'hui"
          description="Enregistrez les arrivées et départs des collaborateurs pour suivre la présence."
        />
      ) : (
      <HrDataTable
        data={records}
        columns={[
          { key: "name", header: "Collaborateur", render: (r) => r.staff_name ?? r.staff_id },
          { key: "status", header: "Statut", render: (r) => r.status },
          {
            key: "in",
            header: "Arrivée",
            render: (r) => (r.check_in_at ? new Date(r.check_in_at).toLocaleTimeString("fr-FR") : "—"),
          },
          { key: "late", header: "Retard", render: (r) => (r.is_late ? `${r.late_minutes} min` : "—") },
          { key: "hours", header: "Heures", render: (r) => (r.total_hours != null ? `${r.total_hours}h` : "—") },
        ]}
      />
      )}
    </HrSectionShell>
  );
}
