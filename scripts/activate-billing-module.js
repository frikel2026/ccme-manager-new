/**
 * Active le module Facturation : 022_billing_module.sql + 023_billing_seed.sql
 * Usage: npm run db:activate-billing
 */

const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

const SQL_FILES = [
  "022_billing_module.sql",
  "023_billing_seed.sql",
  "030_billing_professional.sql",
  "040_client_import_billing.sql",
  "046_invoice_email_delivery.sql",
];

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

function projectRefFromSupabaseUrl(url) {
  const match = url?.match(/https:\/\/([^.]+)\.supabase\.co/i);
  return match?.[1] ?? null;
}

function resolveDbUrl() {
  const candidates = [
    process.env.SUPABASE_DB_URL,
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
  ].filter(Boolean);

  for (const raw of candidates) {
    if (raw?.trim()) return raw.trim();
  }

  const password = process.env.SUPABASE_DB_PASSWORD?.trim();
  const publicUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const ref = projectRefFromSupabaseUrl(publicUrl);

  if (!password || !ref) return null;

  const host = process.env.SUPABASE_DB_HOST || `db.${ref}.supabase.co`;
  const port = process.env.SUPABASE_DB_PORT || "5432";
  const user = process.env.SUPABASE_DB_USER || "postgres";
  const database = process.env.SUPABASE_DB_NAME || "postgres";

  return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${port}/${database}`;
}

function printManualInstructions() {
  console.log(
    "\n❌ Connexion Postgres non configurée.\n\n" +
      "1. Supabase Dashboard → SQL Editor\n" +
      "2. Exécutez supabase/022_billing_module.sql\n" +
      "3. Exécutez supabase/023_billing_seed.sql\n\n" +
      "Ou ajoutez dans .env.local :\n" +
      "  SUPABASE_DB_URL=postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres\n" +
      "  SUPABASE_DB_PASSWORD=[PASSWORD]\n\n" +
      "Puis : npm run db:activate-billing\n"
  );
}

async function verifyBilling(client) {
  const tables = [
    "billing_quotes",
    "billing_payments",
    "billing_articles",
    "billing_cheques_lcn",
    "billing_expenses",
    "billing_client_credit_limits",
    "invoices",
  ];
  console.log("\n📋 Tables Facturation :\n");
  for (const table of tables) {
    try {
      const { rows } = await client.query(`SELECT COUNT(*)::int AS n FROM public.${table}`);
      console.log(`   ✅ public.${table} — ${rows[0].n} ligne(s)`);
    } catch (e) {
      console.log(`   ❌ public.${table} — ${e.message}`);
    }
  }
}

async function main() {
  loadEnvLocal();
  const dbUrl = resolveDbUrl();
  if (!dbUrl) {
    printManualInstructions();
    process.exit(1);
  }

  const client = new Client({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });
  try {
    await client.connect();
    console.log("\n⏳ Activation module Facturation…\n");
    for (const file of SQL_FILES) {
      const sqlPath = path.join(process.cwd(), "supabase", file);
      if (!fs.existsSync(sqlPath)) {
        console.warn(`   ⚠️  Fichier absent : ${file}`);
        continue;
      }
      console.log(`   → ${file}`);
      await client.query(fs.readFileSync(sqlPath, "utf8"));
    }
    console.log("\n✅ Migration Facturation terminée.");
    await verifyBilling(client);
    console.log("\n   Vérification : npm run verify:billing\n");
  } catch (e) {
    console.error("\n❌ Échec :", e.message);
    printManualInstructions();
    process.exit(1);
  } finally {
    await client.end().catch(() => {});
  }
}

main();
