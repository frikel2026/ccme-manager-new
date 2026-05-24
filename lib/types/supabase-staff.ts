/**
 * Types manuels pour public.staff_profiles (complément si database.types.ts absent).
 * Aligné sur supabase/031_staff_profiles_hr_columns.sql
 */
export type StaffProfileRow = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  is_active: boolean;
  organization_id?: string;
  department?: string | null;
  job_title?: string | null;
  position?: string | null;
  phone?: string | null;
  hire_date?: string | null;
  hourly_rate?: number | null;
  avatar_url?: string | null;
  manager_id?: string | null;
  hr_metadata?: Record<string, unknown>;
  created_at?: string;
  updated_at?: string;
};

export type StaffProfileInsert = Pick<
  StaffProfileRow,
  "id" | "first_name" | "last_name" | "email" | "role" | "is_active"
> &
  Partial<
    Pick<
      StaffProfileRow,
      | "department"
      | "job_title"
      | "position"
      | "phone"
      | "hire_date"
      | "hourly_rate"
      | "organization_id"
    >
  >;
