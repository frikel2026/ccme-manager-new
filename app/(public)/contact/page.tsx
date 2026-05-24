import { PublicServicePage } from "@/components/templates/PublicServicePage";
import { siteContact } from "@/lib/site-config";

export default function ContactPage() {
  return (
    <PublicServicePage
      title="Contact"
      description="Prenez contact avec le cabinet CCME pour un accompagnement sur mesure."
      features={[
        "Premier rendez-vous gratuit",
        "Réponse sous 24 heures ouvrées",
        "Accompagnement personnalisé",
      ]}
    >
      <div className="max-w-lg rounded-xl border border-[var(--ccme-border)] bg-white p-6 shadow-sm">
        <dl className="space-y-4 text-sm">
          <div>
            <dt className="font-medium text-[var(--ccme-primary)]">Cabinet</dt>
            <dd className="text-[var(--ccme-muted)]">{siteContact.cabinet}</dd>
          </div>
          <div>
            <dt className="font-medium text-[var(--ccme-primary)]">Email</dt>
            <dd className="text-[var(--ccme-muted)]">{siteContact.email}</dd>
          </div>
          <div>
            <dt className="font-medium text-[var(--ccme-primary)]">Téléphone</dt>
            <dd className="space-y-1 text-[var(--ccme-muted)]">
              {siteContact.phones.map((phone) => (
                <p key={phone}>{phone}</p>
              ))}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-[var(--ccme-primary)]">Ville</dt>
            <dd className="text-[var(--ccme-muted)]">{siteContact.city}</dd>
          </div>
        </dl>
      </div>
    </PublicServicePage>
  );
}
