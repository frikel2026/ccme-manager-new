"use client";

import { Menu, X } from "lucide-react";
import { useSidebarContext } from "./sidebar-context";

// Kept in its own module (without framer-motion/AnimatePresence) so the
// AdminTopbar can import the trigger without pulling the drawer into the
// initial admin bundle.
export function MobileSidebarTrigger() {
  const { mobileOpen, setMobileOpen } = useSidebarContext();

  return (
    <button
      type="button"
      onClick={() => setMobileOpen(!mobileOpen)}
      className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--ccme-border)] bg-white/80 text-[var(--ccme-primary)] shadow-sm md:hidden"
      aria-label="Menu"
    >
      {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
    </button>
  );
}
