import TemplateManager from "@/components/admin/templates/TemplateManager";
import { AdminBreadcrumb } from "@/components/admin/AdminBreadcrumb";
import { requireStaff } from "@/lib/auth/require-staff";

export const metadata = {
  title: "Gestion des modèles | CCME Manager",
  description:
    "Import, variables et génération de documents juridiques (.docx) pour le cabinet CCME.",
};

export default async function AdminTemplatesPage() {
  const session = await requireStaff();

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-6">
      <AdminBreadcrumb
        items={[
          { label: "Back-office", href: "/admin/dashboard" },
          { label: "Actes juridiques", href: "/admin/actes-juridiques" },
          { label: "Gestion des modèles" },
        ]}
      />

      <header className="space-y-2 border-b border-[var(--ccme-border)] pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ccme-primary)] sm:text-3xl">
          Gestion des modèles documentaires
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[var(--ccme-muted)] sm:text-base">
          Importez vos modèles Word (.docx), gérez les variables de fusion et générez
          les actes pour vos dossiers de création et modification d&apos;entreprise.
          Accès réservé au personnel CCME ({session.role}).
        </p>
      </header>

      <TemplateManager organizationId={session.organizationId} />
    </div>
  );
}
