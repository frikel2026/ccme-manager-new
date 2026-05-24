export const VAT_RATES_MA = [0, 7, 10, 14, 20] as const;

export const QUOTE_STATUSES = ["draft", "sent", "accepted", "rejected", "expired", "converted"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const INVOICE_STATUSES = [
  "draft",
  "issued",
  "sent",
  "viewed",
  "partially_paid",
  "paid",
  "overdue",
  "reminded",
  "cancelled",
] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const PAYMENT_METHODS = [
  "cash",
  "bank_transfer",
  "cheque",
  "lcn",
  "online",
  "card",
  "other",
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const CHEQUE_STATUSES = ["pending", "deposited", "cashed", "rejected", "cancelled"] as const;

export const PAYMENT_PROVIDERS = ["cmi", "payzone", "stripe", "paypal", "bank_link", "qr_code"] as const;

export type BillingDashboardStats = {
  revenueMonth: number;
  invoicesIssued: number;
  invoicesPaid: number;
  invoicesUnpaid: number;
  quotesPending: number;
  paymentsReceived: number;
  creditNotes: number;
  paymentDelays: number;
  vatCollected: number;
  clientBalance: number;
};

export type BillingQuote = {
  id: string;
  number: string;
  clientName?: string;
  issueDate: string;
  validUntil?: string;
  status: QuoteStatus;
  total: number;
  currency: string;
};

export type BillingInvoice = {
  id: string;
  number: string;
  clientName?: string;
  issueDate: string;
  dueDate?: string;
  status: InvoiceStatus;
  documentType: "invoice" | "credit_note" | "proforma";
  subtotal: number;
  vatAmount: number;
  total: number;
  paidAmount: number;
  balanceDue?: number;
  currency: string;
  sendMode?: string;
  reminderMode?: string;
  lastSentAt?: string;
  nextReminderAt?: string;
  receiptSentAt?: string;
};

export type BillingPayment = {
  id: string;
  clientName?: string;
  invoiceNumber?: string;
  amount: number;
  paymentDate: string;
  method: PaymentMethod;
  reference?: string;
  status: string;
};

export type BillingArticle = {
  id: string;
  name: string;
  articleType: "product" | "service";
  unit: string;
  sellingPrice: number;
  vatRate: number;
  stockQuantity: number;
  isActive: boolean;
};

export type ClientCredit = {
  id: string;
  clientName: string;
  creditLimit: number;
  currentBalance: number;
  riskLevel: "low" | "medium" | "high";
  aging0_30: number;
  aging31_60: number;
  aging61_90: number;
  aging90Plus: number;
};
