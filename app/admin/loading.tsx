export default function AdminLoading() {
  return (
    <div className="space-y-6 px-4 py-8 lg:px-8">
      <div className="billing-skeleton h-8 w-48 rounded-lg" />
      <div className="billing-skeleton h-4 w-96 max-w-full rounded-md" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="billing-skeleton h-[120px] rounded-[var(--radius-lg)]" />
        ))}
      </div>
      <div className="billing-skeleton h-[320px] rounded-[var(--radius-lg)]" />
    </div>
  );
}
