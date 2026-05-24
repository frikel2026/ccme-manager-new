/**
 * Reads all supabase/*.sql files in order and prints JSON array for MCP apply_migration.
 * Usage: node scripts/apply-supabase-migrations.js
 */
const fs = require("fs");
const path = require("path");

const dir = path.join(process.cwd(), "supabase");
const ORDER = [
  "001_document_templates_schema.sql",
  "002_staff_profiles.sql",
  "010_legal_template_taxonomy.sql",
  "010_legal_template_taxonomy_seed.sql",
  "012_seed_modification_documents.sql",
  "020_hr_productivity_center.sql",
  "021_moroccan_compliance_center.sql",
  "022_billing_module.sql",
  "023_billing_seed.sql",
  "001_document_templates_seed.sql",
  "999_activate_all_ccme_services.sql",
  "999_activate_modification_services.sql",
  "999_activate_online_accounting.sql",
  "999_fix_mixed_modification_engine.sql",
  "999_simple_templates_fix.sql",
  "999_repair_document_templates.sql",
];

const files = ORDER.filter((f) => fs.existsSync(path.join(dir, f)));

const migrations = files.map((file) => ({
  name: file.replace(/\.sql$/, "").replace(/[^a-zA-Z0-9_]/g, "_"),
  file,
  sql: fs.readFileSync(path.join(dir, file), "utf8"),
}));

const cmd = process.argv[2];
if (cmd === "dump") {
  const outDir = path.join(process.cwd(), ".migration-tmp");
  fs.mkdirSync(outDir, { recursive: true });
  for (const m of migrations) {
    fs.writeFileSync(path.join(outDir, `${m.name}.sql`), m.sql, "utf8");
  }
  console.log(`Wrote ${migrations.length} files to ${outDir}`);
  process.exit(0);
}

process.stdout.write(
  JSON.stringify(migrations.map((m) => ({ name: m.name, file: m.file, length: m.sql.length })))
);
