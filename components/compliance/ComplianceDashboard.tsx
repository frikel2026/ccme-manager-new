"use client";

import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ExecutiveCard } from "@/components/ui/ExecutiveCard";
import { COMPLIANCE_BASE } from "@/lib/compliance/constants";
import type { ClientObligation, ComplianceDashboardStats, ComplianceInsight } from "@/lib/compliance/types";
import { ObligationStatusBadge } from "./ObligationStatusBadge";

const PIE_COLORS = ["#0c1a2e", "#3d8b8b", "#b8956c", "#4a7cff", "#64748b", "#94a3b8"];

type Props = {
  stats: ComplianceDashboardStats;
  insights: ComplianceInsight[];
  chartDue: { week: string; count: number }[];
  chartByCategory: { name: string; value: number }[];
  recent: ClientObligation[];
};

export function ComplianceDashboard({ stats, insights, chartDue, chartByCategory, recent }: Props) {
  const kpis = [
    { label: "Échéance aujourd'hui", value: stats.dueToday, href: `${COMPLIANCE_BASE}/liste?urgency=today` },
    { label: "Cette semaine", value: stats.dueThisWeek, href: `${COMPLIANCE_BASE}/liste` },
    { label: "Ce mois", value: stats.dueThisMonth },
    { label: "En retard", value: stats.late, href: `${COMPLIANCE_BASE}/liste?status=en_retard` },
    { label: "Risque élevé", value: stats.highRisk },
    { label: "Docs manquants", value: stats.missingDocuments },
    { label: "Impayées", value: stats.unpaid },
    { label: "Rejetées", value: stats.rejected },
  ];

  return (
    <div className="space-y-8">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href ?? "#"} className={k.href ? "block" : "pointer-events-none"}>
            <ExecutiveCard label={k.label} value={k.value} />
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-[var(--radius-lg)] bg-white p-5 shadow-[var(--shadow-card)]">
          <h3 className="text-[13px] font-semibold text-[var(--ccme-primary)]">Échéances par semaine</h3>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartDue}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ccme-border)" vertical={false} />
                <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="var(--ccme-primary)" radius={[4, 4, 0, 0]} name="Obligations" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[var(--radius-lg)] bg-white p-5 shadow-[var(--shadow-card)]">
          <h3 className="text-[13px] font-semibold text-[var(--ccme-primary)]">Répartition par catégorie</h3>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={chartByCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80}>
                  {chartByCategory.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between border-b border-[var(--ccme-border)] px-5 py-4">
            <h3 className="text-[13px] font-semibold text-[var(--ccme-primary)]">Prochaines échéances</h3>
            <Link href={`${COMPLIANCE_BASE}/liste`} className="text-[11px] font-medium text-[var(--ccme-accent)] hover:underline">
              Voir tout →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]">
              <thead>
                <tr className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]/50 text-left text-[10px] font-semibold uppercase tracking-wider text-[var(--ccme-muted-light)]">
                  <th className="px-4 py-2.5">Obligation</th>
                  <th className="px-4 py-2.5">Client</th>
                  <th className="px-4 py-2.5">Échéance</th>
                  <th className="px-4 py-2.5">Statut</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id} className="border-b border-[var(--ccme-border)] last:border-0 hover:bg-[var(--ccme-surface)]/30">
                    <td className="px-4 py-3">
                      <Link href={`${COMPLIANCE_BASE}/${o.id}`} className="font-medium text-[var(--ccme-primary)] hover:text-[var(--ccme-accent)]">
                        {o.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-[var(--ccme-muted)]">{o.clientName ?? "—"}</td>
                    <td className="px-4 py-3 tabular-nums">{o.dueDate}</td>
                    <td className="px-4 py-3">
                      <ObligationStatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-[var(--radius-lg)] bg-white p-5 shadow-[var(--shadow-card)]">
          <h3 className="text-[13px] font-semibold text-[var(--ccme-primary)]">Insights IA conformité</h3>
          <ul className="mt-4 space-y-3">
            {insights.map((ins) => (
              <li
                key={ins.id}
                className={`rounded-[var(--radius-md)] border px-3 py-3 text-[12px] ${
                  ins.severity === "high"
                    ? "border-red-200/80 bg-red-50/50"
                    : "border-[var(--ccme-border)] bg-[var(--ccme-surface)]/40"
                }`}
              >
                <p className="font-semibold text-[var(--ccme-primary)]">{ins.title}</p>
                <p className="mt-1 text-[var(--ccme-muted)]">{ins.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
