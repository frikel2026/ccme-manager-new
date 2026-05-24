import { DocumentsLibraryView } from "@/components/ged/DocumentsLibraryView";
import { loadGedDocuments } from "@/lib/ged/data";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const { connection, documents, error } = await loadGedDocuments();

  return (
    <DocumentsLibraryView
      connection={connection}
      documents={documents}
      loadError={error}
    />
  );
}
