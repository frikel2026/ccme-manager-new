import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export type AuditAction = "CREATE" | "UPDATE" | "DELETE" | "LOGIN" | "EXPORT";

interface AuditLogParams {
  userId?: string;
  userName?: string;
  action: AuditAction;
  module: string;
  entityId?: string;
  description: string;
  ipAddress?: string;
  userAgent?: string;
}

export async function auditLog(params: AuditLogParams): Promise<void> {
  if (!isSupabaseAdminConfigured()) return;

  try {
    const admin = createAdminClient();
    await admin.from("audit_logs").insert({
      user_id: params.userId || null,
      user_name: params.userName || "Système",
      action: params.action,
      module: params.module,
      entity_id: params.entityId || null,
      description: params.description,
      ip_address: params.ipAddress || null,
      user_agent: params.userAgent || null,
    });
  } catch {
    // Never block the main flow for audit logging failures
  }
}
