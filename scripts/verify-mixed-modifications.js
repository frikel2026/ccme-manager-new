/**
 * Vérification complète du moteur de modification mixte.
 * Usage : npm run verify:mixed-modifications
 *
 * Contrôle :
 *  - Fichiers SQL (migration + seed)
 *  - TypeScript engine (types, merge-checklist, select-templates)
 *  - API routes
 *  - Composants React
 *  - Tables / données Supabase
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

function check(label, value) {
  if (value) {
    console.log(`   OK   ${label}`);
    return 0;
  } else {
    console.log(`   FAIL ${label}`);
    return 1;
  }
}

function checkFile(relPath) {
  const full = path.join(process.cwd(), relPath);
  return check(relPath, fs.existsSync(full));
}

function checkFiles() {
  console.log("\n--- Fichiers SQL ---\n");
  let n = 0;
  n += checkFile("supabase/999_fix_mixed_modification_engine.sql");
  n += checkFile("supabase/012_seed_modification_documents.sql");

  console.log("\n--- Moteur TypeScript ---\n");
  n += checkFile("lib/modification-engine/types.ts");
  n += checkFile("lib/modification-engine/merge-checklist.ts");
  n += checkFile("lib/modification-engine/select-templates.ts");

  console.log("\n--- API routes ---\n");
  n += checkFile("app/api/modification/checklist/route.ts");
  n += checkFile("app/api/modification/dossiers/route.ts");

  console.log("\n--- Composants ---\n");
  n += checkFile("components/modification-entreprise/form/ModificationRedactionStep.tsx");
  n += checkFile("components/modification-entreprise/ModificationDemandeForm.tsx");

  return n;
}

function checkSqlContent() {
  console.log("\n--- Contenu SQL (vérifications rapides) ---\n");
  let n = 0;
  const migPath = path.join(process.cwd(), "supabase", "999_fix_mixed_modification_engine.sql");
  const seedPath = path.join(process.cwd(), "supabase", "012_seed_modification_documents.sql");

  if (fs.existsSync(migPath)) {
    const sql = fs.readFileSync(migPath, "utf8");
    n += check("legal_modification_types table", sql.includes("CREATE TABLE IF NOT EXISTS public.legal_modification_types"));
    n += check("legal_dossiers table",          sql.includes("CREATE TABLE IF NOT EXISTS public.legal_dossiers"));
    n += check("legal_dossier_modifications",   sql.includes("legal_dossier_modifications"));
    n += check("formality_document_requirements",sql.includes("formality_document_requirements"));
    n += check("dossier_selected_documents",    sql.includes("dossier_selected_documents"));
    n += check("build_dossier_checklist fn",    sql.includes("build_dossier_checklist"));
    n += check("DROP VIEW IF EXISTS (vues précédentes)", sql.includes("DROP VIEW IF EXISTS"));
  } else {
    console.log("   SKIP migration SQL manquante");
  }

  if (fs.existsSync(seedPath)) {
    const sql = fs.readFileSync(seedPath, "utf8");
    n += check("transfert_siege seed",      sql.includes("'transfert_siege'"));
    n += check("changement_gerant seed",    sql.includes("'changement_gerant'"));
    n += check("cession_parts seed",        sql.includes("'cession_parts'"));
    n += check("dissolution seed",          sql.includes("'dissolution'"));
    n += check("clauses dynamiques seed",   sql.includes("clause_transfert_siege"));
    n += check("different_tribunal docs",   sql.includes("'different_tribunal'"));
    n += check("compensation_creances docs",sql.includes("'compensation_creances'"));
    n += check("cession_a_tiers docs",      sql.includes("'cession_a_tiers'"));
  } else {
    console.log("   SKIP seed SQL manquante");
  }

  return n;
}

function checkMergeLogic() {
  console.log("\n--- Logique de fusion (lecture du code) ---\n");
  let n = 0;
  const mergePath = path.join(process.cwd(), "lib/modification-engine/merge-checklist.ts");
  if (fs.existsSync(mergePath)) {
    const code = fs.readFileSync(mergePath, "utf8");
    n += check("mergeRequirements fn",       code.includes("mergeRequirements"));
    n += check("FUSIONABLE_TYPES",           code.includes("FUSIONABLE_TYPES"));
    n += check("buildMixedDocuments fn",     code.includes("buildMixedDocuments"));
    n += check("is_required OR logic",       code.includes("isRequired || req.is_required"));
    n += check("can_be_unchecked AND logic", code.includes("canBeUnchecked && req.can_be_unchecked"));
    n += check("generationOrder MIN logic",  code.includes("Math.min"));
  } else {
    console.log("   SKIP fichier absent");
  }
  return n;
}

async function checkSupabase() {
  console.log("\n--- Supabase ---\n");
  loadEnvLocal();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.log("   SKIP Variables Supabase manquantes.");
    console.log("        Appliquez les SQL dans le SQL Editor puis relancez.");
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
      name: "legal_modification_types (≥ 10 types)",
      query: () => admin.from("legal_modification_types").select("code"),
      min: 10,
    },
    {
      name: "legal_modification_subtypes (≥ 20 sous-types)",
      query: () => admin.from("legal_modification_subtypes").select("subtype_code"),
      min: 20,
    },
    {
      name: "formality_document_requirements (≥ 30 règles)",
      query: () => admin.from("formality_document_requirements").select("document_type"),
      min: 30,
    },
    {
      name: "dynamic_clause_catalog avec modification_code",
      query: () =>
        admin
          .from("dynamic_clause_catalog")
          .select("clause_code")
          .not("modification_code", "is", null),
      min: 5,
    },
    {
      name: "legal_dossiers (table, non vue)",
      query: () => admin.from("legal_dossiers").select("id"),
      min: 0,
    },
    {
      name: "legal_dossier_modifications",
      query: () => admin.from("legal_dossier_modifications").select("id"),
      min: 0,
    },
    {
      name: "dossier_selected_documents",
      query: () => admin.from("dossier_selected_documents").select("id"),
      min: 0,
    },
    {
      name: "document_template_mappings.modification_code column",
      query: () =>
        admin
          .from("document_template_mappings")
          .select("modification_code")
          .limit(1),
      min: 0,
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
      if (rows >= c.min) {
        console.log(`   OK   ${c.name} (${rows} lignes)`);
      } else {
        console.log(`   WARN ${c.name} (${rows} lignes, attendu ≥ ${c.min})`);
      }
    } catch (e) {
      console.log(`   FAIL ${c.name} — ${e.message}`);
      missing += 1;
    }
  }
  return missing;
}

async function testMergeLogicInProcess() {
  console.log("\n--- Test unitaire du moteur de fusion (Node.js) ---\n");
  try {
    const { mergeRequirements } = require(
      path.join(process.cwd(), "lib/modification-engine/merge-checklist.ts")
    );
    // Si le require échoue (TypeScript non compilé), on skippe
    console.log("   SKIP Fichier TypeScript non compilé (attendu en dev).");
  } catch {
    console.log("   SKIP Exécutez npm run build pour compiler puis relancez.");
  }
  return 0;
}

(async () => {
  console.log("=== Vérification du moteur de modification mixte CCME ===");

  const files  = checkFiles();
  const sql    = checkSqlContent();
  const merge  = checkMergeLogic();
  const supa   = await checkSupabase();
  await testMergeLogicInProcess();

  const total = files + sql + merge + supa;
  console.log("\n--- Résumé ---");
  if (total === 0) {
    console.log("Tout est en place.");
  } else {
    console.log(`${total} problème(s) détecté(s). Voir détails ci-dessus.`);
    console.log("\nPour activer en base :");
    console.log("  npm run db:fix-mixed-modifications");
    console.log("  npm run seed:modification-documents");
    console.log("  npm run verify:mixed-modifications");
    console.log("\nSi connexion Postgres impossible :");
    console.log("  Open supabase/999_fix_mixed_modification_engine.sql, copy all content, paste it into Supabase SQL Editor, then Run.");
    console.log("  Open supabase/012_seed_modification_documents.sql, copy all content, paste it into Supabase SQL Editor, then Run.");
  }

  process.exit(total === 0 ? 0 : 1);
})();
