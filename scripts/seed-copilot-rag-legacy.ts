/**
 * Pont rag_cgi + rag_juridique → ai_documents (CCME Copilot).
 * Prérequis : migration 118, OPENAI_API_KEY, staff admin/manager pour validation.
 *
 * Usage : npm run seed:copilot:rag-legacy
 */
import fs from "fs";
import path from "path";
import { bridgeRagLegacyToAiDocuments } from "../lib/ai/ingest/bridge-rag-legacy";
import { createAdminClient } from "../lib/supabase/admin";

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

async function main() {
  loadEnvLocal();
  const admin = createAdminClient();
  const actor = {
    userId: "00000000-0000-4000-8000-000000000099",
    role: "super_admin",
    organizationId: null,
  };

  const limit = Number(process.env.COPILOT_BRIDGE_LIMIT ?? "200");
  console.log(`Pont RAG legacy → ai_documents (limite ${limit}/table)…`);

  const result = await bridgeRagLegacyToAiDocuments(admin, actor, {
    autoValidate: true,
    limitPerTable: Number.isFinite(limit) ? limit : 200,
  });

  console.log(`Importés : ${result.imported}, ignorés : ${result.skipped}`);
  if (result.errors.length) {
    console.warn("Erreurs :", result.errors.slice(0, 10));
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
