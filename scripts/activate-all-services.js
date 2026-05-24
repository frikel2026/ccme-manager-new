/**
 * Applique supabase/999_activate_all_ccme_services.sql via Postgres.
 * Usage : npm run db:activate-all
 *
 * Si aucune URL Postgres n'est disponible (SUPABASE_DB_URL, DATABASE_URL,
 * POSTGRES_URL ou SUPABASE_DB_PASSWORD + NEXT_PUBLIC_SUPABASE_URL), affiche
 * les instructions manuelles pour Supabase SQL Editor.
 */

const SQL_FILE = "999_activate_all_ccme_services.sql";

const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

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
  const publicUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const ref = projectRefFromSupabaseUrl(publicUrl);

  if (!password || !ref) return null;

  const host = process.env.SUPABASE_DB_HOST || `db.${ref}.supabase.co`;
  const port = process.env.SUPABASE_DB_PORT || "5432";
  const user = process.env.SUPABASE_DB_USER || "postgres";
  const database = process.env.SUPABASE_DB_NAME || "postgres";

  return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${port}/${database}`;
}

function printManualInstructions() {
  const sqlPath = path.join(process.cwd(), "supabase", SQL_FILE);
  console.error(
    "\n❌ Connexion Postgres non configurée.\n\n" +
      `Open supabase/${SQL_FILE}, copy all content, paste it into Supabase SQL Editor, then Run.\n\n` +
      `Fichier local : ${sqlPath}\n\n` +
      "Variables possibles dans .env.local :\n" +
      "  SUPABASE_DB_URL=postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres\n" +
      "  SUPABASE_DB_PASSWORD=[PASSWORD]  (+ NEXT_PUBLIC_SUPABASE_URL pour déduire l'hôte)\n\n" +
      "Ensuite :\n" +
      "  npm run upload-templates\n" +
      "  npm run verify:all-services\n" +
      "  npm run dev\n"
  );
}

async function verifySchema(client) {
  const tables = [
    "staff_profiles",
    "document_templates",
    "document_template_mappings",
    "legal_forms",
    "legal_operations",
    "legal_operation_subtypes",
    "dynamic_clause_catalog",
    "template_clause_rules",
    "clients",
    "dossiers",
    "dossier_assignments",
    "dossier_legal_acts",
    "obligations_catalog",
    "obligations",
    "documents_repository",
    "generated_documents",
    "invoices",
    "invoice_lines",
    "timesheets",
  ];

  console.log("\n📋 Vérification des tables :\n");
  let missing = 0;
  for (const table of tables) {
    try {
      const { rows } = await client.query(
        `SELECT COUNT(*)::int AS n FROM public.${table}`
      );
      console.log(`   ✅ public.${table} — ${rows[0].n} ligne(s)`);
    } catch (e) {
      missing += 1;
      console.log(`   ❌ public.${table} — ${e.message}`);
    }
  }

  const { rows: adminRows } = await client.query(
    `SELECT email, role, is_active, organization_id::text AS organization_id
     FROM public.staff_profiles
     WHERE lower(email) = lower('frikele@gmail.com')`
  );
  if (adminRows[0]) {
    console.log(
      `\n   👤 frikele@gmail.com → role=${adminRows[0].role}, actif=${adminRows[0].is_active}, org=${adminRows[0].organization_id}`
    );
  } else {
    console.log(
      "\n   ⚠️  frikele@gmail.com absent — créez l'utilisateur dans Auth puis relancez."
    );
  }
  return { missing };
}

async function activate() {
  console.log("\n╔════════════════════════════════════════════════════════════╗");
  console.log("║   CCME Manager — Activation de tous les services           ║");
  console.log("╚════════════════════════════════════════════════════════════╝\n");

  loadEnvLocal();

  const dbUrl = resolveDbUrl();
  if (!dbUrl) {
    printManualInstructions();
    process.exit(1);
  }

  const sqlPath = path.join(process.cwd(), "supabase", SQL_FILE);
  const sql = fs.readFileSync(sqlPath, "utf8");

  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  });

  try {
    console.log("⏳ Connexion Postgres...");
    await client.connect();
    console.log(`⏳ Exécution ${SQL_FILE}...`);
    await client.query(sql);
    console.log("✅ Activation terminée.");
    const { missing } = await verifySchema(client);
    if (missing > 0) {
      console.log(
        `\n⚠️  ${missing} table(s) manquante(s) après exécution — examinez la sortie ci-dessus.`
      );
    } else {
      console.log("\n   Prochaine étape : npm run upload-templates\n");
    }
  } catch (error) {
    console.error(`\n❌ Échec : ${error.message}\n`);
    printManualInstructions();
    process.exit(1);
  } finally {
    await client.end().catch(() => {});
  }
}

activate();
