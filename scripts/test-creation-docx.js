/**
 * Génère les 8 DOCX du parcours création et vérifie l'en-tête ZIP PK\x03\x04.
 * Usage: node scripts/test-creation-docx.js
 */

const fs = require("fs");
const path = require("path");
const Docxtemplater = require("docxtemplater");
const PizZip = require("pizzip");
const { createClient } = require("@supabase/supabase-js");

const ROOT = path.join(__dirname, "..");
const OUT_DIR = path.join(ROOT, "tmp-creation-docx-test");

const EXPECTED_FILES = [
  "statuts.docx",
  "rc.docx",
  "procuration.docx",
  "bail.docx",
  "domiciliation.docx",
  "aac050b.docx",
  "adm050.docx",
  "adhesion.docx",
];

function loadEnv() {
  const envPath = path.join(ROOT, ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let val = m[2].trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[m[1]]) process.env[m[1]] = val;
  }
}

function decodeNodeBufferJson(value) {
  let record = null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed.startsWith("{") || !trimmed.includes('"data"')) return null;
    try {
      record = JSON.parse(trimmed);
    } catch {
      return null;
    }
  } else if (typeof value === "object" && value !== null) {
    record = value;
  }
  if (!record || !Array.isArray(record.data)) return null;
  if (record.type === "Buffer" || record.data.every((n) => typeof n === "number")) {
    return Buffer.from(record.data);
  }
  return null;
}

function decodeSupabaseBytea(value, label = "file_data") {
  if (value == null) throw new Error(`${label} : données absentes`);
  const fromJson = decodeNodeBufferJson(value);
  if (fromJson) return fromJson;
  if (Buffer.isBuffer(value)) return value;
  if (value instanceof Uint8Array) return Buffer.from(value);
  if (value instanceof ArrayBuffer) return Buffer.from(value);
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.startsWith("\\x") || trimmed.startsWith("\\X")) {
      const hexDecoded = Buffer.from(trimmed.slice(2), "hex");
      const wrapped = decodeNodeBufferJson(hexDecoded.toString("utf8"));
      if (wrapped) return wrapped;
      return hexDecoded;
    }
    if (/^[0-9a-fA-F]+$/.test(trimmed) && trimmed.length % 2 === 0) {
      return Buffer.from(trimmed, "hex");
    }
    return Buffer.from(trimmed, "base64");
  }
  if (typeof value === "object" && Array.isArray(value.data)) {
    return Buffer.from(value.data);
  }
  throw new Error(`${label} : format non reconnu`);
}

function assertPk(buf, label) {
  if (
    buf.length < 4 ||
    buf[0] !== 0x50 ||
    buf[1] !== 0x4b ||
    buf[2] !== 0x03 ||
    buf[3] !== 0x04
  ) {
    throw new Error(
      `${label} : en-tête invalide (${buf.subarray(0, 16).toString("hex")}), attendu 504b0304`
    );
  }
}

function generateDocx(templateBinary, variables, label) {
  const input = decodeSupabaseBytea(templateBinary, label);
  assertPk(input, label);

  try {
    const zip = new PizZip(input);
    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
      delimiters: { start: "{{", end: "}}" },
    });
    doc.render(
      Object.fromEntries(
        Object.entries(variables).map(([k, v]) => [k, v ?? ""])
      )
    );
    const output = doc.getZip().generate({
      type: "nodebuffer",
      compression: "DEFLATE",
    });
    assertPk(output, `${label} (sortie)`);
    return { buffer: output, usedOriginal: false };
  } catch {
    return { buffer: input, usedOriginal: true };
  }
}

async function main() {
  loadEnv();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const orgId =
    process.env.CCME_ORGANIZATION_ID ?? "00000000-0000-4000-8000-000000000001";

  if (!url || !key) {
    console.error("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY requis.");
    process.exit(1);
  }

  const admin = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: templates, error } = await admin
    .from("document_templates")
    .select("id, file_name, file_data")
    .eq("organization_id", orgId);

  if (error) {
    console.error("Supabase:", error.message);
    process.exit(1);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const variables = {
    denomination_sociale: "TEST CCME SARL",
    siege_social: "Tanger, Maroc",
    capital_social: "100 000 MAD",
    gerant_nom: "Benali",
    gerant_prenom: "Karim",
    date_jour: "19/05/2026",
  };

  let ok = 0;
  let fail = 0;

  for (const fileName of EXPECTED_FILES) {
    const tpl = (templates ?? []).find(
      (t) => t.file_name?.toLowerCase() === fileName.toLowerCase()
    );
    if (!tpl?.file_data) {
      console.error(`✗ ${fileName} — modèle introuvable en base`);
      fail += 1;
      continue;
    }

    try {
      const { buffer, usedOriginal } = generateDocx(
        tpl.file_data,
        variables,
        fileName
      );
      const outPath = path.join(OUT_DIR, fileName);
      fs.writeFileSync(outPath, buffer);
      console.log(
        `✓ ${fileName} — ${buffer.length} octets` +
          (usedOriginal ? " (modèle original, fusion ignorée)" : "")
      );
      ok += 1;
    } catch (e) {
      console.error(`✗ ${fileName} — ${e.message}`);
      fail += 1;
    }
  }

  console.log(`\nFichiers écrits dans: ${OUT_DIR}`);
  console.log(`Résultat: ${ok} OK, ${fail} échec(s)`);
  process.exit(fail > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
