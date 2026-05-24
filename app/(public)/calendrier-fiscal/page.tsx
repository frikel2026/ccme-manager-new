import { PublicServicePage } from "@/components/templates/PublicServicePage";

export default function Page() {
  return (
    <PublicServicePage
      title="Calendrier fiscal"
      description="Visualisez et anticipez toutes vos échéances fiscales et sociales."
      features={[
        "TVA, IS, IR et CNSS",
        "Alertes personnalisées",
        "Vue mensuelle et annuelle",
      ]}
    />
  );
}
