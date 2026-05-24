/**
 * Vérification du module Comptabilité en ligne.
 * Usage : npm run verify:accounting
 */

const fs   = require("fs");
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

function ok(label)   { console.log(`   OK   ${label}`); return 0; }
function fail(label) { console.log(`   FAIL ${label}`); return 1; }
function skip(label) { console.log(`   SKIP ${label}`); return 0; }

function checkFile(rel) {
  const full = path.join(process.cwd(), rel);
  return fs.existsSync(full) ? ok(rel) : fail(rel);
}

function checkFiles() {
  console.log("\n--- SQL ---\n");
  let n = 0;
  n += checkFile("supabase/999_activate_online_accounting.sql");

  console.log("\n--- API publique ---\n");
  n += checkFile("app/api/comptabilite/requests/route.ts");

  console.log("\n--- API admin ---\n");
  n += checkFile("app/api/admin/comptabilite/requests/route.ts");
  n += checkFile("app/api/admin/comptabilite/convert/route.ts");
  n += checkFile("app/api/admin/comptabilite/dossiers/route.ts");
  n += checkFile("app/api/admin/comptabilite/dossiers/[id]/route.ts");
  n += checkFile("app/api/admin/comptabilite/dossiers/[id]/documents/route.ts");
  n += checkFile("app/api/admin/comptabilite/dossiers/[id]/tasks/route.ts");
  n += checkFile("app/api/admin/comptabilite/dossiers/[id]/monthly-status/route.ts");

  console.log("\n--- Pages publiques ---\n");
  n += checkFile("app/(public)/comptabilite-en-ligne/page.tsx");
  n += checkFile("app/(public)/comptabilite-en-ligne/demande/page.tsx");
  n += checkFile("app/(public)/comptabilite-en-ligne/demande/confirmation/page.tsx");
  n += checkFile("app/(public)/comptabilite-en-ligne/suivi/page.tsx");
  n += checkFile("app/(public)/comptabilite-en-ligne/documents/page.tsx");
  n += checkFile("app/(public)/comptabilite-en-ligne/reporting/page.tsx");

  console.log("\n--- Composants ---\n");
  n += checkFile("components/comptabilite/AccountingRequestForm.tsx");

  console.log("\n--- Pages admin ---\n");
  n += checkFile("app/admin/comptabilite/page.tsx");
  n += checkFile("app/admin/comptabilite/demandes/page.tsx");
  n += checkFile("app/admin/comptabilite/dossiers/page.tsx");
  n += checkFile("app/admin/comptabilite/dossiers/[id]/page.tsx");
  n += checkFile("app/admin/comptabilite/documents/page.tsx");
  n += checkFile("app/admin/comptabilite/reporting/page.tsx");

  return n;
}

function checkSqlContent() {
  console.log("\n--- Contenu SQL ---\n");
  let n = 0;
  const f = path.join(process.cwd(), "supabase/999_activate_online_accounting.sql");
  if (!fs.existsSync(f)) { skip("SQL manquant"); return 0; }

  const sql = fs.readFileSync(f, "utf8");
  const checks = [
    ["accounting_requests table",          "CREATE TABLE IF NOT EXISTS public.accounting_requests"],
    ["accounting_dossiers table",          "CREATE TABLE IF NOT EXISTS public.accounting_dossiers"],
    ["accounting_document_requests table", "CREATE TABLE IF NOT EXISTS public.accounting_document_requests"],
    ["accounting_tasks table",             "CREATE TABLE IF NOT EXISTS public.accounting_tasks"],
    ["accounting_reports table",           "CREATE TABLE IF NOT EXISTS public.accounting_reports"],
    ["accounting_monthly_status table",    "CREATE TABLE IF NOT EXISTS public.accounting_monthly_status"],
    ["convert_accounting_request fn",      "convert_accounting_request"],
    ["RLS enabled",                        "ENABLE ROW LEVEL SECURITY"],
    ["Public INSERT policy",               "accounting_requests_public_insert"],
  ];

  for (const [label, pattern] of checks) {
    n += sql.includes(pattern) ? ok(label) : fail(label);
  }
  return n;
}

function checkNavigation() {
  console.log("\n--- Navigation admin ---\n");
  const f = path.join(process.cwd(), "lib/navigation/admin-nav.ts");
  if (!fs.existsSync(f)) { return fail("lib/navigation/admin-nav.ts manquant"); }
  const code = fs.readFileSync(f, "utf8");
  return code.includes("/admin/comptabilite")
    ? ok("Comptabilité dans adminNavItems")
    : fail("Comptabilité absente de adminNavItems");
}

function checkNoServiceKeyExposed() {
  console.log("\n--- Sécurité (service role key) ---\n");
  let n = 0;
  const clientFiles = [
    "components/comptabilite/AccountingRequestForm.tsx",
    "app/(public)/comptabilite-en-ligne/demande/page.tsx",
  ];
  for (const rel of clientFiles) {
    const full = path.join(process.cwd(), rel);
    if (!fs.existsSync(full)) continue;
    const code = fs.readFileSync(full, "utf8");
    if (code.includes("SUPABASE_SERVICE_ROLE_KEY") || code.includes("SERVICE_ROLE")) {
      console.log(`   FAIL SERVICE_ROLE_KEY exposé dans ${rel}`);
      n += 1;
    } else {
      ok(`Pas de service_role dans ${rel}`);
    }
  }
  return n;
}

async function checkSupabase() {
  console.log("\n--- Supabase ---\n");
  loadEnvLocal();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    skip("Variables Supabase manquantes — tables non vérifiées.");
    console.log("        Open supabase/999_activate_online_accounting.sql, copy all content, paste it into Supabase SQL Editor, then Run.");
    return 0;
  }

  let createClient;
  try { ({ createClient } = require("@supabase/supabase-js")); }
  catch { skip("@supabase/supabase-js non disponible."); return 0; }

  const admin = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const tables = [
    "accounting_requests",
    "accounting_dossiers",
    "accounting_document_requests",
    "accounting_tasks",
    "accounting_reports",
    "accounting_monthly_status",
  ];

  let missing = 0;
  for (const t of tables) {
    try {
      const { error } = await admin.from(t).select("id").limit(1);
      if (error) {
        console.log(`   FAIL ${t} — ${error.message}`);
        missing += 1;
      } else {
        ok(t);
      }
    } catch (e) {
      console.log(`   FAIL ${t} — ${e.message}`);
      missing += 1;
    }
  }

  if (missing > 0) {
    console.log("\n   Open supabase/999_activate_online_accounting.sql, copy all content, paste it into Supabase SQL Editor, then Run.");
  }

  return missing;
}

(async () => {
  console.log("=== Vérification du module Comptabilité en ligne — CCME ===");

  const files = checkFiles();
  const sql   = checkSqlContent();
  const nav   = checkNavigation();
  const sec   = checkNoServiceKeyExposed();
  const supa  = await checkSupabase();

  const total = files + sql + nav + sec + supa;

  console.log("\n--- Résumé ---");
  if (total === 0) {
    console.log("Tout est en place. Appliquez le SQL si ce n'est pas encore fait.");
  } else {
    console.log(`${total} problème(s). Voir détails ci-dessus.`);
    console.log("\nPour activer en base :");
    console.log("  npm run db:activate-accounting");
    console.log("  -- ou --");
    console.log("  Open supabase/999_activate_online_accounting.sql, copy all content, paste it into Supabase SQL Editor, then Run.");
  }

  process.exit(total === 0 ? 0 : 1);
})();
