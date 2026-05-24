/**
 * Writes one migration payload JSON for MCP apply_migration.
 * Usage: node scripts/mcp-migration-payload.js <index>
 */
const fs = require("fs");
const path = require("path");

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

const idx = parseInt(process.argv[2], 10);
if (Number.isNaN(idx) || idx < 0 || idx >= ORDER.length) {
  console.error(`Index 0-${ORDER.length - 1} required`);
  process.exit(1);
}

const file = ORDER[idx];
const sqlPath = path.join(process.cwd(), ".migration-tmp", file.replace(".sql", "") + ".sql");
const altPath = path.join(process.cwd(), "supabase", file);
const fullPath = fs.existsSync(sqlPath) ? sqlPath : altPath;

if (!fs.existsSync(fullPath)) {
  console.error("Missing:", fullPath);
  process.exit(1);
}

const payload = {
  project_id: "tlgfclxqvsruczqxvjev",
  name: file.replace(/\.sql$/, ""),
  query: fs.readFileSync(fullPath, "utf8"),
};

const out = path.join(
  process.cwd(),
  `.migration-payload-${String(idx).padStart(2, "0")}.json`
);
fs.writeFileSync(out, JSON.stringify(payload), "utf8");
console.log(`Wrote ${out} — ${payload.name} (${payload.query.length} chars)`);
