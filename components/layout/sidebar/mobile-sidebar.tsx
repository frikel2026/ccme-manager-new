"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Sidebar } from "./sidebar";
import { useSidebarContext } from "./sidebar-context";

export { MobileSidebarTrigger } from "./mobile-sidebar-trigger";

export function MobileSidebarDrawer() {
  const { mobileOpen, setMobileOpen } = useSidebarContext();

  return (
    <AnimatePresence>
      {mobileOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm md:hidden"
            onClick={() => setMobileOpen(false)}
          />
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 400, damping: 35 }}
            className="fixed inset-y-0 left-0 z-50 md:hidden"
          >
            <div className="h-full [&_.sidebar-root]:h-full [&_.sidebar-root]:sticky-none">
              <Sidebar />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/** Legacy horizontal nav — replaced by mobile drawer */
export function AdminMobileNav() {
  return null;
}
