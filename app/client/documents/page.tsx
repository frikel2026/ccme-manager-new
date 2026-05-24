import { PortalPage } from "@/components/templates/PortalPage";
import { mockDocuments } from "@/lib/mock/data";

export default function Page() {
  return (
    <PortalPage title="Documents" description="Vos documents juridiques, comptables et fiscaux.">
      <div className="space-y-3">
        {mockDocuments.map((doc) => (
          <div key={doc.id} className="flex items-center justify-between rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
            <div>
              <p className="font-medium text-[var(--ccme-primary)]">{doc.name}</p>
              <p className="text-sm text-[var(--ccme-muted)]">{doc.category} — {doc.uploadedAt}</p>
            </div>
            <span className="text-xs text-[var(--ccme-accent)]">PDF</span>
          </div>
        ))}
      </div>
    </PortalPage>
  );
}
