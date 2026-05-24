import { HrSectionShell } from "@/components/hr/HrSectionShell";

const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven"];
const SLOTS = ["08:00", "10:00", "14:00", "16:00"];

export default function HrPlanningPage() {
  return (
    <HrSectionShell
      title="Planning & scheduling"
      description="Planning journalier, hebdomadaire, charge équipe et détection de conflits."
    >
      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
        <p className="mb-4 text-sm text-[var(--ccme-muted)]">
          Vue hebdomadaire — glisser-déposer et affectation missions (intégration calendrier complète en
          phase 2).
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead>
              <tr>
                <th className="p-2 text-left text-xs text-[var(--ccme-muted)]">Créneau</th>
                {DAYS.map((d) => (
                  <th key={d} className="p-2 text-center text-xs font-semibold text-[var(--ccme-primary)]">
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SLOTS.map((slot) => (
                <tr key={slot} className="border-t border-[var(--ccme-border)]">
                  <td className="p-2 font-mono text-xs text-[var(--ccme-muted)]">{slot}</td>
                  {DAYS.map((d) => (
                    <td key={`${d}-${slot}`} className="p-2">
                      <div className="min-h-[48px] rounded-lg border border-dashed border-[var(--ccme-border)] bg-[var(--ccme-surface)]/30 transition-colors hover:border-[var(--ccme-accent)] hover:bg-amber-50/30" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </HrSectionShell>
  );
}
