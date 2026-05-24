/**
 * Applique supabase/002_staff_profiles.sql via connexion Postgres directe.
 * Usage: npm run migrate:staff
 *
 * Prérequis (.env.local) :
 * - SUPABASE_DB_URL (recommandé)
 *   ou SUPABASE_DB_PASSWORD + NEXT_PUBLIC_SUPABASE_URL
 *
 * Mot de passe : Supabase Dashboard → Project Settings → Database
 */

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
  if (process.env.SUPABASE_DB_URL?.trim()) {
    return process.env.SUPABASE_DB_URL.trim();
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

async function migrateStaffProfiles() {
  console.log("\n╔════════════════════════════════════════════════════════════╗");
  console.log("║   CCME Manager — Migration staff_profiles                 ║");
  console.log("╚════════════════════════════════════════════════════════════╝\n");

  loadEnvLocal();

  const dbUrl = resolveDbUrl();
  if (!dbUrl) {
    console.error(
      "❌ Connexion Postgres non configurée.\n\n" +
        "   Option A — SQL Editor Supabase (recommandé) :\n" +
        "   1. Ouvrez Supabase Dashboard → SQL Editor\n" +
        "   2. Collez le contenu de supabase/002_staff_profiles.sql\n" +
        "   3. Exécutez, puis : npm run seed:admin\n\n" +
        "   Option B — CLI (mot de passe DB requis) :\n" +
        "   Ajoutez dans .env.local :\n" +
        "   SUPABASE_DB_URL=postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres\n" +
        "   ou SUPABASE_DB_PASSWORD=[PASSWORD]\n"
    );
    process.exit(1);
  }

  const sqlPath = path.join(process.cwd(), "supabase", "002_staff_profiles.sql");
  const sql = fs.readFileSync(sqlPath, "utf8");

  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  });

  try {
    console.log("⏳ Connexion Postgres...");
    await client.connect();
    console.log("⏳ Exécution supabase/002_staff_profiles.sql...");
    await client.query(sql);
    console.log("✅ Migration staff_profiles appliquée.\n");
    console.log("   Prochaine étape : npm run seed:admin\n");
  } catch (error) {
    console.error(`❌ Migration échouée : ${error.message}`);
    process.exit(1);
  } finally {
    await client.end().catch(() => {});
  }
}

migrateStaffProfiles();
