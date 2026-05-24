import type { SupabaseClient } from "@supabase/supabase-js";
import type { InvoiceEmailLogType } from "./types";

export async function logInvoiceEmail(
  admin: SupabaseClient,
  params: {
    invoiceId: string;
    clientId?: number | null;
    type: InvoiceEmailLogType;
    mode: "manual" | "automatic" | "webhook" | "simulated";
    emailTo?: string | null;
    emailCc?: string | null;
    subject: string;
    bodySnapshot: string;
    status: string;
    errorMessage?: string | null;
    createdBy?: string | null;
    simulated?: boolean;
  }
) {
  const logType = params.simulated ? "simulated_send" : params.type;
  const logStatus = params.simulated ? "simulated" : params.status;

  await admin.from("invoice_email_logs").insert({
    invoice_id: params.invoiceId,
    client_id: params.clientId ?? null,
    type: logType,
    mode: params.simulated ? "simulated" : params.mode,
    email_to: params.emailTo ?? null,
    email_cc: params.emailCc ?? null,
    subject: params.subject,
    body_snapshot: params.bodySnapshot,
    status: logStatus,
    error_message: params.errorMessage ?? null,
    sent_at: new Date().toISOString(),
    created_by: params.createdBy && params.createdBy !== "dev-bypass" ? params.createdBy : null,
  });
}
