export const inputClass =
  "mt-1.5 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2.5 text-sm text-[var(--ccme-primary)] outline-none focus:border-[var(--ccme-accent)] focus:ring-2 focus:ring-[var(--ccme-accent)]/30";

export const inputErrorClass =
  "mt-1.5 w-full rounded-lg border border-red-400 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-red-400/30";

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs text-red-600">{message}</p>;
}

export function WarningsBanner({ warnings }: { warnings: Record<string, string> }) {
  const entries = Object.values(warnings).filter(Boolean);
  if (entries.length === 0) return null;
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p className="font-semibold">Points d&apos;attention</p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {entries.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
    </div>
  );
}

export function FormWarnings({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p className="font-semibold">Avertissements</p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {items.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
    </div>
  );
}
