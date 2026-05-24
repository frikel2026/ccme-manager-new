/**
 * Prints migration SQL to stdout for MCP execute_sql (one index at a time).
 * Usage: node scripts/mcp-execute-migrations.js 10
 */
const fs = require("fs");
const path = require("path");
const idx = String(parseInt(process.argv[2], 10)).padStart(2, "0");
const payloadPath = path.join(process.cwd(), `.migration-payload-${idx}.json`);
const p = JSON.parse(fs.readFileSync(payloadPath, "utf8"));
process.stdout.write(p.query);
