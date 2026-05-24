import { ClerkProvider } from "@clerk/nextjs";
import type { ReactNode } from "react";
import { SidebarPortailClient } from "@/src/components/layout/SidebarPortailClient";

export default function PortailClientLayout({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider>
      <div className="flex min-h-screen bg-[#0a1018] text-[#e8edf5]">
        <SidebarPortailClient />
        <main className="flex-1 overflow-auto p-6">{children}</main>
      </div>
    </ClerkProvider>
  );
}
