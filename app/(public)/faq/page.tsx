import { PublicServicePage } from "@/components/templates/PublicServicePage";
import { mockFaqItems } from "@/lib/mock/data";

export default function FaqPage() {
  return (
    <PublicServicePage
      title="FAQ"
      description="Réponses aux questions fréquentes sur nos services et CCME Manager."
      features={[
        "Création et modification de sociétés",
        "Comptabilité et fiscalité",
        "Utilisation de la plateforme",
      ]}
    >
      <div className="space-y-4">
        {mockFaqItems.map((item) => (
          <details
            key={item.id}
            className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm"
          >
            <summary className="cursor-pointer font-medium text-[var(--ccme-primary)]">
              {item.question}
            </summary>
            <p className="mt-3 text-sm text-[var(--ccme-muted)]">{item.answer}</p>
          </details>
        ))}
      </div>
    </PublicServicePage>
  );
}
