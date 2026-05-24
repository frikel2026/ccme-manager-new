/**
 * Applique la migration du moteur de modification mixte.
 * Usage : npm run db:fix-mixed-modifications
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

async function runSQL(label, filePath) {
  const sql = fs.readFileSync(filePath, "utf8");
  const dbUrl =
    process.env.SUPABASE_DB_URL || process.env.DATABASE_URL;

  if (!dbUrl) {
    console.log(`\nPas de SUPABASE_DB_URL. Appliquez manuellement :`);
    console.log(`Open ${filePath}, copy all content, paste it into Supabase SQL Editor, then Run.\n`);
    return;
  }

  let pg;
  try { pg = require("pg"); } catch {
    console.log("Installez le package pg : npm install --save-dev pg");
    return;
  }

  const { Client } = pg;
  const client = new Client({ connectionString: dbUrl });
  try {
    await client.connect();
    console.log(`Connexion OK — exécution de ${label}...`);
    await client.query(sql);
    console.log(`${label} appliqué avec succès.`);
  } catch (e) {
    console.error(`Erreur lors de l'exécution de ${label}:`, e.message);
  } finally {
    await client.end();
  }
}

(async () => {
  loadEnvLocal();
  const migPath  = path.join(process.cwd(), "supabase/999_fix_mixed_modification_engine.sql");
  if (!fs.existsSync(migPath)) {
    console.error("Fichier SQL manquant :", migPath);
    process.exit(1);
  }
  await runSQL("999_fix_mixed_modification_engine.sql", migPath);
  console.log("\nPour appliquer le seed :");
  console.log("  npm run seed:modification-documents");
})();
