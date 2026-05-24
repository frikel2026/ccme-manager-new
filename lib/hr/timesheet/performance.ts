import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { calculateEmployeeProductivity } from "./billing";
import {
  countCompletedObligationsForStaff,
  countLateObligationsForStaff,
  listTimesheetEntries,
} from "./repository";
import type { PerformanceReviewRow } from "./types";

export async function computeEmployeePerformance(
  employeeId: string,
  periodMonth: number,
  periodYear: number
): Promise<PerformanceReviewRow> {
  const from = `${periodYear}-${String(periodMonth).padStart(2, "0")}-01`;
  const lastDay = new Date(periodYear, periodMonth, 0).getDate();
  const to = `${periodYear}-${String(periodMonth).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const [metrics, completedObligations, lateTasks, missionsCount] = await Promise.all([
    calculateEmployeeProductivity(employeeId, from, to),
    countCompletedObligationsForStaff(employeeId, from, to),
    countLateObligationsForStaff(employeeId),
    countCompletedMissions(employeeId, from, to),
  ]);

  return {
    employeeId,
    periodMonth,
    periodYear,
    totalMinutes: metrics.totalMinutes,
    productiveMinutes: metrics.productiveMinutes,
    nonProductiveMinutes: metrics.nonProductiveMinutes,
    billableMinutes: metrics.billableMinutes,
    nonBillableMinutes: metrics.nonBillableMinutes,
    completedMissions: missionsCount,
    completedObligations,
    lateTasks,
    productivityPct: metrics.productivityPct,
    billablePct: metrics.billablePct,
  };
}

async function countCompletedMissions(employeeId: string, from: string, to: string): Promise<number> {
  if (!isSupabaseAdminConfigured()) return 0;
  const admin = createAdminClient();
  const { count, error } = await admin
    .from("hr_missions")
    .select("id", { count: "exact", head: true })
    .eq("assigned_to", employeeId)
    .eq("status", "completed")
    .gte("updated_at", `${from}T00:00:00`)
    .lte("updated_at", `${to}T23:59:59`);
  if (error) return 0;
  return count ?? 0;
}

export async function loadPerformanceReview(
  employeeId: string,
  periodMonth: number,
  periodYear: number
): Promise<PerformanceReviewRow> {
  const computed = await computeEmployeePerformance(employeeId, periodMonth, periodYear);

  if (!isSupabaseAdminConfigured()) return computed;

  const admin = createAdminClient();
  const { data } = await admin
    .from("employee_performance_reviews")
    .select("*")
    .eq("employee_id", employeeId)
    .eq("period_month", periodMonth)
    .eq("period_year", periodYear)
    .maybeSingle();

  if (!data) return computed;

  return {
    ...computed,
    id: data.id as string,
    qualityScore: data.quality_score != null ? Number(data.quality_score) : null,
    productivityScore: data.productivity_score != null ? Number(data.productivity_score) : null,
    punctualityScore: data.punctuality_score != null ? Number(data.punctuality_score) : null,
    reliabilityScore: data.reliability_score != null ? Number(data.reliability_score) : null,
    bonusAmount: data.bonus_amount != null ? Number(data.bonus_amount) : null,
    bonusReason: data.bonus_reason as string | null,
    observations: data.observations as string | null,
  };
}

export async function savePerformanceReview(
  review: PerformanceReviewRow,
  reviewedBy: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseAdminConfigured()) return { ok: false, error: "Supabase non configuré" };

  const admin = createAdminClient();
  const row = {
    employee_id: review.employeeId,
    period_month: review.periodMonth,
    period_year: review.periodYear,
    total_minutes: review.totalMinutes,
    productive_minutes: review.productiveMinutes,
    non_productive_minutes: review.nonProductiveMinutes,
    billable_minutes: review.billableMinutes,
    non_billable_minutes: review.nonBillableMinutes,
    completed_missions: review.completedMissions,
    completed_obligations: review.completedObligations,
    late_tasks: review.lateTasks,
    quality_score: review.qualityScore,
    productivity_score: review.productivityScore ?? review.productivityPct,
    punctuality_score: review.punctualityScore,
    reliability_score: review.reliabilityScore,
    bonus_amount: review.bonusAmount,
    bonus_reason: review.bonusReason,
    observations: review.observations,
    reviewed_by: reviewedBy,
  };

  const { error } = await admin.from("employee_performance_reviews").upsert(row, {
    onConflict: "employee_id,period_month,period_year",
  });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function listStaffPerformanceSummaries(
  from: string,
  to: string
): Promise<PerformanceReviewRow[]> {
  if (!isSupabaseAdminConfigured()) return [];
  const admin = createAdminClient();
  const { data: staff } = await admin
    .from("staff_profiles")
    .select("id, first_name, last_name")
    .eq("is_active", true);

  const results: PerformanceReviewRow[] = [];
  for (const s of staff ?? []) {
    const metrics = await calculateEmployeeProductivity(s.id as string, from, to);
    results.push({
      employeeId: s.id as string,
      employeeName: `${s.first_name ?? ""} ${s.last_name ?? ""}`.trim(),
      periodMonth: new Date(from).getMonth() + 1,
      periodYear: new Date(from).getFullYear(),
      ...metrics,
      completedMissions: 0,
      completedObligations: 0,
      lateTasks: 0,
      productivityPct: metrics.productivityPct,
      billablePct: metrics.billablePct,
    });
  }
  return results.sort((a, b) => b.totalMinutes - a.totalMinutes);
}
