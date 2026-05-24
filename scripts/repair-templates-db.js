/**
 * Applique supabase/999_simple_templates_fix.sql via Postgres.
 * Usage: npm run db:simple-templates-fix  (alias: npm run db:repair-templates)
 *
 * Prérequis (.env.local) — une des options :
 *   SUPABASE_DB_URL=postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres
 *   SUPABASE_DB_PASSWORD=[PASSWORD]  (+ NEXT_PUBLIC_SUPABASE_URL)
 *   DATABASE_URL=...
 */

const SQL_FILE = "999_simple_templates_fix.sql";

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
    "\n❌ Connexion Postgres non configurée (SUPABASE_DB_URL / DATABASE_URL manquant).\n\n" +
      `Open supabase/${SQL_FILE}, copy all content, paste it into Supabase SQL Editor, then Run.\n\n` +
      `Fichier local : ${sqlPath}\n\n` +
      "Ensuite :\n" +
      "  npm run upload-templates\n" +
      "  npm run dev\n"
  );
}

async function verifySchema(client) {
  const tables = ["staff_profiles", "document_templates"];

  console.log("\n📋 Vérification schéma :\n");

  for (const table of tables) {
    const { rows } = await client.query(
      `SELECT COUNT(*)::int AS n FROM public.${table}`
    );
    console.log(`   ✅ public.${table} — ${rows[0].n} ligne(s)`);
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
    console.log("\n   ⚠️  frikele@gmail.com absent de staff_profiles");
  }
}

async function repairTemplatesDb() {
  console.log("\n╔════════════════════════════════════════════════════════════╗");
  console.log("║   CCME Manager — Simple fix : document_templates           ║");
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
    console.log("✅ Fix SQL terminé.");
    await verifySchema(client);
    console.log("\n   Prochaine étape : npm run upload-templates\n");
  } catch (error) {
    console.error(`\n❌ Échec : ${error.message}\n`);
    printManualInstructions();
    process.exit(1);
  } finally {
    await client.end().catch(() => {});
  }
}

repairTemplatesDb();
