import { PublicServicePage } from "@/components/templates/PublicServicePage";
import { ModificationStartCTA } from "@/components/modification-entreprise/ModificationStartCTA";
import { modificationPages } from "@/lib/content/public-pages";

export default function Page() {
  return (
    <PublicServicePage {...modificationPages["mise-a-jour-statuts"]}>
      <ModificationStartCTA slug="mise-a-jour-statuts" />
    </PublicServicePage>
  );
}
