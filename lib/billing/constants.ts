import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  CreditCard,
  FileText,
  LayoutDashboard,
  Package,
  Receipt,
  ShoppingCart,
  Users,
  Wallet,
} from "lucide-react";
import type { InvoiceStatus, PaymentMethod, QuoteStatus } from "./types";

export const BILLING_BASE = "/admin/facturation";

export const BILLING_NAV: {
  href: string;
  label: string;
  icon: LucideIcon;
  shortLabel?: string;
}[] = [
  { href: BILLING_BASE, label: "Dashboard", icon: LayoutDashboard, shortLabel: "Home" },
  { href: `${BILLING_BASE}/devis`, label: "Devis", icon: FileText },
  { href: `${BILLING_BASE}/factures`, label: "Factures", icon: Receipt },
  { href: `${BILLING_BASE}/paiements`, label: "Paiements", icon: CreditCard },
  { href: `${BILLING_BASE}/cheques-lcn`, label: "Chèques & LCN", icon: Wallet },
  { href: `${BILLING_BASE}/credits-clients`, label: "Crédits clients", icon: Users },
  { href: `${BILLING_BASE}/articles`, label: "Articles", icon: ShoppingCart, shortLabel: "Catalogue" },
  { href: `${BILLING_BASE}/stock`, label: "Stock", icon: Package },
  { href: `${BILLING_BASE}/achats-depenses`, label: "Achats", icon: ShoppingCart, shortLabel: "Dépenses" },
  { href: `${BILLING_BASE}/reporting`, label: "Reporting", icon: BarChart3 },
  { href: `${BILLING_BASE}/recus`, label: "Reçus", icon: FileText, shortLabel: "Reçus" },
  { href: `${BILLING_BASE}/parametres`, label: "Paramètres", icon: Receipt, shortLabel: "Config" },
];

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  draft: "Brouillon",
  sent: "Envoyé",
  accepted: "Accepté",
  rejected: "Refusé",
  expired: "Expiré",
  converted: "Converti",
};

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  draft: "Brouillon",
  issued: "Émise",
  sent: "Envoyée",
  viewed: "Vue",
  partially_paid: "Partiellement payée",
  paid: "Payée",
  overdue: "En retard",
  reminded: "Relancée",
  cancelled: "Annulée",
};

export const INVOICE_STATUS_COLORS: Record<InvoiceStatus, string> = {
  draft: "bg-slate-100 text-slate-700",
  issued: "bg-indigo-100 text-indigo-800",
  sent: "bg-sky-100 text-sky-800",
  viewed: "bg-violet-100 text-violet-800",
  partially_paid: "bg-amber-100 text-amber-800",
  paid: "bg-emerald-100 text-emerald-800",
  overdue: "bg-red-100 text-red-800",
  reminded: "bg-orange-100 text-orange-800",
  cancelled: "bg-gray-100 text-gray-500",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Espèces",
  bank_transfer: "Virement",
  cheque: "Chèque",
  lcn: "LCN",
  online: "Paiement en ligne",
  card: "Carte",
  other: "Autre",
};
