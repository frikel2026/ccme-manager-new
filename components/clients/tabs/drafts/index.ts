/**
 * Composants "draft" : équivalents des onglets riches (Accès portails, Honoraires,
 * Frais extra, Notes/CRM) utilisés UNIQUEMENT dans le formulaire de création client.
 *
 * Aucun appel API n'est effectué : les données restent en mémoire dans l'état du
 * parent (ClientFormClient) puis sont persistées séquentiellement après création
 * du client (POST /api/admin/billing/clients).
 */

export type CredentialDraft = {
  plateforme: string;
  type_acces: "utilisateur" | "admin" | null;
  login: string;
  password: string;
  url: string;
  notes: string;
};

import type { ClientSendPrefs } from "@/lib/billing/client-send-prefs";
import { EMPTY_CLIENT_SEND_PREFS } from "@/lib/billing/client-send-prefs";

export type BillingDraft = {
  monthly_fee_ht: number;
  billing_frequency: "monthly" | "quarterly" | "annual";
  vat_rate: number;
  apply_vat: boolean;
  invoice_generation_day: number;
  payment_terms_days: number;
  billing_start_date: string;
  billing_end_date: string;
  billing_status: "active" | "paused" | "stopped";
  annual_balance_sheet_fee_ht: number;
  annual_pv_fee_ht: number;
  annual_tax_package_fee_ht: number;
  annual_legal_followup_fee_ht: number;
  annual_other_fee_ht: number;
  annual_other_fee_description: string;
  default_payment_method: "bank_transfer" | "cheque" | "cash" | "card";
  billing_email: string;
  notes: string;
} & ClientSendPrefs;

export type ExtraFeeDraft = {
  title: string;
  description: string;
  amount_ht: number;
  vat_rate: number;
  fee_date: string;
  recurring: boolean;
};

export type CrmDraft = {
  notes: string;
  next_reminder_date: string;
  responsible: string;
  relation_status: "prospect" | "actif" | "fidele" | "a_relancer" | "perdu";
  initial_activity: string;
};

export const EMPTY_BILLING_DRAFT: BillingDraft = {
  monthly_fee_ht: 0,
  billing_frequency: "monthly",
  vat_rate: 20,
  apply_vat: true,
  invoice_generation_day: 1,
  payment_terms_days: 30,
  billing_start_date: "",
  billing_end_date: "",
  billing_status: "active",
  annual_balance_sheet_fee_ht: 0,
  annual_pv_fee_ht: 0,
  annual_tax_package_fee_ht: 0,
  annual_legal_followup_fee_ht: 0,
  annual_other_fee_ht: 0,
  annual_other_fee_description: "",
  default_payment_method: "bank_transfer",
  notes: "",
  ...EMPTY_CLIENT_SEND_PREFS,
};

export const EMPTY_CRM_DRAFT: CrmDraft = {
  notes: "",
  next_reminder_date: "",
  responsible: "",
  relation_status: "prospect",
  initial_activity: "",
};
