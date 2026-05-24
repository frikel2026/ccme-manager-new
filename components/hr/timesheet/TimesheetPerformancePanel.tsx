"use client";

import { useCallback, useState } from "react";
import type { PerformanceReviewRow } from "@/lib/hr/timesheet/types";

type Props = {
  canEdit: boolean;
  staffOptions: { id: string; label: string }[];
  defaultEmployeeId?: string;
};

export function TimesheetPerformancePanel({ canEdit, staffOptions, defaultEmployeeId }: Props) {
  const now = new Date();
  const [employeeId, setEmployeeId] = useState(defaultEmployeeId ?? staffOptions[0]?.id ?? "");
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [review, setReview] = useState<PerformanceReviewRow | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    qualityScore: "",
    punctualityScore: "",
    reliabilityScore: "",
    bonusAmount: "",
    bonusReason: "",
    observations: "",
  });

  const load = useCallback(async () => {
    if (!employeeId) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/hr/timesheets/performance?employee_id=${employeeId}&month=${month}&year=${year}`
      );
      const json = await res.json();
      if (json.review) {
        setReview(json.review);
        setForm({
          qualityScore: json.review.qualityScore != null ? String(json.review.qualityScore) : "",
          punctualityScore:
            json.review.punctualityScore != null ? String(json.review.punctualityScore) : "",
          reliabilityScore:
            json.review.reliabilityScore != null ? String(json.review.reliabilityScore) : "",
          bonusAmount: json.review.bonusAmount != null ? String(json.review.bonusAmount) : "",
          bonusReason: json.review.bonusReason ?? "",
          observations: json.review.observations ?? "",
        });
      }
    } finally {
      setLoading(false);
    }
  }, [employeeId, month, year]);

  const save = async () => {
    if (!employeeId || !canEdit) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/hr/timesheets/performance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employee_id: employeeId,
          period_month: month,
          period_year: year,
          quality_score: form.qualityScore ? Number(form.qualityScore) : null,
          punctuality_score: form.punctualityScore ? Number(form.punctualityScore) : null,
          reliability_score: form.reliabilityScore ? Number(form.reliabilityScore) : null,
          bonus_amount: form.bonusAmount ? Number(form.bonusAmount) : null,
          bonus_reason: form.bonusReason || null,
          observations: form.observations || null,
        }),
      });
      if (res.ok) await load();
    } finally {
      setSaving(false);
    }
  };

  const fmt = (m: number) => {
    const h = Math.floor(m / 60);
    const min = m % 60;
    return h > 0 ? `${h}h ${min}min` : `${min} min`;
  };

  return (
    <div className="space-y-6 rounded-xl border border-[var(--ccme-border)] bg-[var(--ccme-surface-elevated)] p-6">
      <h3 className="text-sm font-semibold text-[var(--ccme-primary)]">Évaluation collaborateur</h3>
      <div className="flex flex-wrap gap-3">
        {staffOptions.length > 1 && (
          <select
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
          >
            {staffOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        )}
        <select
          value={month}
          onChange={(e) => setMonth(Number(e.target.value))}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
        >
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
            <option key={m} value={m}>
              {new Date(2000, m - 1).toLocaleString("fr-FR", { month: "long" })}
            </option>
          ))}
        </select>
        <input
          type="number"
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="w-24 rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {loading ? "Calcul…" : "Calculer"}
        </button>
      </div>

      {review && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Temps total" value={fmt(review.totalMinutes)} />
            <Metric label="Productif" value={`${fmt(review.productiveMinutes)} (${review.productivityPct}%)`} />
            <Metric label="Facturable" value={`${fmt(review.billableMinutes)} (${review.billablePct}%)`} />
            <Metric label="Missions clôturées" value={String(review.completedMissions)} />
            <Metric label="Obligations clôturées" value={String(review.completedObligations)} />
            <Metric label="Retards / tâches" value={String(review.lateTasks)} />
          </div>

          {canEdit && (
            <div className="grid gap-4 border-t border-[var(--ccme-border)] pt-6 sm:grid-cols-2">
              <Field
                label="Score qualité (0-100)"
                value={form.qualityScore}
                onChange={(v) => setForm((f) => ({ ...f, qualityScore: v }))}
              />
              <Field
                label="Score ponctualité (0-100)"
                value={form.punctualityScore}
                onChange={(v) => setForm((f) => ({ ...f, punctualityScore: v }))}
              />
              <Field
                label="Score fiabilité (0-100)"
                value={form.reliabilityScore}
                onChange={(v) => setForm((f) => ({ ...f, reliabilityScore: v }))}
              />
              <Field
                label="Prime (MAD)"
                value={form.bonusAmount}
                onChange={(v) => setForm((f) => ({ ...f, bonusAmount: v }))}
              />
              <div className="sm:col-span-2">
                <Field
                  label="Motif prime"
                  value={form.bonusReason}
                  onChange={(v) => setForm((f) => ({ ...f, bonusReason: v }))}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs text-[var(--ccme-muted)]">Observations</label>
                <textarea
                  value={form.observations}
                  onChange={(e) => setForm((f) => ({ ...f, observations: e.target.value }))}
                  rows={3}
                  className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={save}
                disabled={saving}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2"
              >
                {saving ? "Enregistrement…" : "Enregistrer l'évaluation"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-[var(--ccme-surface)] p-3">
      <p className="text-[10px] uppercase tracking-wide text-[var(--ccme-muted)]">{label}</p>
      <p className="mt-1 text-sm font-semibold text-[var(--ccme-primary)]">{value}</p>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="text-xs text-[var(--ccme-muted)]">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
      />
    </div>
  );
}
