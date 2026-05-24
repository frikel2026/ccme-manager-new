import Link from "next/link";
import { PortalPage } from "@/components/templates/PortalPage";
import { ErpPageHeader } from "@/components/erp";

/** Coffre-fort — hub léger + lien bibliothèque (évite ErpModuleHub + fonctions serveur) */
export default function CoffreFortPage() {
  return (
    <PortalPage title="Coffre-fort" hideHeader>
      <ErpPageHeader
        title="Coffre-fort documentaire"
        description="Archivage sécurisé et conservation légale — documents confidentiels."
        badge={{ label: "Bêta", tone: "beta" }}
        actions={
          <Link
            href="/admin/documents"
            className="inline-flex h-9 items-center rounded-[var(--radius-md)] bg-[var(--ccme-primary)] px-4 text-[12px] font-semibold text-white"
          >
            Ouvrir la bibliothèque
          </Link>
        }
      />
      <p className="mb-6 text-[13px] text-[var(--ccme-muted)]">
        Les documents confidentiels sont gérés dans la bibliothèque GED avec le flag « confidentiel ».
      </p>
      <Link href="/admin/ged" className="text-[13px] font-semibold text-[var(--ccme-accent)] hover:underline">
        ← Retour au hub GED
      </Link>
    </PortalPage>
  );
}
