/**
 * Script complet d'upload de TOUS les templates documents
 * Usage: npm run upload-all-templates
 *
 * Uploader 8 templates dans Supabase en une seule commande
 * Schéma: document_templates + template_variable_definitions (voir supabase/001_*.sql)
 */

const fs = require("fs");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

// ============================================
// ENV
// ============================================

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
const ORG_ID =
  process.env.CCME_ORGANIZATION_ID || "00000000-0000-4000-8000-000000000001";

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error(
    "❌ Définissez SUPABASE_URL (ou NEXT_PUBLIC_SUPABASE_URL) et SUPABASE_SERVICE_ROLE_KEY dans .env.local"
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function resolveTemplatesDir() {
  const candidates = [
    path.join(process.cwd(), "public", "templates"),
    path.join(process.cwd(), "templates"),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  return candidates[0];
}

const TEMPLATES_DIR = resolveTemplatesDir();

// ============================================
// CONFIGURATION — 8 templates
// ============================================

const ALL_TEMPLATES = [
  {
    key: "PROCURATION_SPECIALE",
    slug: "tpl-procuration",
    filename: "procuration.docx",
    category: "Procurations & Mandats",
    name: "Procuration Spéciale",
    description:
      "Mandat spécial donné à une fiduciaire pour accomplir formalités juridiques et fiscales",
    documentType: "pouvoir_formalites",
    operationType: "constitution",
    isDGI: false,
    sections: ["Mandant", "Fiduciaire", "Société"],
    legalForms: ["SARL", "SARL_AU", "SAS", "SA", "FILIALE", "SUCCURSALE"],
    requirementStatus: "Recommandé",
  },
  {
    key: "CONTRAT_DOMICILIATION",
    slug: "tpl-demande",
    filename: "domiciliation.docx",
    category: "Contrats commerciaux",
    name: "Contrat de Domiciliation",
    description:
      "Mise à disposition d'une adresse pour siège social et services",
    documentType: "demande_administrative",
    operationType: "constitution",
    isDGI: false,
    sections: ["Domiciliataire", "Domicilié", "Contrat", "Obligations"],
    legalForms: ["SARL", "SARL_AU", "SAS", "SA", "FILIALE", "SUCCURSALE"],
    requirementStatus: "Conditionnel",
  },
  {
    key: "CONTRAT_BAIL_COMMERCIAL",
    slug: "tpl-bail-commercial",
    filename: "bail.docx",
    category: "Contrats commerciaux",
    name: "Contrat de Bail Commercial",
    description:
      "Location d'un local à usage commercial avec conditions complètes",
    documentType: "justificatif_siege_social",
    documentSubType: "contrat_bail_commercial",
    operationType: "constitution",
    isDGI: false,
    sections: ["Bailleur", "Preneur", "Caution", "Immeuble", "Activité", "Loyer", "Durée"],
    legalForms: ["SARL", "SARL_AU", "SAS", "SA", "FILIALE", "SUCCURSALE"],
    requirementStatus: "Conditionnel",
  },
  {
    key: "DEMANDE_INSCRIPTION_TP",
    slug: "tpl-aac-50b",
    filename: "aac050b.docx",
    category: "Formulaires DGI",
    name: "Demande d'Attestation TP (AAC050B)",
    description: "Formulaire officiel DGI pour inscription à la taxe professionnelle",
    documentType: "autre",
    operationType: "constitution",
    isDGI: true,
    sections: ["Identification", "Objet de la demande", "Pièces à joindre"],
    legalForms: ["SARL", "SARL_AU", "SAS", "SA"],
    requirementStatus: "À vérifier",
    status: "to_review",
  },
  {
    key: "DECLARATION_EXISTENCE",
    slug: "tpl-adm-50b",
    filename: "adm050.docx",
    category: "Formulaires DGI",
    name: "Déclaration d'Existence (ADM050)",
    description: "Formulaire officiel DGI pour déclaration d'existence IS et TVA",
    documentType: "autre",
    operationType: "constitution",
    isDGI: true,
    sections: ["Contribuable", "Régime d'imposition", "Dirigeants", "Établissements"],
    legalForms: ["SARL", "SARL_AU", "SAS", "SA"],
    requirementStatus: "À vérifier",
    status: "to_review",
  },
  {
    key: "DEMANDE_INSCRIPTION_ADHESION",
    slug: "tpl-adhesion",
    filename: "adhesion.docx",
    category: "Formulaires administratifs",
    name: "Demande Adhésion SIMPL",
    description: "Formulaire pour obtenir identification fiscale et code SIMPL",
    documentType: "demande_adhesion",
    operationType: "constitution",
    isDGI: false,
    sections: ["Entreprise", "Associés/Gérants", "Contact", "Signature"],
    legalForms: ["SARL", "SARL_AU", "SAS", "SA"],
    requirementStatus: "Conditionnel",
    status: "to_review",
  },
  {
    key: "STATUTS",
    slug: "tpl-statuts",
    filename: "statuts.docx",
    category: "Documents Constitutifs",
    name: "Statuts de Société",
    description: "Statuts de la société SARL ou autre forme juridique",
    documentType: "statuts",
    operationType: "constitution",
    isDGI: false,
    sections: ["Formation", "Capital social", "Gérance", "Signatures"],
    legalForms: ["SARL", "SARL_AU", "SAS", "SA", "FILIALE", "SUCCURSALE"],
    requirementStatus: "Obligatoire",
  },
  {
    key: "REGISTRE_COMMERCE",
    slug: "tpl-rc",
    filename: "rc.docx",
    category: "Documents Constitutifs",
    name: "Registre de Commerce",
    description: "Extrait du registre de commerce avec identifiants",
    documentType: "demande_rc",
    operationType: "constitution",
    isDGI: false,
    sections: ["Identification", "Immatriculation", "Dirigeants", "Attestation"],
    legalForms: ["SARL", "SARL_AU", "SAS", "SA", "FILIALE", "SUCCURSALE"],
    requirementStatus: "Obligatoire",
  },
];

const ALL_VARIABLES = {
  PROCURATION_SPECIALE: {
    mandant: {
      nom: "",
      prenom: "",
      nationalite: "",
      date_naissance: "",
      cin: "",
      adresse: "",
    },
    fiduciaire: { denomination: "", statut_juridique: "" },
    societe: { nom: "", statut_juridique: "" },
  },
  CONTRAT_DOMICILIATION: {
    domiciliataire: {
      denomination: "",
      ice: "",
      rc: "",
      adresse: "",
      representant_nom: "",
      representant_cin: "",
    },
    domicilie: {
      denomination: "",
      ice: "",
      adresse: "",
      representant_nom: "",
      representant_cin: "",
    },
    contrat: {
      date_debut: "",
      date_fin: "",
      duree_mois: "",
      loyer_mensuel: "",
      modalites_paiement: "",
    },
  },
  CONTRAT_BAIL_COMMERCIAL: {
    bailleur: { nom: "", prenom: "", cin: "", date_naissance: "", adresse: "" },
    preneur: {
      denomination: "",
      statut_juridique: "",
      capital: "",
      adresse: "",
      representant_nom: "",
      representant_cin: "",
    },
    caution: { nom: "", prenom: "", cin: "", adresse: "" },
    immeuble: { titre_foncier: "", adresse: "", designation_locale: "" },
    activite: { type: "", designation: "" },
    loyer: {
      montant_mensuel: "",
      tsc_pourcentage: "",
      tsc_montant: "",
      modalites_paiement: "",
    },
    duree: { nombre_ans: "", date_debut: "", date_fin: "" },
    depot_garantie: { montant: "", calcul: "" },
  },
  DEMANDE_INSCRIPTION_TP: {
    identification: {
      raison_sociale: "",
      lieu_activite: "",
      domicile_fiscal: "",
      activite: "",
      ice: "",
      telephone: "",
      email: "",
    },
    objet_demande: { creation_personne: "", autre: "" },
  },
  DECLARATION_EXISTENCE: {
    contribuable: {
      raison_sociale: "",
      ice: "",
      forme_juridique: "",
      adresse_siege: "",
      email: "",
      telephone: "",
    },
    regime_imposition: { is_regime: "", tva_regime: "" },
    dirigeants: {
      dirigeant1_nom: "",
      dirigeant1_cin: "",
      dirigeant1_qualite: "",
    },
  },
  DEMANDE_INSCRIPTION_ADHESION: {
    entreprise: { raison_sociale: "", activites: "" },
    associes_gerants: { associe1_nom: "", associe1_cin: "", associe1_email: "" },
    contact: { email: "", telephone: "" },
  },
  STATUTS: {
    societe: { nom: "", forme: "", adresse: "", activite: "" },
    capital: { montant: "", devise: "DH" },
    parts: { nombre: "", valeur: "" },
    gerant: { nom: "", prenom: "", nationalite: "", cin: "" },
    dates: { lieu: "", date: "" },
  },
  REGISTRE_COMMERCE: {
    societe: { nom: "", forme: "", adresse: "", activite: "", ice: "" },
    capital: { montant: "", devise: "DH" },
    rc: { numero: "", ville: "" },
    gerant: { nom: "", prenom: "", cin: "" },
    cnss: { numero: "" },
    dates: { immatriculation: "" },
  },
};

function flattenVariableKeys(obj, prefix = "") {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}_${k}` : k;
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...flattenVariableKeys(v, key));
    } else {
      keys.push({
        variable_key: key.replace(/[^a-z0-9_]/gi, "_").toLowerCase(),
        label: key.replace(/_/g, " "),
        example_value: v != null ? String(v) : "",
      });
    }
  }
  return keys;
}

async function deleteExistingTemplate(slug) {
  const { data: existing } = await supabase
    .from("document_templates")
    .select("id")
    .eq("organization_id", ORG_ID)
    .eq("slug", slug)
    .maybeSingle();

  if (!existing?.id) return;

  await supabase
    .from("template_variable_definitions")
    .delete()
    .eq("template_id", existing.id);

  await supabase.from("document_templates").delete().eq("id", existing.id);
}

// ============================================
// FONCTION PRINCIPALE
// ============================================

async function uploadAllTemplates() {
  console.log("\n╔════════════════════════════════════════════════════════════╗");
  console.log("║   🚀 UPLOAD DE TOUS LES TEMPLATES DOCUMENTS              ║");
  console.log("║   8 templates → Supabase                                 ║");
  console.log("╚════════════════════════════════════════════════════════════╝\n");
  console.log(`   Organisation: ${ORG_ID}`);
  console.log(`   Dossier: ${TEMPLATES_DIR}\n`);

  let successCount = 0;
  let errorCount = 0;
  const uploadResults = [];

  for (let index = 0; index < ALL_TEMPLATES.length; index++) {
    const template = ALL_TEMPLATES[index];
    const progress = `[${index + 1}/${ALL_TEMPLATES.length}]`;

    try {
      const filePath = path.join(TEMPLATES_DIR, template.filename);

      if (!fs.existsSync(filePath)) {
        throw new Error(
          `Fichier non trouvé: ${filePath} — exécutez npm run templates:create ou npm run templates:init`
        );
      }

      const fileBuffer = fs.readFileSync(filePath);
      const maxBytes = 5 * 1024 * 1024;
      if (fileBuffer.length > maxBytes) {
        throw new Error(
          `Fichier > 5 Mo (${(fileBuffer.length / 1024 / 1024).toFixed(2)} Mo)`
        );
      }

      const fileSize = (fileBuffer.length / 1024).toFixed(2);
      process.stdout.write(`${progress} ⏳ ${template.name} (${fileSize}KB)...`);

      await deleteExistingTemplate(template.slug);

      const variablesSchema = ALL_VARIABLES[template.key] || {};

      const { data: inserted, error: insertError } = await supabase
        .from("document_templates")
        .insert({
          organization_id: ORG_ID,
          slug: template.slug,
          file_name: template.filename,
          title: template.name,
          file_extension: "docx",
          file_data: fileBuffer,
          mime_type:
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          operation_type: template.operationType,
          document_type: template.documentType,
          document_sub_type: template.documentSubType ?? null,
          requirement_status: template.requirementStatus ?? "Conditionnel",
          legal_forms: template.legalForms ?? [],
          status: template.status ?? "active",
          notes: template.description,
          metadata: {
            template_key: template.key,
            category: template.category,
            description: template.description,
            is_dgi_official: template.isDGI,
            sections: template.sections,
            variables_schema: variablesSchema,
          },
        })
        .select("id")
        .single();

      if (insertError) throw insertError;

      const flatVars = flattenVariableKeys(variablesSchema);
      if (flatVars.length > 0) {
        const rows = flatVars.map((v, i) => ({
          template_id: inserted.id,
          variable_key: v.variable_key,
          label: v.label,
          description: `Section ${template.sections.join(", ")}`,
          is_required: false,
          example_value: v.example_value || null,
          sort_order: i + 1,
          metadata: { template_key: template.key },
        }));

        const { error: varError } = await supabase
          .from("template_variable_definitions")
          .insert(rows);

        if (varError) throw varError;
      }

      console.log(` ✅ (${flatVars.length} variables)\n`);
      successCount++;
      uploadResults.push({
        key: template.key,
        name: template.name,
        slug: template.slug,
        status: "SUCCESS",
        size: fileSize,
      });
    } catch (error) {
      console.log(` ❌\n   Erreur: ${error.message}\n`);
      errorCount++;
      uploadResults.push({
        key: template.key,
        name: template.name,
        status: "ERROR",
        error: error.message,
      });
    }
  }

  console.log("\n╔════════════════════════════════════════════════════════════╗");
  console.log("║                    📊 RÉSUMÉ FINAL                         ║");
  console.log("╚════════════════════════════════════════════════════════════╝\n");

  console.log(`✅ Templates uploadés avec succès: ${successCount}/8`);
  console.log(`❌ Erreurs: ${errorCount}/8\n`);

  if (successCount > 0) {
    console.log("Templates uploadés:");
    uploadResults
      .filter((r) => r.status === "SUCCESS")
      .forEach((r) => {
        console.log(`  ✅ ${r.key} → ${r.slug} (${r.size}KB)`);
      });
    console.log();
  }

  if (errorCount > 0) {
    console.log("Templates avec erreurs:");
    uploadResults
      .filter((r) => r.status === "ERROR")
      .forEach((r) => {
        console.log(`  ❌ ${r.key} - ${r.name}`);
        console.log(`     ${r.error}`);
      });
    console.log();
  }

  if (successCount === 8) {
    console.log("🎉 SUCCÈS! Tous les 8 templates sont prêts à l'emploi!\n");
    console.log("Prochaines étapes:");
    console.log("  1. Aller à http://localhost:3000/admin/templates");
    console.log("  2. Sélectionner un template");
    console.log("  3. Remplir le formulaire");
    console.log("  4. Générer et télécharger le document\n");
    process.exit(0);
  }

  console.log("⚠️  Certains templates n'ont pas pu être uploadés.\n");
  console.log("Vérifiez:");
  console.log(`  - Les fichiers .docx existent dans ${TEMPLATES_DIR}`);
  console.log("  - npm run templates:create && npm run templates:init");
  console.log("  - Les variables d'env Supabase sont configurées (.env.local)");
  console.log("  - Le schéma supabase/001_document_templates_schema.sql est exécuté\n");
  process.exit(1);
}

uploadAllTemplates().catch((error) => {
  console.error("\n❌ Erreur fatale:", error.message);
  console.error(error);
  process.exit(1);
});
