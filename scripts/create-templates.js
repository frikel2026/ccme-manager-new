/**
 * Génère les modèles Word CCME avec la librairie docx.
 * Sortie : public/templates/ (servi par Next.js sous /templates/*.docx)
 *
 * Usage: node scripts/create-templates.js
 */

const fs = require("fs");
const path = require("path");
const { Document, HeadingLevel, Packer, Paragraph, TextRun } = require("docx");

const OUT_DIR = path.join(__dirname, "..", "public", "templates");

function heading(text, level = HeadingLevel.HEADING_1) {
  return new Paragraph({
    heading: level,
    children: [new TextRun({ text, bold: true })],
  });
}

function line(text) {
  return new Paragraph({
    children: [new TextRun({ text, size: 24 })],
  });
}

function placeholder(key) {
  return line(`{{${key}}}`);
}

function blank() {
  return new Paragraph({ children: [new TextRun("")] });
}

async function writeDocx(fileName, children) {
  const doc = new Document({
    sections: [{ children }],
  });
  const buffer = await Packer.toBuffer(doc);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outPath = path.join(OUT_DIR, fileName);
  fs.writeFileSync(outPath, buffer);
  console.log(`✅ templates/${fileName} créé`);
}

async function createStatuts() {
  await writeDocx("statuts.docx", [
    heading("STATUTS DE CONSTITUTION"),
    blank(),
    heading("Article 1 — Dénomination", HeadingLevel.HEADING_2),
    placeholder("denomination_sociale"),
    blank(),
    heading("Article 2 — Siège social", HeadingLevel.HEADING_2),
    placeholder("siege_social"),
    blank(),
    heading("Article 3 — Objet social", HeadingLevel.HEADING_2),
    placeholder("objet_social"),
    blank(),
    heading("Article 4 — Capital social", HeadingLevel.HEADING_2),
    placeholder("capital_social"),
    blank(),
    heading("Article 5 — Associés et répartition", HeadingLevel.HEADING_2),
    placeholder("associes_liste"),
    placeholder("repartition_parts"),
    blank(),
    heading("Article 6 — Gérance", HeadingLevel.HEADING_2),
    line("Gérant : {{gerant_prenom}} {{gerant_nom}}"),
    placeholder("gerant_cin"),
    placeholder("gerant_adresse"),
    placeholder("gerant_piece_expiration"),
    blank(),
    line("Document généré par CCME Manager — modèle statuts."),
  ]);
}

async function createRc() {
  await writeDocx("rc.docx", [
    heading("DEMANDE D'IMMATRICULATION AU REGISTRE DE COMMERCE"),
    blank(),
    heading("Identité de la société", HeadingLevel.HEADING_2),
    placeholder("denomination_sociale"),
    placeholder("siege_social"),
    placeholder("objet_social"),
    placeholder("capital_social"),
    blank(),
    heading("Certificat négatif", HeadingLevel.HEADING_2),
    placeholder("numero_certificat_negatif"),
    blank(),
    heading("Représentant / gérant", HeadingLevel.HEADING_2),
    placeholder("gerant_prenom"),
    placeholder("gerant_nom"),
    placeholder("gerant_cin"),
    placeholder("gerant_adresse"),
    blank(),
    heading("Associés", HeadingLevel.HEADING_2),
    placeholder("associes_liste"),
    blank(),
    line("Document généré par CCME Manager — modèle RC."),
  ]);
}

async function main() {
  console.log("Génération des modèles DOCX (public/templates/)...\n");
  await createStatuts();
  await createRc();
  console.log("\nTerminé.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
