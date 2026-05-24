import { redirect } from "next/navigation";
import { cache } from "react";
import { assertBackOfficeStaff, isBackOfficeRole } from "@/lib/auth/staff-roles";
import { isSupabasePublicConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type StaffSession = {
  userId: string;
  email: string | undefined;
  role: string;
  organizationId: string | null;
};

/**
 * Récupère la session Supabase + le profil staff associé. Mémoïsé via React
 * `cache()` afin que les layouts/pages d'une même requête réutilisent le
 * résultat (au lieu de re-fetcher `auth.getUser()` + `staff_profiles`).
 */
const loadStaffSession = cache(async (): Promise<
  | { kind: "ok"; session: StaffSession }
  | { kind: "redirect"; to: string }
> => {
  if (!isSupabasePublicConfigured()) {
    if (process.env.NODE_ENV === "development") {
      return {
        kind: "ok",
        session: {
          userId: "dev-bypass",
          email: "dev@ccme.local",
          role: "super_admin",
          organizationId: "00000000-0000-4000-8000-000000000001",
        },
      };
    }
    return { kind: "redirect", to: "/admin/login?error=supabase_not_configured" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { kind: "redirect", to: "/admin/login?redirectTo=/admin/dashboard" };
  }

  const { data: staff, error } = await supabase
    .from("staff_profiles")
    .select("role, is_active, email")
    .eq("id", user.id)
    .single();

  if (error || !staff) {
    return { kind: "redirect", to: "/admin/login?error=unauthorized" };
  }

  if (!staff.is_active) {
    return { kind: "redirect", to: "/admin/login?error=inactive" };
  }

  if (!isBackOfficeRole(staff.role)) {
    return { kind: "redirect", to: "/admin/login?error=unauthorized" };
  }

  return {
    kind: "ok",
    session: {
      userId: user.id,
      email: user.email ?? staff.email,
      role: staff.role,
      organizationId: null,
    },
  };
});

/**
 * Protège les pages admin (Supabase Auth + table staff_profiles).
 */
export async function requireStaff(): Promise<StaffSession> {
  const result = await loadStaffSession();
  if (result.kind === "redirect") {
    redirect(result.to);
  }
  return result.session;
}

/** For API route handlers — returns null instead of redirecting */
export async function getStaffSessionFromRequest(): Promise<StaffSession | null> {
  if (!isSupabasePublicConfigured()) {
    if (process.env.NODE_ENV === "development") {
      return {
        userId: "dev-bypass",
        email: "dev@ccme.local",
        role: "super_admin",
        organizationId: null,
      };
    }
    return null;
  }

  // Reuse the cached supabase client so this still benefits from request-level
  // memoization when called from route handlers that ran requireStaff().
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: staff } = await supabase
    .from("staff_profiles")
    .select("role, is_active, email")
    .eq("id", user.id)
    .single();

  if (!assertBackOfficeStaff(staff)) return null;

  return {
    userId: user.id,
    email: user.email ?? staff.email,
    role: staff.role,
    organizationId: null,
  };
}
