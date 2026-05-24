export default function PublicLoading() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <div className="billing-skeleton h-10 w-64 rounded-lg" />
      <div className="mt-4 billing-skeleton h-4 w-96 max-w-full rounded-md" />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="billing-skeleton h-32 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
