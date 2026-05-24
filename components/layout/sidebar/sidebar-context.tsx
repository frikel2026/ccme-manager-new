"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useSidebar, type SidebarState } from "@/hooks/use-sidebar";

const SidebarContext = createContext<SidebarState | null>(null);

export function SidebarProvider({
  children,
  role = "super_admin",
}: {
  children: ReactNode;
  role?: string;
}) {
  const value = useSidebar(role);
  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
}

export function useSidebarContext(): SidebarState {
  const ctx = useContext(SidebarContext);
  if (!ctx) throw new Error("useSidebarContext must be used within SidebarProvider");
  return ctx;
}
