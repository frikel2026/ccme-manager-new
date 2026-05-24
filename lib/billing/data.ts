import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import {
  getBillingConnectionStatus,
  shouldUseMockBilling,
  type BillingConnectionStatus,
} from "./connection";
import {
  MOCK_AGING,
  MOCK_ARTICLES,
  MOCK_BILLING_STATS,
  MOCK_CHEQUES_LCN,
  MOCK_CLIENT_CREDITS,
  MOCK_EXPENSES,
  MOCK_INVOICES,
  MOCK_PAYMENTS,
  MOCK_QUOTES,
  MOCK_REVENUE_CHART,
  MOCK_STOCK_MOVEMENTS,
  MOCK_TOP_CLIENTS,
} from "./mock-data";
import type {
  BillingDashboardStats,
  BillingInvoice,
  BillingQuote,
  ClientCredit,
} from "./types";

export type BillingLoadResult<T> = {
  connection: BillingConnectionStatus;
  data: T;
};

async function resolveConnection(): Promise<BillingConnectionStatus> {
  return getBillingConnectionStatus();
}

function mapInvoice(row: Record<string, unknown>, clientName?: string): BillingInvoice {
  const total = Number(row.total ?? 0);
  const paidAmount = Number(row.paid_amount ?? 0);
  return {
    id: String(row.id),
    number: String(row.number ?? row.id),
    clientName,
    issueDate: String(row.issue_date),
    dueDate: row.due_date as string | undefined,
    status: String(row.status) as BillingInvoice["status"],
    documentType: ((row.document_type as string) ?? "invoice") as "invoice" | "credit_note" | "proforma",
    subtotal: Number(row.subtotal ?? 0),
    vatAmount: Number(row.vat_amount ?? 0),
    total,
    paidAmount,
    balanceDue: Number(row.balance_due ?? total - paidAmount),
    currency: String(row.currency ?? "MAD"),
    sendMode: row.send_mode as string | undefined,
    reminderMode: row.reminder_mode as string | undefined,
    lastSentAt: row.last_sent_at as string | undefined,
    nextReminderAt: row.next_reminder_at as string | undefined,
    receiptSentAt: row.receipt_sent_at as string | undefined,
  };
}

export async function loadBillingDashboard(): Promise<
  BillingLoadResult<{
    stats: BillingDashboardStats;
    revenueChart: Array<{ month: string; revenue: number; paid: number }>;
    topClients: Array<{ name: string; revenue: number }>;
    aging: Array<{ bucket: string; amount: number }>;
  }>
> {
  const connection = await resolveConnection();
  if (shouldUseMockBilling(connection)) {
    return {
      connection,
      data: {
        stats: MOCK_BILLING_STATS,
        revenueChart: MOCK_REVENUE_CHART,
        topClients: MOCK_TOP_CLIENTS,
        aging: MOCK_AGING,
      },
    };
  }

  if (connection.mode === "supabase" && !connection.tablesReady) {
    const empty: BillingDashboardStats = {
      revenueMonth: 0,
      invoicesIssued: 0,
      invoicesPaid: 0,
      invoicesUnpaid: 0,
      quotesPending: 0,
      paymentsReceived: 0,
      creditNotes: 0,
      paymentDelays: 0,
      vatCollected: 0,
      clientBalance: 0,
    };
    return { connection, data: { stats: empty, revenueChart: [], topClients: [], aging: [] } };
  }

  const admin = createAdminClient();
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);

  const [invoicesRes, quotesRes, paymentsRes] = await Promise.all([
    admin.from("invoices").select("id, status, total, paid_amount, vat_amount, issue_date, due_date, document_type, client_id, clients(name)"),
    admin.from("billing_quotes").select("id, status").in("status", ["draft", "sent"]),
    admin.from("billing_payments").select("amount, payment_date").order("payment_date"),
  ]);

  const invoices = invoicesRes.error ? [] : (invoicesRes.data ?? []);
  const payments = paymentsRes.error ? [] : (paymentsRes.data ?? []);

  const monthPayments = payments.filter((p) => (p.payment_date as string) >= monthStart);

  const stats: BillingDashboardStats = {
    revenueMonth: invoices
      .filter((i) => (i.issue_date as string) >= monthStart && i.document_type !== "credit_note")
      .reduce((s, i) => s + Number(i.total), 0),
    invoicesIssued: invoices.filter((i) => i.document_type !== "credit_note").length,
    invoicesPaid: invoices.filter((i) => i.status === "paid" && i.document_type !== "credit_note").length,
    invoicesUnpaid: invoices.filter((i) => !["paid", "cancelled"].includes(i.status as string) && i.document_type !== "credit_note").length,
    quotesPending: quotesRes.error ? 0 : (quotesRes.data?.length ?? 0),
    paymentsReceived: monthPayments.reduce((s, p) => s + Number(p.amount), 0),
    creditNotes: invoices.filter((i) => (i as { document_type?: string }).document_type === "credit_note").length,
    paymentDelays: invoices.filter((i) => i.status === "overdue" || (i.due_date && (i.due_date as string) < today && !["paid", "cancelled"].includes(i.status as string))).length,
    vatCollected: invoices.filter((i) => i.document_type !== "credit_note").reduce((s, i) => s + Number(i.vat_amount ?? 0), 0),
    clientBalance: invoices.filter((i) => i.document_type !== "credit_note").reduce((s, i) => s + Number(i.total) - Number(i.paid_amount ?? 0), 0),
  };

  const revenueChart = buildRevenueChart(invoices, payments);
  const topClients = buildTopClients(invoices);
  const aging = buildAgingBuckets(invoices, today);

  return {
    connection,
    data: { stats, revenueChart, topClients, aging },
  };
}

function buildRevenueChart(
  invoices: Array<Record<string, unknown>>,
  payments: Array<Record<string, unknown>>
): Array<{ month: string; revenue: number; paid: number }> {
  const months: Record<string, { revenue: number; paid: number }> = {};
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = d.toISOString().slice(0, 7);
    const label = d.toLocaleDateString("fr-FR", { month: "short" });
    months[key] = { revenue: 0, paid: 0 };
  }

  for (const inv of invoices) {
    if (inv.document_type === "credit_note") continue;
    const key = String(inv.issue_date).slice(0, 7);
    if (months[key]) months[key].revenue += Number(inv.total);
  }

  for (const p of payments) {
    const key = String(p.payment_date).slice(0, 7);
    if (months[key]) months[key].paid += Number(p.amount);
  }

  return Object.entries(months).map(([key, val]) => {
    const d = new Date(key + "-01");
    return { month: d.toLocaleDateString("fr-FR", { month: "short" }), revenue: Math.round(val.revenue), paid: Math.round(val.paid) };
  });
}

function buildTopClients(invoices: Array<Record<string, unknown>>): Array<{ name: string; revenue: number }> {
  const clientMap: Record<string, { name: string; revenue: number }> = {};
  for (const inv of invoices) {
    if (inv.document_type === "credit_note" || inv.status === "cancelled") continue;
    const clientName = ((inv.clients as { name?: string } | null)?.name) ?? "Sans client";
    if (!clientMap[clientName]) clientMap[clientName] = { name: clientName, revenue: 0 };
    clientMap[clientName].revenue += Number(inv.total);
  }
  return Object.values(clientMap)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)
    .map((c) => ({ name: c.name, revenue: Math.round(c.revenue) }));
}

function buildAgingBuckets(
  invoices: Array<Record<string, unknown>>,
  today: string
): Array<{ bucket: string; amount: number }> {
  const buckets = { "0-30j": 0, "31-60j": 0, "61-90j": 0, "90j+": 0 };
  const todayMs = new Date(today).getTime();

  for (const inv of invoices) {
    if (inv.status === "paid" || inv.status === "cancelled" || inv.document_type === "credit_note") continue;
    const outstanding = Number(inv.total) - Number(inv.paid_amount ?? 0);
    if (outstanding <= 0) continue;
    const dueDate = (inv.due_date as string) || (inv.issue_date as string);
    const daysLate = Math.max(0, Math.floor((todayMs - new Date(dueDate).getTime()) / 86400000));

    if (daysLate <= 30) buckets["0-30j"] += outstanding;
    else if (daysLate <= 60) buckets["31-60j"] += outstanding;
    else if (daysLate <= 90) buckets["61-90j"] += outstanding;
    else buckets["90j+"] += outstanding;
  }

  return Object.entries(buckets).map(([bucket, amount]) => ({ bucket, amount: Math.round(amount) }));
}

export async function loadInvoices(): Promise<BillingLoadResult<BillingInvoice[]>> {
  const connection = await resolveConnection();
  if (shouldUseMockBilling(connection)) {
    return { connection, data: MOCK_INVOICES };
  }
  if (connection.mode === "supabase" && !connection.tablesReady) {
    return { connection, data: [] };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("invoices")
    .select("*, clients(name)")
    .order("issue_date", { ascending: false })
    .limit(100);

  if (error) return { connection, data: [] };

  return {
    connection,
    data: (data ?? []).map((row) => {
      const c = row.clients as { name?: string } | null;
      return mapInvoice(row as Record<string, unknown>, c?.name);
    }),
  };
}

export async function loadQuotes(): Promise<BillingLoadResult<BillingQuote[]>> {
  const connection = await resolveConnection();
  if (shouldUseMockBilling(connection)) {
    return { connection, data: MOCK_QUOTES };
  }
  if (connection.mode === "supabase" && !connection.tablesReady) {
    return { connection, data: [] };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("billing_quotes")
    .select("*, clients(name)")
    .order("issue_date", { ascending: false })
    .limit(100);

  if (error) return { connection, data: [] };

  return {
    connection,
    data: (data ?? []).map((row) => ({
      id: row.id,
      number: row.number ?? row.id,
      clientName: (row.clients as { name?: string } | null)?.name,
      issueDate: row.issue_date,
      validUntil: row.valid_until,
      status: row.status,
      total: Number(row.total),
      currency: row.currency,
    })),
  };
}

export async function loadPayments() {
  const connection = await resolveConnection();
  if (shouldUseMockBilling(connection)) {
    return { connection, data: MOCK_PAYMENTS };
  }
  if (connection.mode === "supabase" && !connection.tablesReady) {
    return { connection, data: [] };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("billing_payments")
    .select("*, clients(name), invoices(number)")
    .order("payment_date", { ascending: false })
    .limit(100);

  if (error) return { connection, data: [] };

  return {
    connection,
    data: (data ?? []).map((p) => ({
      id: p.id,
      clientName: (p.clients as { name?: string } | null)?.name,
      invoiceNumber: (p.invoices as { number?: string } | null)?.number,
      amount: Number(p.amount),
      paymentDate: p.payment_date,
      method: p.method,
      reference: p.reference,
      status: p.status,
    })),
  };
}

export async function loadArticles() {
  const connection = await resolveConnection();
  if (shouldUseMockBilling(connection)) {
    return { connection, data: MOCK_ARTICLES };
  }
  if (connection.mode === "supabase" && !connection.tablesReady) {
    return { connection, data: [] };
  }

  const admin = createAdminClient();
  const { data, error } = await admin.from("billing_articles").select("*").order("name").limit(200);

  if (error) return { connection, data: [] };

  return {
    connection,
    data: (data ?? []).map((a) => ({
      id: a.id,
      name: a.name,
      articleType: a.article_type,
      unit: a.unit,
      sellingPrice: Number(a.selling_price),
      vatRate: Number(a.vat_rate),
      stockQuantity: Number(a.stock_quantity),
      isActive: a.is_active,
    })),
  };
}

export async function loadClientCredits() {
  const connection = await resolveConnection();
  if (shouldUseMockBilling(connection)) {
    return { connection, data: MOCK_CLIENT_CREDITS };
  }
  if (connection.mode === "supabase" && !connection.tablesReady) {
    return { connection, data: [] };
  }

  const admin = createAdminClient();
  const { data, error } = await admin.from("billing_client_credit_limits").select("*, clients(name)");

  if (error) return { connection, data: [] };

  return {
    connection,
    data: (data ?? []).map((c) => ({
      id: c.id,
      clientName: (c.clients as { name?: string })?.name ?? "—",
      creditLimit: Number(c.credit_limit),
      currentBalance: Number(c.current_balance),
      riskLevel: c.risk_level as ClientCredit["riskLevel"],
      aging0_30: Number(c.aging_0_30),
      aging31_60: Number(c.aging_31_60),
      aging61_90: Number(c.aging_61_90),
      aging90Plus: Number(c.aging_90_plus),
    })),
  };
}

export async function loadChequesLcn() {
  const connection = await resolveConnection();
  if (shouldUseMockBilling(connection)) {
    return { connection, data: MOCK_CHEQUES_LCN };
  }
  if (connection.mode === "supabase" && !connection.tablesReady) {
    return { connection, data: [] };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("billing_cheques_lcn")
    .select("*, clients(name)")
    .order("due_date", { ascending: true })
    .limit(100);

  if (error) return { connection, data: [] };

  return {
    connection,
    data: (data ?? []).map((r) => ({
      id: r.id,
      type: r.direction,
      instrument: r.instrument_type,
      clientName: (r.clients as { name?: string } | null)?.name ?? "—",
      amount: Number(r.amount),
      dueDate: r.due_date,
      bank: r.bank,
      status: r.status,
    })),
  };
}

export async function loadStockMovements() {
  const connection = await resolveConnection();
  if (shouldUseMockBilling(connection)) {
    return { connection, data: MOCK_STOCK_MOVEMENTS };
  }
  if (connection.mode === "supabase" && !connection.tablesReady) {
    return { connection, data: [] };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("billing_stock_movements")
    .select("*, billing_articles(name)")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return { connection, data: [] };

  return {
    connection,
    data: (data ?? []).map((m) => ({
      id: m.id,
      articleName: (m.billing_articles as { name?: string } | null)?.name ?? "—",
      type: m.movement_type,
      quantity: Number(m.quantity),
      date: String(m.created_at).slice(0, 10),
      warehouse: m.warehouse ?? "Principal",
    })),
  };
}

export async function loadExpenses() {
  const connection = await resolveConnection();
  if (shouldUseMockBilling(connection)) {
    return { connection, data: MOCK_EXPENSES };
  }
  if (connection.mode === "supabase" && !connection.tablesReady) {
    return { connection, data: [] };
  }

  const admin = createAdminClient();
  const { data, error } = await admin.from("billing_expenses").select("*").order("issue_date", { ascending: false }).limit(100);

  if (error) return { connection, data: [] };

  return {
    connection,
    data: (data ?? []).map((e) => ({
      id: e.id,
      supplier: e.supplier_name,
      category: e.expense_type,
      amount: Number(e.amount_ttc),
      vatDeductible: e.vat_deductible ? Number(e.vat_amount) : 0,
      status: e.payment_status,
      date: e.issue_date,
    })),
  };
}
