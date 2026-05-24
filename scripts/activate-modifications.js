/**
 * Applique supabase/999_activate_modification_services.sql via Postgres.
 * Usage : npm run db:activate-modifications
 *
 * Pré-requis : npm run db:activate-all (qui crée dossiers, legal_operations, etc.).
 */

const SQL_FILE = "999_activate_modification_services.sql";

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
    "\nConnexion Postgres non configurée.\n\n" +
      `Ouvrez supabase/${SQL_FILE}, copiez le contenu et collez-le dans le SQL Editor Supabase, puis Run.\n\n` +
      `Fichier local : ${sqlPath}\n\n` +
      "Variables possibles dans .env.local :\n" +
      "  SUPABASE_DB_URL=postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres\n" +
      "  SUPABASE_DB_PASSWORD=[PASSWORD]  (+ NEXT_PUBLIC_SUPABASE_URL pour déduire l'hôte)\n"
  );
}

async function verifySchema(client) {
  const tables = [
    "legal_operations",
    "legal_operation_subtypes",
    "legal_modification_types",
    "legal_modification_subtypes",
    "legal_dossiers",
    "legal_dossier_steps",
    "legal_required_documents",
    "document_template_mappings",
    "dynamic_clause_catalog",
  ];

  console.log("\nVérification des tables et vues :\n");
  let missing = 0;
  for (const table of tables) {
    try {
      const { rows } = await client.query(
        `SELECT COUNT(*)::int AS n FROM public.${table}`
      );
      console.log(`   OK   public.${table} (${rows[0].n} ligne(s))`);
    } catch (e) {
      missing += 1;
      console.log(`   FAIL public.${table} — ${e.message}`);
    }
  }

  console.log("\nOpérations de modification présentes :\n");
  try {
    const { rows } = await client.query(
      `SELECT code, label FROM public.legal_operations
       WHERE family IN ('modification','dissolution')
       ORDER BY label`
    );
    if (rows.length === 0) {
      console.log("   (aucune)");
    } else {
      for (const r of rows) {
        console.log(`   - ${r.code} → ${r.label}`);
      }
    }
  } catch (e) {
    console.log(`   FAIL lecture legal_operations — ${e.message}`);
  }

  console.log("\nSous-types présents :\n");
  try {
    const { rows } = await client.query(
      `SELECT o.code AS op, s.code, s.label
         FROM public.legal_operation_subtypes s
         JOIN public.legal_operations o ON o.id = s.operation_id
        WHERE o.family IN ('modification','dissolution')
        ORDER BY o.code, s.code`
    );
    if (rows.length === 0) {
      console.log("   (aucun)");
    } else {
      for (const r of rows) {
        console.log(`   - ${r.op} / ${r.code} → ${r.label}`);
      }
    }
  } catch (e) {
    console.log(`   FAIL lecture sous-types — ${e.message}`);
  }

  return { missing };
}

async function activate() {
  console.log("\n=== Activation des services de modification CCME ===\n");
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
    console.log("Connexion Postgres...");
    await client.connect();
    console.log(`Exécution ${SQL_FILE}...`);
    await client.query(sql);
    console.log("Activation terminée.");
    const { missing } = await verifySchema(client);
    if (missing > 0) {
      console.log(
        `\n${missing} table(s) manquante(s) après exécution — examinez la sortie ci-dessus.`
      );
    }
  } catch (error) {
    console.error(`\nÉchec : ${error.message}\n`);
    printManualInstructions();
    process.exit(1);
  } finally {
    await client.end().catch(() => {});
  }
}

activate();
