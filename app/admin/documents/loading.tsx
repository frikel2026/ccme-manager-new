export default function DocumentsLoading() {
  return (
    <div className="space-y-6 px-4 py-8 lg:px-8">
      <div className="billing-skeleton h-8 w-56 rounded-lg" />
      <div className="billing-skeleton h-24 rounded-[var(--radius-lg)]" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="billing-skeleton h-28 rounded-[var(--radius-lg)]" />
        ))}
      </div>
    </div>
  );
}
