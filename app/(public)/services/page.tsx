import { PublicServicePage } from "@/components/templates/PublicServicePage";
import { ServiceCard } from "@/components/ui/ServiceCard";
import { publicServices } from "@/lib/content/public-services";

export default function ServicesPage() {
  return (
    <PublicServicePage
      title="Nos services"
      description="Accompagnement juridique, comptable et fiscal pour les entreprises marocaines — une offre complète pensée par CCME."
      features={[
        "Expertise locale et conformité réglementaire marocaine",
        "Suivi en ligne via CCME Manager",
        "Interlocuteur dédié au sein du cabinet",
      ]}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {publicServices.map((service) => (
          <ServiceCard
            key={service.href}
            title={service.title}
            description={service.description}
            href={service.href}
          />
        ))}
      </div>
    </PublicServicePage>
  );
}
