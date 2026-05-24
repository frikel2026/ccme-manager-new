/**
 * Exécute un fichier SQL sur la base Supabase (via connexion Postgres directe).
 * Usage : node scripts/run-sql-file.js supabase/mon-fichier.sql
 *
 * Si SUPABASE_DB_URL n'est pas disponible, affiche les instructions manuelles.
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

(async () => {
  loadEnvLocal();

  const sqlFile = process.argv[2];
  if (!sqlFile) {
    console.error("Usage : node scripts/run-sql-file.js <chemin-sql>");
    process.exit(1);
  }

  const fullPath = path.isAbsolute(sqlFile)
    ? sqlFile
    : path.join(process.cwd(), sqlFile);

  if (!fs.existsSync(fullPath)) {
    console.error("Fichier introuvable :", fullPath);
    process.exit(1);
  }

  const sql    = fs.readFileSync(fullPath, "utf8");
  const dbUrl  = process.env.SUPABASE_DB_URL || process.env.DATABASE_URL;

  if (!dbUrl) {
    console.log("\nSUPABASE_DB_URL non défini.");
    console.log(`\nOpen ${fullPath}, copy all content, paste it into Supabase SQL Editor, then Run.\n`);
    return;
  }

  let pg;
  try { pg = require("pg"); } catch {
    console.log("Package 'pg' non installé. Exécutez : npm install --save-dev pg");
    console.log(`\nOu bien : Open ${fullPath}, copy all content, paste it into Supabase SQL Editor, then Run.\n`);
    return;
  }

  const { Client } = pg;
  const client = new Client({ connectionString: dbUrl });
  try {
    await client.connect();
    console.log("Connexion OK — exécution de", path.basename(fullPath), "…");
    await client.query(sql);
    console.log("Migration appliquée avec succès.");
  } catch (e) {
    console.error("Erreur lors de l'exécution SQL :", e.message);
    console.log(`\nOuvrez ${fullPath} dans le SQL Editor Supabase et relancez manuellement.`);
    process.exit(1);
  } finally {
    await client.end();
  }
})();
