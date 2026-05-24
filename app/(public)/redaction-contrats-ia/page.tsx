import { PublicServicePage } from "@/components/templates/PublicServicePage";

export default function Page() {
  return (
    <PublicServicePage
      title="Rédaction de contrats"
      description="Assistance à la rédaction de contrats commerciaux et juridiques."
      features={[
        "Modèles adaptés au droit marocain",
        "Relecture par un juriste",
        "Versioning des documents",
      ]}
    />
  );
}
