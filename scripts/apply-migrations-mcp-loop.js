/**
 * Applies all pending migrations via Supabase MCP apply_migration.
 * Run: node scripts/apply-migrations-mcp-loop.js
 * Requires: @supabase/mcp-server or uses child_process curl - NOT AVAILABLE
 *
 * This script extracts SQL to .q.sql for agent MCP apply.
 */
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const START = parseInt(process.argv[2] ?? "3", 10);
const END = parseInt(process.argv[3] ?? "15", 10);

for (let i = START; i <= END; i++) {
  const payloadPath = path.join(
    process.cwd(),
    `.migration-payload-${String(i).padStart(2, "0")}.json`
  );
  if (!fs.existsSync(payloadPath)) {
    console.error("Missing", payloadPath);
    process.exit(1);
  }
  const p = JSON.parse(fs.readFileSync(payloadPath, "utf8"));
  const sqlPath = path.join(process.cwd(), ".q.sql");
  fs.writeFileSync(sqlPath, p.query, "utf8");
  console.log(`[${i}] ${p.name} (${p.query.length} chars) -> .q.sql`);
}
