/**
 * Vérifie que chaque lien des sidebars / navigations pointe vers un fichier page.tsx.
 * Usage : npm run check:routes
 */

const fs = require("fs");
const path = require("path");

const ROOT = process.cwd();
const APP_DIR = path.join(ROOT, "app");

function collectPages(dir, baseUrl = "") {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // Les groupes (xxx) ne modifient pas l'URL
      const segment = entry.name.startsWith("(") && entry.name.endsWith(")")
        ? ""
        : `/${entry.name}`;
      out.push(...collectPages(full, baseUrl + segment));
    } else if (entry.name === "page.tsx" || entry.name === "page.jsx") {
      out.push(baseUrl || "/");
    }
  }
  return out;
}

function extractHrefsFromFile(file) {
  if (!fs.existsSync(file)) return [];
  const src = fs.readFileSync(file, "utf8");
  const hrefs = new Set();
  const re = /href:\s*["'`]([^"'`]+)["'`]/g;
  let m;
  while ((m = re.exec(src))) {
    const v = m[1];
    if (v.startsWith("/")) hrefs.add(v);
  }
  return [...hrefs];
}

function main() {
  const routes = new Set(collectPages(APP_DIR).map((r) => r || "/"));
  console.log(`\n📍 ${routes.size} pages détectées sous app/\n`);

  const navFiles = [
    "lib/navigation/admin-nav.ts",
    "lib/navigation/client-nav.ts",
    "lib/navigation/public-nav.ts",
  ];

  let broken = 0;

  for (const nav of navFiles) {
    const file = path.join(ROOT, nav);
    if (!fs.existsSync(file)) {
      console.log(`⚠️  ${nav} introuvable`);
      continue;
    }
    const hrefs = extractHrefsFromFile(file);
    console.log(`\n🧭 ${nav} (${hrefs.length} lien(s))`);
    for (const href of hrefs) {
      const stripped = href.replace(/\?.*$/, "").replace(/#.*$/, "");
      const exists =
        routes.has(stripped) ||
        routes.has(stripped.replace(/\/$/, "")) ||
        // Routes dynamiques : approximation par préfixe
        [...routes].some((r) => r.startsWith(stripped + "/"));
      if (!exists && stripped !== "/" && !stripped.startsWith("/api")) {
        broken += 1;
        console.log(`   ❌ ${stripped} → page.tsx manquant`);
      } else {
        console.log(`   ✅ ${stripped}`);
      }
    }
  }

  console.log("\n──────────────────────────────────────────────");
  if (broken === 0) {
    console.log("✅ Aucun lien cassé dans les navigations.");
  } else {
    console.log(`❌ ${broken} lien(s) cassé(s).`);
    process.exit(1);
  }
}

main();
