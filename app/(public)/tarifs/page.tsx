import Link from "next/link";
import { PublicServicePage } from "@/components/templates/PublicServicePage";

const plans = [
  {
    name: "Essentiel",
    price: "À partir de 1 500 MAD / mois",
    features: ["Comptabilité de base", "Déclarations fiscales", "Support email"],
  },
  {
    name: "Pro",
    price: "À partir de 3 500 MAD / mois",
    features: ["Comptabilité complète", "Paie & CNSS", "Espace client en ligne"],
  },
  {
    name: "Cabinet",
    price: "Sur devis",
    features: ["Actes juridiques", "Accompagnement dédié", "Reporting personnalisé"],
  },
];

export default function TarifsPage() {
  return (
    <PublicServicePage
      title="Tarifs"
      description="Formules adaptées à la taille et aux besoins de votre entreprise."
      features={[
        "Transparence des honoraires",
        "Devis personnalisé sur demande",
        "Sans engagement pour la première consultation",
      ]}
    >
      <div className="grid gap-6 sm:grid-cols-3">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className="rounded-xl border border-[var(--ccme-border)] bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-semibold text-[var(--ccme-primary)]">
              {plan.name}
            </h2>
            <p className="mt-2 text-sm font-medium text-[var(--ccme-accent)]">
              {plan.price}
            </p>
            <ul className="mt-4 space-y-2 text-sm text-[var(--ccme-muted)]">
              {plan.features.map((feature) => (
                <li key={feature}>• {feature}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-8 text-sm text-[var(--ccme-muted)]">
        Besoin d&apos;un devis personnalisé ?{" "}
        <Link href="/contact" className="font-medium text-[var(--ccme-accent)] hover:underline">
          Contactez-nous
        </Link>
        .
      </p>
    </PublicServicePage>
  );
}
