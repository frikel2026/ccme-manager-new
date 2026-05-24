/**
 * Vérifie (via API service role) que le schéma modèles est présent.
 * Usage: node scripts/verify-templates-schema.js
 */

const fs = require("fs");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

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

loadEnvLocal();

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("❌ SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY requis dans .env.local");
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function check(name, fn) {
  try {
    const result = await fn();
    if (result.error) throw result.error;
    console.log(`✅ ${name}`);
    return true;
  } catch (e) {
    console.log(`❌ ${name}: ${e.message}`);
    return false;
  }
}

(async () => {
  console.log("\nVérification schéma modèles CCME\n");

  const checks = [
    await check("public.staff_profiles", () =>
      supabase.from("staff_profiles").select("id").limit(1)
    ),
    await check("public.document_templates", () =>
      supabase.from("document_templates").select("id").limit(1)
    ),
  ];

  const { data: admin, error: adminErr } = await supabase
    .from("staff_profiles")
    .select("email, role, is_active, organization_id")
    .ilike("email", "frikele@gmail.com")
    .maybeSingle();

  if (adminErr) {
    console.log(`❌ frikele@gmail.com: ${adminErr.message}`);
  } else if (!admin) {
    console.log("❌ frikele@gmail.com absent de staff_profiles");
  } else {
    console.log(
      `✅ frikele@gmail.com — role=${admin.role}, actif=${admin.is_active}, org=${admin.organization_id}`
    );
  }

  const ok = checks.every(Boolean) && admin && !adminErr;
  console.log(
    ok
      ? "\n🎉 Schéma OK — lancez npm run upload-templates\n"
      : "\n⚠️  Exécutez supabase/999_simple_templates_fix.sql dans Supabase SQL Editor\n"
  );
  process.exit(ok ? 0 : 1);
})();
