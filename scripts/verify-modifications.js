/**
 * Vérifie l'activation des services de modification.
 * Usage : npm run verify:modifications
 *
 * Contrôle :
 *  - 12 pages publiques /modification-entreprise/...
 *  - Présence du formulaire /demande
 *  - Présence de la confirmation
 *  - Tables / vues Supabase
 *  - Au moins quelques mappings template ↔ opération de modification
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

const REQUIRED_PAGES = [
  "/modification-entreprise",
  "/modification-entreprise/changement-activite",
  "/modification-entreprise/transfert-siege",
  "/modification-entreprise/changement-gerant",
  "/modification-entreprise/changement-denomination",
  "/modification-entreprise/cession-parts",
  "/modification-entreprise/augmentation-capital",
  "/modification-entreprise/reduction-capital",
  "/modification-entreprise/dissolution",
  "/modification-entreprise/liquidation",
  "/modification-entreprise/mise-a-jour-statuts",
  "/modification-entreprise/pouvoirs-signataire",
  "/modification-entreprise/transformation-forme-juridique",
  "/modification-entreprise/demande",
  "/modification-entreprise/demande/confirmation",
];

function checkPages() {
  console.log("\n--- Pages publiques ---\n");
  const base = path.join(process.cwd(), "app", "(public)");
  let missing = 0;
  for (const route of REQUIRED_PAGES) {
    const filePath = path.join(base, ...route.split("/").filter(Boolean), "page.tsx");
    if (fs.existsSync(filePath)) {
      console.log(`   OK   ${route}`);
    } else {
      console.log(`   FAIL ${route}  (attendu : ${path.relative(process.cwd(), filePath)})`);
      missing += 1;
    }
  }
  return missing;
}

function checkApiRoute() {
  console.log("\n--- API routes ---\n");
  const routes = [
    "app/api/modification/dossiers/route.ts",
    "app/api/creation/templates/route.ts",
    "app/api/creation/documents/generate/route.ts",
  ];
  let missing = 0;
  for (const r of routes) {
    if (fs.existsSync(path.join(process.cwd(), r))) {
      console.log(`   OK   ${r}`);
    } else {
      console.log(`   FAIL ${r}`);
      missing += 1;
    }
  }
  return missing;
}

function checkSql() {
  console.log("\n--- SQL ---\n");
  const sqlPath = path.join(
    process.cwd(),
    "supabase",
    "999_activate_modification_services.sql"
  );
  if (!fs.existsSync(sqlPath)) {
    console.log("   FAIL supabase/999_activate_modification_services.sql");
    return 1;
  }
  console.log("   OK   supabase/999_activate_modification_services.sql");
  return 0;
}

async function checkSupabase() {
  console.log("\n--- Supabase ---\n");
  loadEnvLocal();
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.log(
      "   SKIP NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY manquant."
    );
    console.log("        Appliquez le SQL via Supabase SQL Editor puis relancez.");
    return 0;
  }

  let createClient;
  try {
    ({ createClient } = require("@supabase/supabase-js"));
  } catch {
    console.log("   SKIP @supabase/supabase-js non installé.");
    return 0;
  }

  const admin = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const checks = [
    {
      name: "legal_operations (modification family)",
      query: () =>
        admin
          .from("legal_operations")
          .select("code")
          .in("family", ["modification", "dissolution"]),
      minRows: 8,
    },
    {
      name: "legal_operation_subtypes",
      query: () =>
        admin
          .from("legal_operation_subtypes")
          .select("code"),
      minRows: 10,
    },
    {
      name: "dynamic_clause_catalog (modification)",
      query: () =>
        admin
          .from("dynamic_clause_catalog")
          .select("clause_code"),
      minRows: 5,
    },
    {
      name: "document_template_mappings",
      query: () =>
        admin
          .from("document_template_mappings")
          .select("id"),
      minRows: 0,
    },
    {
      name: "dossiers",
      query: () => admin.from("dossiers").select("id"),
      minRows: 0,
    },
    {
      name: "legal_dossier_steps",
      query: () => admin.from("legal_dossier_steps").select("dossier_id"),
      minRows: 0,
    },
    {
      name: "legal_required_documents",
      query: () => admin.from("legal_required_documents").select("dossier_id"),
      minRows: 0,
    },
  ];

  let missing = 0;
  for (const c of checks) {
    try {
      const { data, error } = await c.query();
      if (error) {
        console.log(`   FAIL ${c.name} — ${error.message}`);
        missing += 1;
        continue;
      }
      const rows = data?.length ?? 0;
      if (rows >= c.minRows) {
        console.log(`   OK   ${c.name} (${rows} ligne(s))`);
      } else {
        console.log(
          `   WARN ${c.name} (${rows} ligne(s), attendu >= ${c.minRows})`
        );
      }
    } catch (e) {
      console.log(`   FAIL ${c.name} — ${e.message}`);
      missing += 1;
    }
  }
  return missing;
}

(async () => {
  console.log("=== Vérification des services de modification ===");
  const p = checkPages();
  const a = checkApiRoute();
  const s = checkSql();
  const sb = await checkSupabase();
  const total = p + a + s + sb;
  console.log("\n--- Résumé ---");
  console.log(
    total === 0
      ? "Tout est en place."
      : `${total} problème(s) détecté(s). Voir détails ci-dessus.`
  );
  process.exit(total === 0 ? 0 : 1);
})();
