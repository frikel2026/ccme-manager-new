/**
 * Applies all pending migrations via Supabase Management API.
 * Requires SUPABASE_ACCESS_TOKEN in env (from `supabase login` or dashboard).
 *
 * Usage: node scripts/apply-all-migrations-api.js
 */
const fs = require("fs");
const path = require("path");

const PROJECT_REF = "tlgfclxqvsruczqxvjev";
const START = parseInt(process.env.MIGRATION_START ?? "3", 10);
const END = parseInt(process.env.MIGRATION_END ?? "15", 10);

async function runQuery(sql) {
  const token = process.env.SUPABASE_ACCESS_TOKEN;
  if (!token) {
    throw new Error(
      "SUPABASE_ACCESS_TOKEN manquant. Exécutez: npx supabase login"
    );
  }
  const res = await fetch(
    `https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query: sql }),
    }
  );
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`${res.status} ${text}`);
  }
  return text;
}

async function main() {
  const results = [];
  for (let i = START; i <= END; i++) {
    const payloadPath = path.join(
      process.cwd(),
      `.migration-payload-${String(i).padStart(2, "0")}.json`
    );
    const p = JSON.parse(fs.readFileSync(payloadPath, "utf8"));
    process.stdout.write(`Applying ${p.name} … `);
    try {
      await runQuery(p.query);
      console.log("OK");
      results.push({ name: p.name, status: "ok" });
    } catch (e) {
      console.log("FAIL");
      console.error(e.message);
      results.push({ name: p.name, status: "fail", error: e.message });
    }
  }
  console.log("\nSummary:", JSON.stringify(results, null, 2));
  if (results.some((r) => r.status === "fail")) process.exit(1);
}

main();
