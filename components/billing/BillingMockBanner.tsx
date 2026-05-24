export function BillingMockBanner({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="mb-4 rounded-[var(--radius-md)] border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-[12px] text-amber-900">
      Mode démo — exécutez <code className="font-mono text-[11px]">npm run db:activate-billing</code> pour activer
      les tables Supabase.
    </div>
  );
}
