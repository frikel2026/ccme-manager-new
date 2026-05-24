/**
 * Vérifie la configuration Supabase + présence des tables critiques.
 * Usage : npm run check:supabase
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

function mask(value) {
  if (!value) return "(absent)";
  if (value.length <= 10) return "***";
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

async function main() {
  loadEnvLocal();

  const required = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };
  const optional = {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    CCME_ORGANIZATION_ID: process.env.CCME_ORGANIZATION_ID,
    FIRST_ADMIN_PASSWORD: process.env.FIRST_ADMIN_PASSWORD,
    SUPABASE_DB_URL: process.env.SUPABASE_DB_URL,
  };

  console.log("\n🔐 Variables d'environnement :\n");
  let missing = 0;
  for (const [k, v] of Object.entries(required)) {
    if (!v) {
      missing += 1;
      console.log(`   ❌ ${k} — manquant`);
    } else {
      console.log(`   ✅ ${k} = ${mask(v)}`);
    }
  }
  console.log("\n   Optionnelles :");
  for (const [k, v] of Object.entries(optional)) {
    console.log(`   ${v ? "✅" : "⚪"} ${k}${v ? ` = ${mask(v)}` : ""}`);
  }

  if (missing > 0) {
    console.log(`\n❌ ${missing} variable(s) requise(s) manquante(s).`);
    process.exit(1);
  }

  console.log("\n🔗 Test connexion Supabase (REST) :");
  try {
    const { createClient } = require("@supabase/supabase-js");
    const admin = createClient(
      required.SUPABASE_URL,
      required.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false } }
    );

    const tables = [
      "staff_profiles",
      "document_templates",
      "document_template_mappings",
      "legal_forms",
      "legal_operations",
      "clients",
      "dossiers",
      "obligations",
      "documents_repository",
      "invoices",
      "timesheets",
    ];

    let missingTables = 0;
    for (const table of tables) {
      const { error, count } = await admin
        .from(table)
        .select("*", { count: "exact", head: true });
      if (error) {
        missingTables += 1;
        console.log(`   ❌ ${table} — ${error.message}`);
      } else {
        console.log(`   ✅ ${table} (${count ?? 0} ligne(s))`);
      }
    }

    if (missingTables > 0) {
      console.log(
        `\n⚠️  ${missingTables} table(s) manquante(s). Exécutez : npm run db:activate-all`
      );
      process.exit(1);
    }

    console.log("\n✅ Schéma Supabase complet.\n");
  } catch (e) {
    console.log(`   ❌ ${e.message}`);
    process.exit(1);
  }
}

main();
