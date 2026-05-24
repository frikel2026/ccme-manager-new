export default function HrAnalyticsLoading() {
  return (
    <div className="space-y-6 px-4 py-8 lg:px-8">
      <div className="billing-skeleton h-7 w-56 rounded-lg" />
      <div className="billing-skeleton h-4 w-96 max-w-full rounded-md" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="billing-skeleton h-80 rounded-xl" />
        <div className="billing-skeleton h-80 rounded-xl" />
      </div>
    </div>
  );
}
