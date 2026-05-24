/**
 * Generates mcp-call.json from a migration payload index.
 * Usage: node scripts/mcp-apply-batch.js 3
 */
const fs = require("fs");
const path = require("path");

const idx = String(parseInt(process.argv[2], 10)).padStart(2, "0");
const payloadPath = path.join(process.cwd(), `.migration-payload-${idx}.json`);
const p = JSON.parse(fs.readFileSync(payloadPath, "utf8"));
const out = path.join(process.cwd(), "mcp-call.json");
fs.writeFileSync(
  out,
  JSON.stringify({
    project_id: p.project_id,
    name: p.name,
    query: p.query,
  }),
  "utf8"
);
console.log(`Ready: ${p.name} (${p.query.length} chars)`);
