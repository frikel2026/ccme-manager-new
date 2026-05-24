import { ErpModuleHub } from "@/components/erp";

export default function TaxesLocalesPage() {
  return (
    <ErpModuleHub
      title="Taxes locales"
      description="Taxes communales, taxes professionnelles et redevances locales — intégrées au centre de conformité Maroc."
      status="beta"
      quickLinks={[
        { href: "/admin/obligations/liste?category=fiscale", label: "Obligations fiscales" },
        { href: "/admin/obligations/dashboard", label: "Tableau conformité" },
        { href: "/admin/calendrier-fiscal", label: "Calendrier fiscal" },
      ]}
      features={[
        { title: "Catalogue obligations", description: "Échéances taxes locales", status: "live" },
        { title: "Calcul automatique", description: "Base imposable et taux", status: "soon" },
        { title: "Télédéclaration", description: "Export et suivi dépôt", status: "soon" },
      ]}
      relatedModules={[{ href: "/admin/obligations", label: "Conformité Maroc" }]}
    />
  );
}
