import { PublicServicePage } from "@/components/templates/PublicServicePage";
import { mockBlogPosts } from "@/lib/mock/data";

export default function BlogPage() {
  return (
    <PublicServicePage
      title="Blog"
      description="Actualités juridiques, fiscales et comptables pour les entreprises marocaines."
      features={[
        "Veille réglementaire",
        "Guides pratiques",
        "Conseils d'experts CCME",
      ]}
    >
      <div className="space-y-4">
        {mockBlogPosts.map((post) => (
          <article
            key={post.id}
            className="rounded-xl border border-[var(--ccme-border)] bg-white p-6 shadow-sm"
          >
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--ccme-accent)]">
              {post.category} — {post.date}
            </p>
            <h2 className="mt-2 text-lg font-semibold text-[var(--ccme-primary)]">
              {post.title}
            </h2>
            <p className="mt-2 text-sm text-[var(--ccme-muted)]">{post.excerpt}</p>
          </article>
        ))}
      </div>
    </PublicServicePage>
  );
}
