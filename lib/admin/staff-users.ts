export type StaffProfileRow = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type CreateStaffUserPayload = {
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  temporary_password: string;
  is_active: boolean;
};
