import { ClerkProvider } from "@clerk/nextjs";
import type { ReactNode } from "react";
import { Sidebar } from "@/src/components/layout/Sidebar";
import { ToastProvider } from "@/src/components/ui/Toast";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider>
      <ToastProvider>
        <div className="flex min-h-screen bg-background text-foreground">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <main className="flex-1 overflow-auto p-4 sm:p-6">{children}</main>
          </div>
        </div>
      </ToastProvider>
    </ClerkProvider>
  );
}
