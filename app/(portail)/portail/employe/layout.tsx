import { ClerkProvider } from "@clerk/nextjs";
import type { ReactNode } from "react";
import { SidebarPortailEmploye } from "@/src/components/layout/SidebarPortailEmploye";

export default function PortailEmployeLayout({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider>
      <div className="flex min-h-screen bg-[#0a1018] text-[#e8edf5]">
        <SidebarPortailEmploye />
        <main className="flex-1 overflow-auto p-6">{children}</main>
      </div>
    </ClerkProvider>
  );
}
