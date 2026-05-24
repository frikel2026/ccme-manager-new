import { ErpModuleHub } from "@/components/erp";

export default function RasPage() {
  return (
    <ErpModuleHub
      title="RAS — Retenue à la source"
      description="Gestion des retenues à la source, certificats et déclarations mensuelles."
      status="beta"
      quickLinks={[
        { href: "/admin/obligations/liste?category=fiscale", label: "Obligations RAS" },
        { href: "/admin/facturation/factures", label: "Factures fournisseurs" },
        { href: "/admin/comptabilite/reporting", label: "Reporting fiscal" },
      ]}
      features={[
        { title: "Suivi retenues", description: "Par tiers et nature", status: "beta" },
        { title: "Certificats RAS", description: "Édition PDF conforme", status: "soon" },
        { title: "Lien facturation", description: "RAS sur paiements", status: "soon" },
      ]}
      relatedModules={[
        { href: "/admin/facturation", label: "Facturation" },
        { href: "/admin/obligations", label: "Conformité" },
      ]}
    />
  );
}
