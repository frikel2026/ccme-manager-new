/**
 * Seed billing via Supabase REST (sans SUPABASE_DB_URL).
 * Usage: node scripts/seed-billing-via-api.js
 */

const fs = require("fs");
const path = require("path");

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "").trim();
    }
  }
}

async function main() {
  loadEnvLocal();
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const org = process.env.CCME_ORGANIZATION_ID || "00000000-0000-4000-8000-000000000001";

  if (!url || !key) {
    console.error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY requis");
    process.exit(1);
  }

  const { createClient } = require("@supabase/supabase-js");
  const admin = createClient(url, key, { auth: { persistSession: false } });

  const { data: clients } = await admin.from("clients").select("id").limit(1);
  const cid = clients?.[0]?.id;
  if (!cid) {
    console.error("Aucun client — créez un client avant le seed billing.");
    process.exit(1);
  }

  const probe = await admin.from("billing_quotes").select("id").limit(1);
  if (probe.error) {
    console.error("\n❌ Tables billing absentes:", probe.error.message);
    console.error("   Exécutez d'abord supabase/022_billing_module.sql dans Supabase SQL Editor.");
    console.error("   Puis : npm run db:activate-billing (si SUPABASE_DB_PASSWORD est défini)\n");
    process.exit(1);
  }
  const { count: qCount } = await admin.from("billing_quotes").select("id", { count: "exact" }).limit(1);
  if (qCount && qCount > 0) {
    console.log("Données billing déjà présentes — seed ignoré.");
    return;
  }

  const art = await admin.from("billing_articles").insert([
    { organization_id: org, name: "Honoraires comptables mensuels", article_type: "service", unit: "mois", selling_price: 3500, vat_rate: 20 },
    { organization_id: org, name: "Déclaration TVA", article_type: "service", unit: "déclaration", selling_price: 800, vat_rate: 20 },
    { organization_id: org, name: "Cartouches toner", article_type: "product", unit: "u", selling_price: 450, vat_rate: 20, stock_quantity: 24 },
  ]);
  if (art.error) {
    console.error("billing_articles:", art.error.message);
    process.exit(1);
  }

  const { data: quote, error: quoteErr } = await admin
    .from("billing_quotes")
    .insert({
      organization_id: org,
      client_id: cid,
      number: "DEV-2026-0001",
      status: "sent",
      subtotal: 15000,
      vat_amount: 3000,
      total: 18000,
    })
    .select("id")
    .single();
  if (quoteErr) {
    console.error("billing_quotes:", quoteErr.message);
    process.exit(1);
  }

  const invoices = await admin.from("invoices").insert([
    {
      organization_id: org,
      client_id: cid,
      number: "FAC-2026-0001",
      issue_date: new Date(Date.now() - 15 * 86400000).toISOString().slice(0, 10),
      due_date: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
      status: "paid",
      document_type: "invoice",
      subtotal: 3750,
      vat_amount: 750,
      total: 4500,
      paid_amount: 4500,
    },
    {
      organization_id: org,
      client_id: cid,
      number: "FAC-2026-0002",
      status: "sent",
      document_type: "invoice",
      subtotal: 2333,
      vat_amount: 467,
      total: 2800,
      paid_amount: 0,
    },
    {
      organization_id: org,
      client_id: cid,
      number: "FAC-2026-0003",
      issue_date: new Date(Date.now() - 40 * 86400000).toISOString().slice(0, 10),
      due_date: new Date(Date.now() - 10 * 86400000).toISOString().slice(0, 10),
      status: "overdue",
      document_type: "invoice",
      subtotal: 1000,
      vat_amount: 200,
      total: 1200,
      paid_amount: 0,
    },
  ]).select("id, number");
  if (invoices.error) {
    console.error("invoices:", invoices.error.message);
    process.exit(1);
  }

  const fac1 = invoices.data?.find((i) => i.number === "FAC-2026-0001");
  if (fac1) {
    await admin.from("billing_payments").insert({
      organization_id: org,
      client_id: cid,
      invoice_id: fac1.id,
      amount: 4500,
      method: "bank_transfer",
      reference: "VIR-SEED-001",
      status: "completed",
    });
  }

  await admin.from("billing_cheques_lcn").insert({
    organization_id: org,
    client_id: cid,
    instrument_type: "cheque",
    direction: "received",
    amount: 2800,
    due_date: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    bank: "Attijariwafa",
    status: "pending",
  });

  await admin.from("billing_client_credit_limits").upsert({
    organization_id: org,
    client_id: cid,
    credit_limit: 50000,
    current_balance: 4000,
    risk_level: "low",
    aging_0_30: 2800,
    aging_31_60: 1200,
  }, { onConflict: "client_id" });

  await admin.from("billing_expenses").insert({
    organization_id: org,
    supplier_name: "Office Plus",
    expense_type: "expense",
    amount_ht: 2000,
    vat_amount: 400,
    amount_ttc: 2400,
    vat_deductible: true,
    payment_status: "paid",
  });

  const { data: product } = await admin.from("billing_articles").select("id").eq("article_type", "product").limit(1).single();
  if (product) {
    await admin.from("billing_stock_movements").insert({
      organization_id: org,
      article_id: product.id,
      movement_type: "entry",
      quantity: 24,
      warehouse: "principal",
    });
  }

  console.log("✅ Seed billing via API terminé.");
  if (quote?.id) console.log("   Devis:", quote.id);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
