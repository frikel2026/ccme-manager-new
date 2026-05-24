import { PublicServicePage } from "@/components/templates/PublicServicePage";
import { ServiceCard } from "@/components/ui/ServiceCard";
import { modificationPages } from "@/lib/content/public-pages";
import { MODIFICATION_DEFINITIONS } from "@/lib/modification-entreprise/catalog";

export default function ModificationEntreprisePage() {
  const content = modificationPages.index;
  return (
    <PublicServicePage {...content}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MODIFICATION_DEFINITIONS.map(({ slug }) => {
          const page = modificationPages[slug];
          if (!page) return null;
          return (
            <ServiceCard
              key={slug}
              title={page.title}
              description={page.description}
              href={`/modification-entreprise/${slug}`}
            />
          );
        })}
      </div>
    </PublicServicePage>
  );
}
