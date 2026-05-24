export default function ClientLoading() {
  return (
    <div className="space-y-4 px-4 py-8">
      <div className="billing-skeleton h-8 w-40 rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="billing-skeleton h-24 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
