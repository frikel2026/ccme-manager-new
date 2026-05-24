import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { AuditLogsClient } from "@/components/admin/AuditLogsClient";

export default async function LogsPage() {
  let logs: Array<Record<string, unknown>> = [];

  if (isSupabaseAdminConfigured()) {
    const admin = createAdminClient();
    const { data } = await admin
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    logs = data || [];
  }

  return <AuditLogsClient initialLogs={logs} />;
}
