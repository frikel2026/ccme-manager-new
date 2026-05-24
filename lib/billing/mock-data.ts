import type {
  BillingArticle,
  BillingDashboardStats,
  BillingInvoice,
  BillingPayment,
  BillingQuote,
  ClientCredit,
} from "./types";

export const MOCK_BILLING_STATS: BillingDashboardStats = {
  revenueMonth: 284500,
  invoicesIssued: 42,
  invoicesPaid: 31,
  invoicesUnpaid: 11,
  quotesPending: 8,
  paymentsReceived: 198200,
  creditNotes: 2,
  paymentDelays: 5,
  vatCollected: 56900,
  clientBalance: 87400,
};

export const MOCK_REVENUE_CHART = [
  { month: "Jan", revenue: 210000, paid: 195000 },
  { month: "Fév", revenue: 245000, paid: 220000 },
  { month: "Mar", revenue: 268000, paid: 250000 },
  { month: "Avr", revenue: 284500, paid: 198200 },
];

export const MOCK_TOP_CLIENTS = [
  { name: "Atlas Trading", revenue: 68000 },
  { name: "Médina Services", revenue: 52000 },
  { name: "GreenTech", revenue: 41000 },
];

export const MOCK_AGING = [
  { bucket: "0-30j", amount: 42000 },
  { bucket: "31-60j", amount: 28000 },
  { bucket: "61-90j", amount: 12000 },
  { bucket: "+90j", amount: 5400 },
];

export const MOCK_QUOTES: BillingQuote[] = [
  { id: "q1", number: "DEV-2026-0142", clientName: "Atlas Trading SARL", issueDate: "2026-05-10", validUntil: "2026-06-10", status: "sent", total: 18500, currency: "MAD" },
  { id: "q2", number: "DEV-2026-0143", clientName: "Rif Consulting", issueDate: "2026-05-12", validUntil: "2026-06-12", status: "accepted", total: 9200, currency: "MAD" },
  { id: "q3", number: "DEV-2026-0140", clientName: "Médina Services", issueDate: "2026-04-01", validUntil: "2026-05-01", status: "expired", total: 4500, currency: "MAD" },
];

export const MOCK_INVOICES: BillingInvoice[] = [
  { id: "i1", number: "FAC-2026-0089", clientName: "Atlas Trading SARL", issueDate: "2026-04-15", dueDate: "2026-05-15", status: "paid", documentType: "invoice", subtotal: 3750, vatAmount: 750, total: 4500, paidAmount: 4500, currency: "MAD" },
  { id: "i2", number: "FAC-2026-0094", clientName: "Médina Services", issueDate: "2026-05-01", dueDate: "2026-05-31", status: "sent", documentType: "invoice", subtotal: 2333, vatAmount: 467, total: 2800, paidAmount: 0, currency: "MAD" },
  { id: "i3", number: "FAC-2026-0098", clientName: "Rif Consulting", issueDate: "2026-04-01", dueDate: "2026-05-01", status: "overdue", documentType: "invoice", subtotal: 1000, vatAmount: 200, total: 1200, paidAmount: 0, currency: "MAD" },
  { id: "i4", number: "AV-2026-0003", clientName: "GreenTech", issueDate: "2026-05-05", status: "paid", documentType: "credit_note", subtotal: -500, vatAmount: -100, total: -600, paidAmount: -600, currency: "MAD" },
];

export const MOCK_PAYMENTS: BillingPayment[] = [
  { id: "p1", clientName: "Atlas Trading SARL", invoiceNumber: "FAC-2026-0089", amount: 4500, paymentDate: "2026-05-14", method: "bank_transfer", reference: "VIR-88421", status: "completed" },
  { id: "p2", clientName: "Médina Services", invoiceNumber: "FAC-2026-0090", amount: 1500, paymentDate: "2026-05-18", method: "cheque", reference: "CHQ-9921", status: "pending" },
];

export const MOCK_ARTICLES: BillingArticle[] = [
  { id: "a1", name: "Honoraires comptables mensuels", articleType: "service", unit: "mois", sellingPrice: 3500, vatRate: 20, stockQuantity: 0, isActive: true },
  { id: "a2", name: "Déclaration TVA", articleType: "service", unit: "déclaration", sellingPrice: 800, vatRate: 20, stockQuantity: 0, isActive: true },
  { id: "a3", name: "Liasses fiscales", articleType: "service", unit: "dossier", sellingPrice: 4500, vatRate: 20, stockQuantity: 0, isActive: true },
];

export const MOCK_CLIENT_CREDITS: ClientCredit[] = [
  { id: "c1", clientName: "Atlas Trading SARL", creditLimit: 50000, currentBalance: 12000, riskLevel: "low", aging0_30: 12000, aging31_60: 0, aging61_90: 0, aging90Plus: 0 },
  { id: "c2", clientName: "Rif Consulting", creditLimit: 20000, currentBalance: 18500, riskLevel: "high", aging0_30: 0, aging31_60: 1200, aging61_90: 0, aging90Plus: 17300 },
];

export const MOCK_CHEQUES_LCN = [
  { id: "ch1", type: "received", instrument: "cheque", clientName: "Médina Services", amount: 2800, dueDate: "2026-06-01", bank: "Attijariwafa", status: "pending" },
  { id: "ch2", type: "issued", instrument: "lcn", clientName: "Fournisseur ABC", amount: 12000, dueDate: "2026-05-25", bank: "BMCE", status: "deposited" },
];

export const MOCK_STOCK_MOVEMENTS = [
  { id: "s1", articleName: "Cartouches toner", type: "entry", quantity: 24, date: "2026-05-10", warehouse: "Principal" },
  { id: "s2", articleName: "Cartouches toner", type: "exit", quantity: 6, date: "2026-05-15", warehouse: "Principal" },
];

export const MOCK_EXPENSES = [
  { id: "e1", supplier: "Office Plus", category: "expense", amount: 2400, vatDeductible: 400, status: "paid", date: "2026-05-08" },
  { id: "e2", supplier: "Telecom Maroc", category: "purchase", amount: 890, vatDeductible: 148, status: "pending", date: "2026-05-12" },
];
