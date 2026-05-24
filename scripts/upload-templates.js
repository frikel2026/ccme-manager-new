/**
 * Upload des modèles .docx vers Supabase (document_templates + variables)
 * Usage: npm run upload-templates
 *
 * Prérequis:
 * - .env.local avec SUPABASE_URL (ou NEXT_PUBLIC_SUPABASE_URL) + SUPABASE_SERVICE_ROLE_KEY
 * - Fichiers dans public/templates/
 * - Schéma supabase/999_repair_document_templates.sql exécuté (ou 001 + 002)
 */

const fs = require("fs");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

// Charger .env.local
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

const TEMPLATES_DIR = path.join(process.cwd(), "public", "templates");

/** 6 modèles métier (alignés livraison CCME + public/templates/) */
const TEMPLATES = [
  {
    key: "PROCURATION_SPECIALE",
    slug: "tpl-procuration",
    filename: "procuration.docx",
    category: "Procurations & Mandats",
    name: "Procuration Spéciale",
    description: "Mandat spécial donné à une fiduciaire",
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
    description: "Mise à disposition d'une adresse pour siège social",
    documentType: "demande_administrative",
    operationType: "constitution",
    isDGI: false,
    sections: ["Domiciliataire", "Domicilié", "Contrat"],
    legalForms: ["SARL", "SARL_AU", "SAS", "SA", "FILIALE", "SUCCURSALE"],
    requirementStatus: "Conditionnel",
  },
  {
    key: "CONTRAT_BAIL_COMMERCIAL",
    slug: "tpl-bail-commercial",
    filename: "bail.docx",
    category: "Contrats commerciaux",
    name: "Contrat de Bail Commercial",
    description: "Location d'un local à usage commercial",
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
    description: "Formulaire officiel DGI",
    documentType: "autre",
    operationType: "constitution",
    isDGI: true,
    sections: ["Identification", "Objet de la demande"],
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
    description: "Formulaire officiel DGI",
    documentType: "autre",
    operationType: "constitution",
    isDGI: true,
    sections: ["Contribuable", "Régime", "Dirigeants"],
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
    description: "Formulaire pour obtenir code SIMPL",
    documentType: "demande_adhesion",
    operationType: "constitution",
    isDGI: false,
    sections: ["Entreprise", "Associés", "Contact"],
    legalForms: ["SARL", "SARL_AU", "SAS", "SA"],
    requirementStatus: "Conditionnel",
    status: "to_review",
  },
];

const VARIABLES = {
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
};

/** Aplatit l'objet variables imbriqué en clés snake_case pour template_variable_definitions */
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

  await supabase.from("document_templates").delete().eq("id", existing.id);
}

async function uploadTemplates() {
  console.log("\n🚀 Upload des templates vers Supabase\n");
  console.log(`   Organisation: ${ORG_ID}`);
  console.log(`   Dossier: ${TEMPLATES_DIR}\n`);

  let successCount = 0;
  let errorCount = 0;

  for (const template of TEMPLATES) {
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
        throw new Error(`Fichier > 5 Mo (${(fileBuffer.length / 1024 / 1024).toFixed(2)} Mo)`);
      }

      const fileSizeKb = (fileBuffer.length / 1024).toFixed(2);
      console.log(`⏳ Upload: ${template.name} (${fileSizeKb} Ko)...`);

      await deleteExistingTemplate(template.slug);

      const variablesSchema = VARIABLES[template.key] || {};

      const { error: insertError } = await supabase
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
          metadata: {
            template_key: template.key,
            category: template.category,
            description: template.description,
            is_dgi_official: template.isDGI,
            sections: template.sections,
            document_sub_type: template.documentSubType ?? null,
            requirement_status: template.requirementStatus ?? "Conditionnel",
            legal_forms: template.legalForms ?? [],
            status: template.status ?? "active",
            notes: template.description,
            variables_schema: variablesSchema,
          },
        });

      if (insertError) throw insertError;

      const flatVars = flattenVariableKeys(variablesSchema);
      console.log(`   ✅ ${template.name} → slug ${template.slug} (${flatVars.length} variables stockées dans metadata)\n`);
      successCount++;
    } catch (error) {
      console.error(`   ❌ ${template.name}: ${error.message}\n`);
      errorCount++;
    }
  }

  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log(`✅ ${successCount} template(s) uploadé(s)`);
  console.log(`❌ ${errorCount} erreur(s)`);
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

  process.exit(errorCount === 0 ? 0 : 1);
}

uploadTemplates().catch((error) => {
  console.error("Erreur fatale:", error);
  process.exit(1);
});
