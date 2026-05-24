/**
 * Bootstrap / lien du profil back-office pour le premier super administrateur.
 * Usage: npm run seed:admin
 *
 * Prérequis:
 * - .env.local avec SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
 * - Schéma supabase/002_staff_profiles.sql exécuté dans Supabase
 * - FIRST_ADMIN_PASSWORD requis uniquement si l'utilisateur Auth n'existe pas encore
 *
 * Sécurité: service role côté serveur uniquement (jamais exposé au client).
 */

const fs = require("fs");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

const FIRST_ADMIN_EMAIL = "frikele@gmail.com";
const FIRST_ADMIN_ROLE = "super_admin";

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

const SUPABASE_URL =
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const PASSWORD = process.env.FIRST_ADMIN_PASSWORD?.trim() || "";
const FIRST_NAME = process.env.FIRST_ADMIN_FIRST_NAME || "Admin";
const LAST_NAME = process.env.FIRST_ADMIN_LAST_NAME || "CCME";

async function findAuthUserByEmail(admin, email) {
  let page = 1;
  const perPage = 200;

  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) throw error;

    const match = data.users.find(
      (u) => u.email?.toLowerCase() === email.toLowerCase()
    );
    if (match) return match;

    if (data.users.length < perPage) break;
    page += 1;
  }

  return null;
}

async function upsertStaffProfile(admin, userId, email) {
  const row = {
    id: userId,
    first_name: FIRST_NAME,
    last_name: LAST_NAME,
    email: email.toLowerCase(),
    role: FIRST_ADMIN_ROLE,
    is_active: true,
  };

  const { data: existing, error: readError } = await admin
    .from("staff_profiles")
    .select("id")
    .eq("id", userId)
    .maybeSingle();

  if (readError) throw readError;

  if (existing) {
    const { error: updateError } = await admin
      .from("staff_profiles")
      .update({
        first_name: row.first_name,
        last_name: row.last_name,
        email: row.email,
        role: row.role,
        is_active: row.is_active,
      })
      .eq("id", userId);

    if (updateError) throw updateError;
    return "updated";
  }

  const { error: insertError } = await admin.from("staff_profiles").insert(row);
  if (insertError) throw insertError;
  return "created";
}

async function seedAdmin() {
  console.log("\n╔════════════════════════════════════════════════════════════╗");
  console.log("║   CCME Manager — Profil back-office super administrateur  ║");
  console.log("╚════════════════════════════════════════════════════════════╝\n");

  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error(
      "❌ Définissez SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans .env.local"
    );
    process.exit(1);
  }

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Vérifier que la table existe
  const { error: tableCheckError } = await admin
    .from("staff_profiles")
    .select("id")
    .limit(1);

  if (tableCheckError) {
    if (
      tableCheckError.message.includes("staff_profiles") ||
      tableCheckError.code === "42P01"
    ) {
      console.error(
        "❌ Table public.staff_profiles introuvable.\n" +
          "   Option A : exécutez supabase/002_staff_profiles.sql dans le SQL Editor Supabase.\n" +
          "   Option B : définissez SUPABASE_DB_URL puis npm run migrate:staff\n" +
          "   Puis : npm run seed:admin\n"
      );
      process.exit(1);
    }
    throw tableCheckError;
  }

  let userId;
  let createdAuthUser = false;

  const existingAuthUser = await findAuthUserByEmail(admin, FIRST_ADMIN_EMAIL);

  if (existingAuthUser) {
    userId = existingAuthUser.id;
    console.log(`✅ Utilisateur Auth trouvé: ${FIRST_ADMIN_EMAIL} (${userId})`);
  } else {
    if (PASSWORD.length < 8) {
      console.error(
        "❌ Utilisateur Auth introuvable.\n" +
          "   Créez-le dans Supabase Dashboard → Authentication → Users,\n" +
          "   ou définissez FIRST_ADMIN_PASSWORD (min 8 car.) dans .env.local.\n"
      );
      process.exit(1);
    }

    console.log(`⏳ Création utilisateur Auth: ${FIRST_ADMIN_EMAIL}...`);
    const { data: authData, error: authError } =
      await admin.auth.admin.createUser({
        email: FIRST_ADMIN_EMAIL,
        password: PASSWORD,
        email_confirm: true,
        user_metadata: {
          first_name: FIRST_NAME,
          last_name: LAST_NAME,
          role: FIRST_ADMIN_ROLE,
        },
      });

    if (authError) {
      console.error(`❌ Erreur Auth: ${authError.message}`);
      process.exit(1);
    }

    userId = authData.user.id;
    createdAuthUser = true;
    console.log("   ✅ Utilisateur Auth créé");
  }

  console.log("⏳ Liaison profil public.staff_profiles...");
  try {
    const action = await upsertStaffProfile(admin, userId, FIRST_ADMIN_EMAIL);
    console.log(
      action === "created"
        ? "   ✅ Ligne staff_profiles créée"
        : "   ✅ Ligne staff_profiles mise à jour"
    );
  } catch (profileError) {
    if (createdAuthUser) {
      await admin.auth.admin.deleteUser(userId);
    }
    console.error(`❌ Erreur staff_profiles: ${profileError.message}`);
    process.exit(1);
  }

  const { data: verify, error: verifyError } = await admin
    .from("staff_profiles")
    .select("id, email, role, is_active")
    .eq("id", userId)
    .single();

  if (verifyError || !verify) {
    console.error("❌ Vérification du profil échouée.");
    process.exit(1);
  }

  console.log("\n🎉 Profil back-office prêt!\n");
  console.log(`   Table  : public.staff_profiles`);
  console.log(`   id     : ${verify.id}`);
  console.log(`   email  : ${verify.email}`);
  console.log(`   role   : ${verify.role}`);
  console.log(`   actif  : ${verify.is_active}`);
  console.log("\n   Connexion : http://localhost:3000/back-office/login\n");
  process.exit(0);
}

seedAdmin().catch((error) => {
  console.error("\n❌ Erreur fatale:", error.message);
  process.exit(1);
});
