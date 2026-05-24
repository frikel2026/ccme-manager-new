import { PublicServicePage } from "@/components/templates/PublicServicePage";

export default function Page() {
  return (
    <PublicServicePage
      title="Dépôt de marque"
      description="Protection et enregistrement de votre marque commerciale auprès de l'OMPIC."
      features={[
        "Recherche d'antériorité",
        "Dépôt de marque nationale",
        "Suivi du certificat",
      ]}
    />
  );
}
