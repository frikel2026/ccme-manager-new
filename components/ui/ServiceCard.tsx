import Link from "next/link";

type ServiceCardProps = {
  title: string;
  description: string;
  href: string;
};

export function ServiceCard({ title, description, href }: ServiceCardProps) {
  return (
    <Link
      href={href}
      className="group flex flex-col rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-white p-6 shadow-[var(--shadow-card)] transition-all duration-200 hover:border-[var(--ccme-accent)]/30 hover:shadow-[var(--shadow-executive)] hover:-translate-y-0.5"
    >
      <h3 className="text-[14px] font-semibold text-[var(--ccme-primary)] group-hover:text-[var(--ccme-accent)] transition-colors">
        {title}
      </h3>
      <p className="mt-2 flex-1 text-[12.5px] leading-relaxed text-[var(--ccme-muted)]">
        {description}
      </p>
      <span className="mt-4 text-[12px] font-semibold text-[var(--ccme-accent)] opacity-70 transition-opacity group-hover:opacity-100">
        En savoir plus →
      </span>
    </Link>
  );
}
