import { PublicServicePage } from "@/components/templates/PublicServicePage";

export default function Page() {
  return (
    <PublicServicePage
      title="Facturation"
      description="Émission, suivi et archivage de vos factures professionnelles."
      features={[
        "Modèles personnalisables",
        "Suivi des paiements",
        "Export comptable",
      ]}
    />
  );
}
