import { ErpModuleHub } from "@/components/erp";

export default function OfficeChangePage() {
  return (
    <ErpModuleHub
      title="Office de change"
      description="Opérations de change, cours BAM et suivi des positions devises."
      status="soon"
      quickLinks={[
        { href: "/admin/tresorerie", label: "Trésorerie" },
        { href: "/admin/facturation/paiements", label: "Paiements" },
      ]}
      features={[
        { title: "Cours de change", description: "BAM et banques — temps réel", status: "soon" },
        { title: "Opérations achat/vente", description: "Journal des changes", status: "soon" },
        { title: "Comptabilisation", description: "Écarts de conversion", status: "soon" },
      ]}
      relatedModules={[
        { href: "/admin/tresorerie", label: "Trésorerie" },
        { href: "/admin/comptabilite", label: "Comptabilité" },
      ]}
    />
  );
}
