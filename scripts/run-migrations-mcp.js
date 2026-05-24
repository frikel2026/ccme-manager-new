/**
 * Applies migrations 3-15 using Supabase MCP via Cursor agent.
 * Outputs status JSON for each migration.
 *
 * Usage: node scripts/run-migrations-mcp.js
 *
 * This script only validates payloads exist and prints apply order.
 * Actual MCP calls must be done by the agent with apply_migration.
 */
const fs = require("fs");
const path = require("path");

const START = 3;
const END = 15;
const results = [];

for (let i = START; i <= END; i++) {
  const payloadPath = path.join(
    process.cwd(),
    `.migration-payload-${String(i).padStart(2, "0")}.json`
  );
  const p = JSON.parse(fs.readFileSync(payloadPath, "utf8"));
  results.push({ index: i, name: p.name, chars: p.query.length });
}

console.log(JSON.stringify(results, null, 2));
