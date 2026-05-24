"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { KpiCard } from "./KpiCard";
import type { AiInsight, TeamDashboardStats } from "@/lib/hr/types";

type TeamDashboardProps = {
  stats: TeamDashboardStats;
  hoursChart: { day: string; hours: number; billable: number }[];
  productivityChart: { month: string; score: number }[];
  insights: AiInsight[];
};

export function TeamDashboard({ stats, hoursChart, productivityChart, insights }: TeamDashboardProps) {
  const kpis = [
    { label: "Collaborateurs", value: stats.totalEmployees, accent: "bg-slate-100 text-slate-700" },
    { label: "Présents aujourd'hui", value: stats.presentToday, accent: "bg-emerald-100 text-emerald-800" },
    { label: "Absents", value: stats.absentToday, accent: "bg-red-100 text-red-800" },
    { label: "Retards", value: stats.lateToday, accent: "bg-amber-100 text-amber-800" },
    { label: "Télétravail", value: stats.remoteToday, accent: "bg-sky-100 text-sky-800" },
    { label: "Dossiers actifs", value: stats.activeDossiers, accent: "bg-violet-100 text-violet-800" },
    { label: "Tâches clôturées", value: stats.tasksCompletedToday, accent: "bg-emerald-100 text-emerald-800" },
    { label: "Obligations en retard", value: stats.delayedObligations, accent: "bg-red-100 text-red-800" },
    { label: "Heures suivies", value: `${stats.totalTrackedHours}h`, accent: "bg-sky-100 text-sky-800" },
    {
      label: "Score productivité",
      value: stats.avgProductivityScore > 0 ? `${stats.avgProductivityScore}%` : "Non calculé",
      accent: "bg-[var(--ccme-accent)]/20 text-[var(--ccme-accent)]",
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {kpis.map((k) => (
          <KpiCard key={k.label} label={k.label} value={k.value} accent={k.accent} />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-[var(--ccme-primary)]">Heures par jour (semaine)</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hoursChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ccme-border)" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="hours" fill="var(--ccme-primary)" radius={[4, 4, 0, 0]} name="Total" />
                <Bar dataKey="billable" fill="var(--ccme-accent)" radius={[4, 4, 0, 0]} name="Facturable" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-[var(--ccme-primary)]">Évolution productivité</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={productivityChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ccme-border)" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="var(--ccme-accent)"
                  strokeWidth={2}
                  dot={{ fill: "var(--ccme-accent)" }}
                  name="Score %"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-[var(--ccme-primary)]">Alertes intelligentes</h3>
        <ul className="mt-4 space-y-3">
          {insights.length === 0 && (
            <li className="text-sm text-[var(--ccme-muted)]">Aucune alerte — données insuffisantes ou situation normale.</li>
          )}
          {insights.map((insight) => (
            <li
              key={insight.id}
              className={`rounded-lg border px-4 py-3 ${
                insight.severity === "high"
                  ? "border-red-200 bg-red-50"
                  : insight.severity === "medium"
                    ? "border-amber-200 bg-amber-50"
                    : "border-[var(--ccme-border)] bg-[var(--ccme-surface)]"
              }`}
            >
              <p className="font-medium text-[var(--ccme-primary)]">{insight.title}</p>
              <p className="mt-1 text-sm text-[var(--ccme-muted)]">{insight.description}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
