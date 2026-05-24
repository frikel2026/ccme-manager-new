import { HrSectionShell } from "@/components/hr/HrSectionShell";
import { HrDataTable } from "@/components/hr/HrDataTable";
import { loadLeaves } from "@/lib/hr/data";

export const dynamic = "force-dynamic";

export default async function HrLeavesPage() {
  const { leaves } = await loadLeaves();

  return (
    <HrSectionShell
      title="Congés & absences"
      description="Demandes, validation workflow, télétravail et remplacement."
    >
      <HrDataTable
        data={leaves}
        columns={[
          { key: "staff", header: "Collaborateur", render: (r) => r.staff_name ?? r.staff_id },
          { key: "type", header: "Type", render: (r) => r.leave_type },
          { key: "dates", header: "Période", render: (r) => `${r.start_date} → ${r.end_date}` },
          { key: "days", header: "Jours", render: (r) => r.days_count },
          { key: "status", header: "Statut", render: (r) => r.status },
        ]}
      />
    </HrSectionShell>
  );
}
