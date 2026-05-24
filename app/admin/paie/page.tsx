import { ErpModuleHub } from "@/components/erp";

export default function PaiePage() {
  return (
    <ErpModuleHub
      title="Paie"
      description="Bulletins de paie, charges sociales et déclarations — lié au module RH et conformité CNSS."
      status="beta"
      quickLinks={[
        { href: "/admin/hr/payroll", label: "Bulletins paie", description: "Simulation et édition" },
        { href: "/admin/obligations/liste?category=sociale", label: "CNSS", description: "Déclarations sociales" },
        { href: "/admin/hr/employees", label: "Employés", description: "Effectifs cabinet" },
      ]}
      features={[
        { title: "Masse salariale", description: "Vue consolidée par période", status: "beta" },
        { title: "Bulletins PDF", description: "Génération et envoi employés", status: "soon" },
        { title: "Liaison comptabilité", description: "Écritures automatiques paie", status: "soon" },
      ]}
      relatedModules={[
        { href: "/admin/hr", label: "RH" },
        { href: "/admin/comptabilite", label: "Comptabilité" },
      ]}
    />
  );
}
