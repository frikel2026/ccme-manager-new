import { NextResponse } from "next/server";
import type { CreateStaffUserPayload } from "@/lib/admin/staff-users";
import {
  BACK_OFFICE_ROLES,
  canManageUsers,
} from "@/lib/auth/staff-roles";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function validatePayload(body: unknown): CreateStaffUserPayload | { error: string } {
  if (!body || typeof body !== "object") {
    return { error: "Corps de requête invalide." };
  }

  const data = body as Record<string, unknown>;
  const first_name = String(data.first_name ?? "").trim();
  const last_name = String(data.last_name ?? "").trim();
  const email = String(data.email ?? "").trim().toLowerCase();
  const role = String(data.role ?? "").trim();
  const temporary_password = String(data.temporary_password ?? "");
  const is_active = data.is_active !== false;

  if (!first_name || !last_name) {
    return { error: "Le prénom et le nom sont obligatoires." };
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Adresse email invalide." };
  }

  if (!(BACK_OFFICE_ROLES as readonly string[]).includes(role)) {
    return { error: "Rôle invalide." };
  }

  if (temporary_password.length < 8) {
    return { error: "Le mot de passe temporaire doit contenir au moins 8 caractères." };
  }

  return {
    first_name,
    last_name,
    email,
    role,
    temporary_password,
    is_active,
  };
}

export async function POST(request: Request) {
  try {
    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json(
        {
          error:
            "Supabase non configuré. Ajoutez SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans .env.local.",
        },
        { status: 503 }
      );
    }

    const session = await getStaffSessionFromRequest();

    if (!session) {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    if (!canManageUsers(session.role)) {
      return NextResponse.json(
        { error: "Accès refusé : rôle super_admin ou admin requis." },
        { status: 403 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "JSON invalide." },
        { status: 400 }
      );
    }

    const validated = validatePayload(body);
    if ("error" in validated) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const admin = createAdminClient();

    const { data: existingProfile } = await admin
      .from("staff_profiles")
      .select("id")
      .eq("email", validated.email)
      .maybeSingle();

    if (existingProfile) {
      return NextResponse.json(
        { error: "Un utilisateur avec cet email existe déjà." },
        { status: 409 }
      );
    }

    const { data: authData, error: authError } =
      await admin.auth.admin.createUser({
        email: validated.email,
        password: validated.temporary_password,
        email_confirm: true,
        user_metadata: {
          first_name: validated.first_name,
          last_name: validated.last_name,
          role: validated.role,
        },
      });

    if (authError || !authData.user) {
      const message = authError?.message ?? "Création Auth impossible.";
      const status =
        message.toLowerCase().includes("already") ||
        message.toLowerCase().includes("registered")
          ? 409
          : 400;
      return NextResponse.json({ error: message }, { status });
    }

    const { error: profileError } = await admin.from("staff_profiles").insert({
      id: authData.user.id,
      first_name: validated.first_name,
      last_name: validated.last_name,
      email: validated.email,
      role: validated.role,
      is_active: validated.is_active,
    });

    if (profileError) {
      await admin.auth.admin.deleteUser(authData.user.id);
      return NextResponse.json(
        { error: profileError.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        user: {
          id: authData.user.id,
          email: validated.email,
          first_name: validated.first_name,
          last_name: validated.last_name,
          role: validated.role,
          is_active: validated.is_active,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur serveur lors de la création de l'utilisateur.",
      },
      { status: 500 }
    );
  }
}
