"use client";

import Link from "next/link";
import { FolderOpen, ScanLine, Vault, FileText } from "lucide-react";
import { PortalPage } from "@/components/templates/PortalPage";
import { ErpPageHeader } from "@/components/erp";
import { ExecutiveCard } from "@/components/ui/ExecutiveCard";

const QUICK_LINKS = [
  { href: "/admin/documents", label: "Bibliothèque", description: "Tous les documents", icon: FolderOpen },
  { href: "/admin/coffre-fort", label: "Coffre-fort", description: "Archivage sécurisé", icon: Vault },
  { href: "/admin/documents?focus=ocr", label: "OCR IA", description: "Extraction métadonnées", icon: ScanLine },
  { href: "/admin/templates", label: "Génération IA", description: "Modèles et actes", icon: FileText },
];

const FEATURES = [
  { title: "Indexation documentaire", description: "Classement par client et dossier", status: "live" as const },
  { title: "OCR IA", description: "Extraction automatique des champs", status: "beta" as const },
  { title: "Coffre-fort chiffré", description: "Conservation légale 10 ans", status: "soon" as const },
  { title: "Liens inter-modules", description: "Facturation, juridique, compta, obligations", status: "beta" as const },
];

export function GedHubView() {
  return (
    <PortalPage title="GED" hideHeader>
      <ErpPageHeader
        title="GED — Gestion documentaire"
        description="Centralisation des documents clients, OCR intelligent et archivage sécurisé."
        badge={{ label: "Bêta", tone: "beta" }}
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <ExecutiveCard label="Documents indexés" value="128" />
        <ExecutiveCard label="OCR traités" value="42" sub="Ce mois" />
        <ExecutiveCard label="Espace coffre-fort" value="2.4 Go" />
      </div>

      <section className="mb-8">
        <h3 className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">
          Accès rapide
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {QUICK_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className="flex items-center gap-4 rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-white p-4 shadow-sm transition hover:shadow-md"
              >
                <Icon className="h-6 w-6 text-[var(--ccme-accent)]" strokeWidth={1.5} />
                <div>
                  <p className="font-semibold text-[var(--ccme-primary)]">{link.label}</p>
                  <p className="text-[12px] text-[var(--ccme-muted)]">{link.description}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        {FEATURES.map((f) => (
          <div
            key={f.title}
            className="rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-white p-4 shadow-sm"
          >
            <p className="font-semibold text-[var(--ccme-primary)]">{f.title}</p>
            <p className="mt-1 text-[12px] text-[var(--ccme-muted)]">{f.description}</p>
          </div>
        ))}
      </section>

      <section className="mt-8 rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-[var(--ccme-surface)]/50 p-5">
        <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">
          Modules liés
        </h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            { href: "/admin/dossiers", label: "Dossiers" },
            { href: "/admin/comptabilite/documents", label: "Comptabilité" },
            { href: "/admin/actes-juridiques", label: "Juridique" },
            { href: "/admin/facturation/factures", label: "Factures" },
            { href: "/admin/obligations", label: "Obligations" },
          ].map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className="rounded-full border border-[var(--ccme-border)] bg-white px-3 py-1.5 text-[11px] font-medium hover:border-[var(--ccme-accent)]/40"
            >
              {m.label}
            </Link>
          ))}
        </div>
      </section>
    </PortalPage>
  );
}
