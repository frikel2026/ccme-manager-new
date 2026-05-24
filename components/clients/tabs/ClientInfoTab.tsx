"use client";

interface Props {
  client: Record<string, unknown>;
  section: "general" | "fiscal" | "legal" | "accounting" | "representative";
}

function Field({ label, value }: { label: string; value: unknown }) {
  const display = value ? String(value) : "—";
  return (
    <div>
      <dt className="text-xs text-[var(--ccme-muted)]">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium">{display}</dd>
    </div>
  );
}

export function ClientInfoTab({ client, section }: Props) {
  if (section === "general") {
    return (
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
          <h3 className="mb-4 text-sm font-semibold">Informations générales</h3>
          <dl className="grid grid-cols-2 gap-4">
            <Field label="Raison sociale" value={client.raison_sociale} />
            <Field label="Nom commercial" value={client.trade_name} />
            <Field label="Code client" value={client.client_code} />
            <Field label="Forme juridique" value={client.forme_juridique} />
            <Field label="Activité" value={client.activite} />
            <Field label="Statut" value={client.statut_client} />
            <Field label="Personne physique" value={client.is_individual ? "Oui" : "Non"} />
          </dl>
        </div>

        <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
          <h3 className="mb-4 text-sm font-semibold">Coordonnées</h3>
          <dl className="grid grid-cols-2 gap-4">
            <Field label="Adresse" value={client.adresse} />
            <Field label="Ville" value={client.ville} />
            <Field label="Code postal" value={client.postal_code} />
            <Field label="Pays" value={client.country} />
            <Field label="Téléphone" value={client.telephone} />
            <Field label="WhatsApp" value={client.whatsapp} />
            <Field label="Email" value={client.email} />
            <Field label="Fax" value={client.fax} />
            <Field label="Site web" value={client.website} />
          </dl>
        </div>

        <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
          <h3 className="mb-4 text-sm font-semibold">Import</h3>
          <dl className="grid grid-cols-2 gap-4">
            <Field label="Importé le" value={client.imported_at ? new Date(String(client.imported_at)).toLocaleDateString("fr-MA") : null} />
            <Field label="Fichier source" value={client.source_file_name} />
          </dl>
        </div>
      </div>
    );
  }

  if (section === "legal") {
    return (
      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
        <h3 className="mb-4 text-sm font-semibold">Identifiants légaux</h3>
        <dl className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <Field label="ICE" value={client.ice} />
          <Field label="IF (Identifiant fiscal)" value={client.if_fiscal} />
          <Field label="RC" value={client.rc} />
          <Field label="Ville RC" value={client.rc_city} />
          <Field label="Taxe professionnelle (ex-Patente)" value={client.tp} />
          <Field label="CNSS" value={client.cnss} />
          <Field label="ANAPEC" value={client.anapec_number} />
          <Field label="Date de création" value={client.incorporation_date} />
          <Field label="Début exercice fiscal" value={client.fiscal_year_start} />
          <Field label="Fin exercice fiscal" value={client.fiscal_year_end} />
        </dl>
      </div>
    );
  }

  if (section === "accounting") {
    return (
      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
        <h3 className="mb-4 text-sm font-semibold">Comptabilité</h3>
        <dl className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <Field label="Logiciel comptable" value={client.accounting_software} />
          <Field label="Plan comptable" value={client.chart_of_accounts_type} />
          <Field label="Fréquence comptable" value={client.accounting_frequency} />
          <Field label="Méthode collecte" value={client.document_collection_method} />
          <Field label="Début comptabilité" value={client.accounting_start_date} />
        </dl>
      </div>
    );
  }

  if (section === "representative") {
    return (
      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
        <h3 className="mb-4 text-sm font-semibold">Représentant légal</h3>
        <dl className="grid grid-cols-2 gap-4">
          <Field label="Nom du gérant" value={client.gerant} />
          <Field label="CIN" value={client.legal_representative_cin} />
          <Field label="Téléphone" value={client.legal_representative_phone} />
          <Field label="Email" value={client.legal_representative_email} />
        </dl>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
        <h3 className="mb-4 text-sm font-semibold">Configuration fiscale</h3>
        <dl className="grid grid-cols-2 gap-4">
          <Field label="Régime fiscal" value={client.regime_fiscal} />
          <Field label="Régime TVA" value={client.regime_tva} />
          <Field label="Périodicité TVA" value={client.periodicite_tva} />
          <Field label="Régime IR" value={client.income_tax_regime} />
          <Field label="Régime IS" value={client.corporate_tax_regime} />
          <Field label="Régime bilan" value={client.balance_sheet_regime} />
          <Field label="Clôture exercice" value={client.cloture_exercice} />
        </dl>
      </div>
    </div>
  );
}
