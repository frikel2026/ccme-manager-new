/**
 * Applique le seed des documents de modification.
 * Usage : npm run seed:modification-documents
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
  const seedPath = path.join(process.cwd(), "supabase/012_seed_modification_documents.sql");
  if (!fs.existsSync(seedPath)) {
    console.error("Seed SQL manquant :", seedPath);
    process.exit(1);
  }

  const sql    = fs.readFileSync(seedPath, "utf8");
  const dbUrl  = process.env.SUPABASE_DB_URL || process.env.DATABASE_URL;

  if (!dbUrl) {
    console.log("Pas de SUPABASE_DB_URL.");
    console.log("Open supabase/012_seed_modification_documents.sql, copy all content, paste it into Supabase SQL Editor, then Run.");
    return;
  }

  let pg;
  try { pg = require("pg"); } catch {
    console.log("Installez pg : npm install --save-dev pg");
    return;
  }

  const { Client } = pg;
  const client = new Client({ connectionString: dbUrl });
  try {
    await client.connect();
    console.log("Connexion OK — seed en cours...");
    await client.query(sql);
    console.log("Seed appliqué avec succès.");
  } catch (e) {
    console.error("Erreur seed :", e.message);
  } finally {
    await client.end();
  }
})();
