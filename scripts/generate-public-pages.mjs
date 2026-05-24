import fs from "fs";
import path from "path";

const creation = ["sarl", "sarl-au", "sas", "sa", "filiale", "succursale"];
for (const slug of creation) {
  const dir = path.join("app", "(public)", "creation-entreprise", slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, "page.tsx"),
    `import { PublicServicePage } from "@/components/templates/PublicServicePage";
import { creationPages } from "@/lib/content/public-pages";

export default function Page() {
  return <PublicServicePage {...creationPages["${slug}"]} />;
}
`
  );
}

const modification = [
  "changement-gerant",
  "transfert-siege",
  "changement-activite",
  "changement-denomination",
  "augmentation-capital",
  "cession-parts",
  "dissolution",
  "liquidation",
];
for (const slug of modification) {
  const dir = path.join("app", "(public)", "modification-entreprise", slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, "page.tsx"),
    `import { PublicServicePage } from "@/components/templates/PublicServicePage";
import { modificationPages } from "@/lib/content/public-pages";

export default function Page() {
  return <PublicServicePage {...modificationPages["${slug}"]} />;
}
`
  );
}

const standalone = {
  "depot-marque": {
    title: "Dépôt de marque",
    desc: "Protection et enregistrement de votre marque commerciale auprès de l'OMPIC.",
    features: [
      "Recherche d'antériorité",
      "Dépôt de marque nationale",
      "Suivi du certificat",
    ],
  },
  facturation: {
    title: "Facturation",
    desc: "Émission, suivi et archivage de vos factures professionnelles.",
    features: [
      "Modèles personnalisables",
      "Suivi des paiements",
      "Export comptable",
    ],
  },
  "calendrier-fiscal": {
    title: "Calendrier fiscal",
    desc: "Visualisez et anticipez toutes vos échéances fiscales et sociales.",
    features: ["TVA, IS, IR et CNSS", "Alertes personnalisées", "Vue mensuelle et annuelle"],
  },
  "coffre-fort": {
    title: "Coffre-fort numérique",
    desc: "Archivage sécurisé de vos documents juridiques, comptables et fiscaux.",
    features: ["Stockage chiffré", "Organisation par dossier", "Accès contrôlé"],
  },
  "comptabilite-en-ligne": {
    title: "Comptabilité en ligne",
    desc: "Externalisation et suivi de votre comptabilité via CCME Manager.",
    features: ["Saisie et contrôle", "États financiers", "Reporting mensuel"],
  },
  "redaction-contrats-ia": {
    title: "Rédaction de contrats",
    desc: "Assistance à la rédaction de contrats commerciaux et juridiques.",
    features: [
      "Modèles adaptés au droit marocain",
      "Relecture par un juriste",
      "Versioning des documents",
    ],
  },
};

for (const [slug, data] of Object.entries(standalone)) {
  const dir = path.join("app", "(public)", slug);
  fs.mkdirSync(dir, { recursive: true });
  const features = data.features.map((f) => `        "${f}",`).join("\n");
  fs.writeFileSync(
    path.join(dir, "page.tsx"),
    `import { PublicServicePage } from "@/components/templates/PublicServicePage";

export default function Page() {
  return (
    <PublicServicePage
      title="${data.title}"
      description="${data.desc}"
      features={[
${features}
      ]}
    />
  );
}
`
  );
}

console.log("Done");
