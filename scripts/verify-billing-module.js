/**
 * Vérifie la connexion Supabase et la présence des tables billing_*.
 * Usage: npm run verify:billing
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

const BILLING_TABLES = [
  "billing_quotes",
  "billing_payments",
  "billing_articles",
  "billing_cheques_lcn",
  "billing_expenses",
  "billing_client_credit_limits",
  "billing_stock_movements",
  "invoices",
];

async function main() {
  loadEnvLocal();
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY manquants");
    process.exit(1);
  }

  const { createClient } = require("@supabase/supabase-js");
  const admin = createClient(url, key, { auth: { persistSession: false } });

  console.log("\nBilling module — vérification Supabase\n");
  let missing = 0;
  for (const table of BILLING_TABLES) {
    const { error, count } = await admin.from(table).select("id", { count: "exact" }).limit(1);
    if (error) {
      missing += 1;
      console.log(`  ❌ ${table} — ${error.message}`);
    } else {
      console.log(`  ✅ ${table} (${count ?? 0} ligne(s))`);
    }
  }

  if (missing > 0) {
    console.log("\n→ npm run db:activate-billing\n");
    process.exit(1);
  }
  console.log("\n✅ Module Facturation prêt.\n");
}

main();
