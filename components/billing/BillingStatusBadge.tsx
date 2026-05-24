import { INVOICE_STATUS_LABELS, QUOTE_STATUS_LABELS } from "@/lib/billing/constants";
import type { InvoiceStatus, QuoteStatus } from "@/lib/billing/types";
import { BillingBadge } from "@/components/billing/ui/BillingBadge";

const INVOICE_TONE: Record<InvoiceStatus, "neutral" | "info" | "warning" | "success" | "danger"> = {
  draft: "neutral",
  issued: "info",
  sent: "info",
  viewed: "info",
  partially_paid: "warning",
  paid: "success",
  overdue: "danger",
  reminded: "warning",
  cancelled: "neutral",
};

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus | string }) {
  const s = status in INVOICE_STATUS_LABELS ? (status as InvoiceStatus) : "draft";
  return <BillingBadge tone={INVOICE_TONE[s]}>{INVOICE_STATUS_LABELS[s]}</BillingBadge>;
}

export function QuoteStatusBadge({ status }: { status: QuoteStatus | string }) {
  const label = status in QUOTE_STATUS_LABELS ? QUOTE_STATUS_LABELS[status as QuoteStatus] : status;
  const tone =
    status === "accepted" ? "success" : status === "rejected" || status === "expired" ? "danger" : status === "sent" ? "info" : "neutral";
  return <BillingBadge tone={tone}>{label}</BillingBadge>;
}
