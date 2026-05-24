export default function BillingLoading() {
  return (
    <div className="space-y-6 px-4 py-8 lg:px-8">
      <div className="billing-skeleton h-7 w-48 rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="billing-skeleton h-[110px] rounded-[var(--radius-lg)]" />
        ))}
      </div>
      <div className="billing-skeleton h-[360px] rounded-[var(--radius-lg)]" />
    </div>
  );
}
