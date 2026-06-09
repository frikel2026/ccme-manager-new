"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar/sidebar";
import { SidebarProvider, useSidebarContext } from "@/components/layout/sidebar/sidebar-context";
import { AdminTopbar } from "@/components/layout/AdminTopbar";
import { PageTransition } from "@/components/motion/PageTransition";
import { CopilotProvider } from "@/components/ai/copilot-context";

// Both panels are only visible after explicit user interaction, so we defer
// their modules (and their framer-motion + mock-data dependencies) until the
// first time they open. ssr:false is fine — neither is on the critical path.
const CommandPalette = dynamic(
  () => import("@/components/layout/sidebar/command-palette").then((m) => ({ default: m.CommandPalette })),
  { ssr: false }
);
const MobileSidebarDrawer = dynamic(
  () => import("@/components/layout/sidebar/mobile-sidebar").then((m) => ({ default: m.MobileSidebarDrawer })),
  { ssr: false }
);
const CopilotDrawer = dynamic(
  () => import("@/components/ai/CopilotDrawer").then((m) => ({ default: m.CopilotDrawer })),
  { ssr: false }
);

type AdminLayoutShellProps = {
  children: React.ReactNode;
  staffRole?: string;
};

function CommandPaletteSlot() {
  const { commandOpen } = useSidebarContext();
  if (!commandOpen) return null;
  return <CommandPalette />;
}

function MobileDrawerSlot() {
  const { mobileOpen } = useSidebarContext();
  if (!mobileOpen) return null;
  return <MobileSidebarDrawer />;
}

export function AdminLayoutShell({ children, staffRole = "super_admin" }: AdminLayoutShellProps) {
  const pathname = usePathname();
  const isLogin = pathname === "/admin/login";

  if (isLogin) {
    return <>{children}</>;
  }

  return (
    <CopilotProvider>
    <SidebarProvider role={staffRole}>
      <div className="flex min-h-screen bg-[var(--ccme-midnight)]">
        <div className="hidden md:block">
          <Suspense fallback={null}>
            <Sidebar />
          </Suspense>
        </div>
        <MobileDrawerSlot />
        <div className="flex min-w-0 flex-1 flex-col">
          <AdminTopbar />
          <main className="ccme-main-canvas executive-scroll flex-1 overflow-auto">
            <div className="mx-auto w-full max-w-[var(--content-max-width)]">
              <PageTransition>{children}</PageTransition>
            </div>
          </main>
        </div>
      </div>
      <CommandPaletteSlot />
      <CopilotDrawer />
    </SidebarProvider>
    </CopilotProvider>
  );
}
