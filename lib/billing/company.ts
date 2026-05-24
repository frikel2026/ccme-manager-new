import { createAdminClient } from "@/lib/supabase/admin";
import { getBillingConnectionStatus, shouldUseMockBilling } from "./connection";

export type CompanySettings = {
  id: string;
  company_name: string;
  logo_url: string | null;
  stamp_url: string | null;
  signature_url: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  ice: string | null;
  if_number: string | null;
  rc: string | null;
  cnss: string | null;
  tp: string | null;
  bank_details: Record<string, string> | null;
  show_stamp_default: boolean;
  show_signature_default: boolean;
  footer_text: string | null;
};

const DEFAULT_SETTINGS: CompanySettings = {
  id: "default",
  company_name: "Consulting Maghreb Expertise",
  logo_url: null,
  stamp_url: null,
  signature_url: null,
  address: "Casablanca, Maroc",
  phone: "0660040804 / 0644080749",
  email: "info@ccme.ma",
  website: "www.ccme.ma",
  ice: null,
  if_number: null,
  rc: null,
  cnss: null,
  tp: null,
  bank_details: null,
  show_stamp_default: true,
  show_signature_default: true,
  footer_text: "Consulting Maghreb Expertise - Société de conseil en gestion et expertise comptable",
};

export async function loadCompanySettings(): Promise<CompanySettings> {
  const connection = await getBillingConnectionStatus();
  if (shouldUseMockBilling(connection) || (connection.mode === "supabase" && !connection.tablesReady)) {
    return DEFAULT_SETTINGS;
  }

  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("company_settings")
      .select("*")
      .limit(1)
      .single();

    if (!data) return DEFAULT_SETTINGS;
    return data as CompanySettings;
  } catch {
    return DEFAULT_SETTINGS;
  }
}
