import { ErpModuleHub } from "@/components/erp";

export default function TresoreriePage() {
  return (
    <ErpModuleHub
      title="Trésorerie"
      description="Suivi des encaissements, décaissements et position de cash — connecté à la facturation."
      status="beta"
      kpis={[
        { label: "Encaissements mois", value: "186 400 MAD", trend: { value: 8, label: "vs M-1" } },
        { label: "Impayés", value: "24 500 MAD", trend: { value: -3, label: "vs M-1" } },
        { label: "Solde prévisionnel", value: "412 000 MAD" },
      ]}
      quickLinks={[
        { href: "/admin/facturation/paiements", label: "Paiements", description: "Encaissements clients" },
        { href: "/admin/facturation/cheques-lcn", label: "Chèques & LCN", description: "Effets de commerce" },
        { href: "/admin/facturation/reporting", label: "Reporting", description: "Graphiques trésorerie" },
        { href: "/admin/facturation/achats-depenses", label: "Sorties", description: "Achats & dépenses" },
      ]}
      features={[
        { title: "Cash flow", description: "Graphiques encaissements / sorties", status: "live" },
        { title: "Rapprochement bancaire", description: "Import relevés et lettrage", status: "soon" },
        { title: "Prévisions", description: "Scénarios 30/60/90 jours", status: "soon" },
      ]}
      relatedModules={[
        { href: "/admin/facturation", label: "Facturation" },
        { href: "/admin/comptabilite", label: "Comptabilité" },
      ]}
    />
  );
}
