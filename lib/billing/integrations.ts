/**
 * Hooks d'intégration Facturation — placeholders pour modules CCME Manager.
 * TODO: brancher les APIs réelles (GED, comptabilité, notifications, IA).
 */

export const BILLING_INTEGRATIONS = {
  clients: { href: "/admin/clients", label: "Module Clients" },
  ged: { href: "/admin/documents", label: "GED documents" },
  accounting: { href: "/admin/comptabilite", label: "Comptabilité en ligne" },
  tvaObligations: { href: "/admin/obligations/liste?category=fiscale&subcategory=tva", label: "Obligations TVA" },
  email: { action: "billing:send-email", label: "Email (à venir)" },
  whatsapp: { action: "billing:send-whatsapp", label: "WhatsApp (à venir)" },
  aiAssistant: { href: "/admin/hr/ai-assistant", label: "Assistant IA" },
  timesheet: { href: "/admin/hr/timesheets", label: "Timesheet" },
  staff: { href: "/admin/hr/employees", label: "Équipe cabinet" },
} as const;
