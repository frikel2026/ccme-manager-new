export type PayrollPeriodStatus = "draft" | "ready" | "exported";

export type PayrollPreparationRow = {
  id: string;
  staff_id: string;
  name: string;
  matricule: string | null;
  department: string | null;
  job_title: string | null;
  salary_type: string | null;
  base_salary: number | null;
  hourly_rate: number | null;
  worked_hours: number;
  overtime_hours: number;
  delay_count: number;
  absence_days: number;
  fixed_bonus: number;
  variable_bonus: number;
  allowances: number;
  productivity_bonus: number;
  performance_bonus: number;
  attendance_bonus: number;
  total_bonus: number;
  deductions: number;
  gross_pay: number;
  estimated_net: number;
  has_compensation: boolean;
  export_status: PayrollPeriodStatus;
  metrics_id: string | null;
};

export type PayrollSummary = {
  period: string;
  period_label: string;
  staff_count: number;
  total_gross: number;
  total_net: number;
  total_hours: number;
  missing_compensation: number;
};

export type PayrollPrepareResult = {
  source: "supabase" | "unconfigured";
  period: string;
  summary: PayrollSummary;
  rows: PayrollPreparationRow[];
};
