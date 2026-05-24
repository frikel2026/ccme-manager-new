import { PublicFooter, PublicNavbar } from "@/components/layout/PublicNavbar";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-full min-w-0 flex-col overflow-x-hidden bg-[var(--ccme-surface)]">
      <PublicNavbar />
      <main className="flex w-full min-w-0 flex-1 flex-col scroll-pt-16">
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}
