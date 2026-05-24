"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { HrEmptyState } from "./HrEmptyState";

type Props = {
  comparison: Array<{
    name: string;
    productivity: number;
    attendance: number;
    hasProductivity: boolean;
    hasAttendance: boolean;
  }>;
  trend: { month: string; score: number }[];
};

export function HrAnalyticsCharts({ comparison, trend }: Props) {
  const hasComparison = comparison.some((c) => c.hasProductivity || c.hasAttendance);

  if (!hasComparison && trend.length === 0) {
    return (
      <HrEmptyState
        title="Aucune donnée analytics"
        description="Les graphiques s'affichent lorsque des timesheets et du pointage sont enregistrés pour les collaborateurs."
      />
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-[var(--ccme-primary)]">Comparaison équipe</h3>
        {hasComparison ? (
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparison} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" domain={[0, 100]} />
                <YAxis dataKey="name" type="category" width={60} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="productivity" fill="var(--ccme-primary)" name="Productivité %" radius={4} />
                <Bar dataKey="attendance" fill="var(--ccme-accent)" name="Présence %" radius={4} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="mt-4 text-sm text-[var(--ccme-muted)]">Scores non calculés — données d&apos;activité insuffisantes.</p>
        )}
      </div>
      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-[var(--ccme-primary)]">Productivité par collaborateur</h3>
        {trend.length > 0 ? (
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="score" fill="var(--ccme-accent)" name="Score %" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="mt-4 text-sm text-[var(--ccme-muted)]">Aucun score de productivité calculé.</p>
        )}
      </div>
    </div>
  );
}
