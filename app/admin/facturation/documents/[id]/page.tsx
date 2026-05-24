import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadCompanySettings } from "@/lib/billing/company";
import { DocumentPreviewClient } from "@/components/billing/documents/DocumentPreviewClient";

export const dynamic = "force-dynamic";

const CLIENT_SELECT = "name, raison_sociale, email, telephone, ice, adresse";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ type?: string }>;
};

export default async function DocumentPreviewPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { type } = await searchParams;
  const admin = createAdminClient();
  const company = await loadCompanySettings();

  let document: Record<string, unknown> | null = null;
  let lines: Array<Record<string, unknown>> = [];
  let client: Record<string, unknown> | null = null;
  let documentType = type ?? "invoice";

  if (type === "receipt") {
    const { data, error } = await admin
      .from("payment_receipts")
      .select(`*, clients(${CLIENT_SELECT}), invoices(number, total, paid_amount)`)
      .eq("id", id)
      .single();
    if (error || !data) notFound();
    document = data;
    client = data.clients as Record<string, unknown>;
    documentType = "receipt";
  } else if (type === "quote") {
    const { data, error } = await admin
      .from("billing_quotes")
      .select(`*, clients(${CLIENT_SELECT}), billing_quote_items(*)`)
      .eq("id", id)
      .single();
    if (error || !data) notFound();
    document = data;
    client = data.clients as Record<string, unknown>;
    lines = (data.billing_quote_items as Array<Record<string, unknown>>) ?? [];
    documentType = "quote";
  } else {
    const { data, error } = await admin
      .from("invoices")
      .select(`*, clients(${CLIENT_SELECT}), invoice_lines(*)`)
      .eq("id", id)
      .single();
    if (error || !data) notFound();
    document = data;
    client = data.clients as Record<string, unknown>;
    lines = (data.invoice_lines as Array<Record<string, unknown>>) ?? [];
    documentType = (data.document_type as string) === "credit_note"
      ? "credit_note"
      : type === "proforma" ? "proforma" : "invoice";
  }

  const mappedLines = lines
    .sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0))
    .map((l) => ({
      description: String(l.description ?? ""),
      quantity: Number(l.quantity ?? 1),
      unitPrice: Number(l.unit_price ?? 0),
      vatRate: Number(l.vat_rate ?? 20),
      totalHt: Number(l.amount ?? Number(l.quantity ?? 1) * Number(l.unit_price ?? 0)),
      totalTtc: Number(l.amount ?? 0) * (1 + Number(l.vat_rate ?? 20) / 100),
    }));

  const clientName = String(
    (client as Record<string, unknown>)?.name ||
    (client as Record<string, unknown>)?.raison_sociale ||
    "Client"
  );

  const docProps = {
    company,
    documentType: documentType as "invoice" | "credit_note" | "quote" | "proforma" | "receipt",
    documentNumber: String(document!.number ?? document!.receipt_number ?? id),
    issueDate: String(document!.issue_date ?? document!.payment_date ?? ""),
    dueDate: document!.due_date ? String(document!.due_date) : undefined,
    client: {
      name: clientName,
      address: (client as Record<string, unknown>)?.adresse as string | undefined,
      ice: (client as Record<string, unknown>)?.ice as string | undefined,
      email: (client as Record<string, unknown>)?.email as string | undefined,
      phone: (client as Record<string, unknown>)?.telephone as string | undefined,
    },
    lines: mappedLines,
    subtotal: Number(document!.subtotal ?? 0),
    vatAmount: Number(document!.vat_amount ?? 0),
    discountAmount: Number(document!.discount_amount ?? 0),
    total: Number(document!.total ?? document!.amount_paid ?? 0),
    paidAmount: document!.paid_amount !== undefined ? Number(document!.paid_amount) : undefined,
    remainingAmount: document!.remaining_amount !== undefined ? Number(document!.remaining_amount) : undefined,
    paymentMethod: document!.payment_method as string | undefined,
    paymentReference: document!.payment_reference as string | undefined,
    paymentDate: document!.payment_date ? String(document!.payment_date) : undefined,
    relatedInvoiceNumber: ((document!.invoices as Record<string, unknown>)?.number as string) ?? undefined,
    notes: document!.notes as string | undefined,
    showStamp: document!.show_stamp !== false,
    showSignature: document!.show_signature !== false,
  };

  const clientEmail = (client as Record<string, unknown>)?.email as string | undefined;
  const clientPhone = (client as Record<string, unknown>)?.telephone as string | undefined;

  return (
    <DocumentPreviewClient
      docProps={docProps}
      documentId={id}
      documentType={documentType}
      clientEmail={clientEmail}
      clientPhone={clientPhone}
      clientName={docProps.client.name}
    />
  );
}
