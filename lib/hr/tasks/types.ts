import type { HrTaskPriority, HrTaskStatus } from "@/lib/hr/types";
import type { HrTaskType } from "./constants";

export type HrTaskRow = {
  id: string;
  title: string;
  description: string | null;
  task_type: HrTaskType | string;
  status: HrTaskStatus;
  priority: HrTaskPriority;
  assigned_to: string | null;
  assignee_name?: string | null;
  created_by: string | null;
  client_id: string | null;
  client_name?: string | null;
  dossier_id: string | null;
  obligation_id: string | null;
  mission_id: string | null;
  due_date: string | null;
  start_date: string | null;
  completed_at: string | null;
  estimated_minutes: number;
  spent_minutes: number;
  depends_on: string | null;
  recurrence_rule: string | null;
  attachments: unknown[];
  comments_count: number;
  is_late?: boolean;
  created_at: string;
  updated_at: string;
};

export type HrTaskComment = {
  id: string;
  task_id: string;
  user_id: string | null;
  author_name?: string | null;
  comment: string;
  created_at: string;
};

export type HrTaskActivity = {
  id: string;
  task_id: string;
  action: string;
  old_value: string | null;
  new_value: string | null;
  user_id: string | null;
  created_at: string;
};

export type HrTaskFilters = {
  staff_id?: string;
  status?: string;
  priority?: string;
  client_id?: string;
  task_type?: string;
  search?: string;
  late_only?: boolean;
  completed_only?: boolean;
  period?: "week" | "month" | "all";
  assigned_to_me?: string;
};

export type HrTaskLookups = {
  staff: { id: string; name: string }[];
  clients: { id: string; name: string }[];
};

export type EmployeeTaskStats = {
  assigned: number;
  completed: number;
  late: number;
  spent_minutes: number;
  by_type: Record<string, number>;
};
