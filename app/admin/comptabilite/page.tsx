import Link from "next/link";
import { PortalPage } from "@/components/templates/PortalPage";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

async function loadSummary() {
  if (!isSupabaseAdminConfigured()) {
    return { requests: 0, dossiers: 0, source: "mock" as const };
  }
  const admin = createAdminClient();
  const [r, d] = await Promise.all([
    admin.from("accounting_requests").select("id", { count: "exact", head: true }).eq("status", "new"),
    admin.from("accounting_dossiers").select("id", { count: "exact", head: true }).eq("status", "active"),
  ]);
  return { requests: r.count ?? 0, dossiers: d.count ?? 0, source: "supabase" as const };
}

export default async function Page() {
  const { requests, dossiers, source } = await loadSummary();

  const cards = [
    { label: "Nouvelles demandes",    value: requests, href: "/admin/comptabilite/demandes",  accent: "bg-amber-100 text-amber-800" },
    { label: "Dossiers actifs",       value: dossiers, href: "/admin/comptabilite/dossiers",  accent: "bg-sky-100 text-sky-800" },
  ];

  const links = [
    { href: "/admin/comptabilite/demandes",  label: "Demandes reçues",         desc: "Consulter et convertir les demandes publiques." },
    { href: "/admin/comptabilite/dossiers",  label: "Dossiers comptables",     desc: "Suivre les dossiers actifs, tâches et documents." },
    { href: "/admin/comptabilite/documents", label: "Documents à recevoir",    desc: "Suivi des pièces manquantes par période." },
    { href: "/admin/comptabilite/reporting", label: "Reporting",               desc: "Générer et envoyer les rapports mensuels." },
  ];

  return (
    <PortalPage title="Comptabilité en ligne" description="Gestion du service comptable externalisé.">
      {source === "mock" && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Supabase non configuré. Appliquez{" "}
          <code>supabase/999_activate_online_accounting.sql</code>.
        </div>
      )}

      {/* KPI */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="flex flex-col gap-1 rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm hover:shadow"
          >
            <span className={`self-start rounded-full px-2.5 py-1 text-xs font-semibold ${c.accent}`}>
              {c.value}
            </span>
            <span className="text-sm font-medium text-[var(--ccme-primary)]">{c.label}</span>
          </Link>
        ))}
      </div>

      {/* Navigation rapide */}
      <div className="grid gap-4 sm:grid-cols-2">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm hover:shadow"
          >
            <p className="font-semibold text-[var(--ccme-primary)]">{l.label}</p>
            <p className="mt-1 text-sm text-[var(--ccme-muted)]">{l.desc}</p>
          </Link>
        ))}
      </div>
    </PortalPage>
  );
}
