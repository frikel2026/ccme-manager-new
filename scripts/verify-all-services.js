/**
 * Vérification globale : routes + variables + Supabase.
 * Usage : npm run verify:all-services
 */

const { spawnSync } = require("child_process");
const path = require("path");

function run(name, file) {
  console.log(`\n──────── ${name} ────────`);
  const result = spawnSync(
    process.execPath,
    [path.join(__dirname, file)],
    { stdio: "inherit" }
  );
  return result.status ?? 1;
}

const steps = [
  ["Audit des routes", "check-routes.js"],
  ["Configuration Supabase", "check-supabase.js"],
];

let failed = 0;
for (const [name, file] of steps) {
  const code = run(name, file);
  if (code !== 0) failed += 1;
}

console.log("\n══════════════════════════════════════════════");
if (failed === 0) {
  console.log("✅ Tous les contrôles ont réussi.");
} else {
  console.log(`❌ ${failed} contrôle(s) en échec.`);
  process.exit(1);
}
