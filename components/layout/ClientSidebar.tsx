"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clientNavItems } from "@/lib/navigation/client-nav";

export function ClientSidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-[var(--ccme-border)] bg-white">
      <div className="border-b border-[var(--ccme-border)] px-5 py-5">
        <Link href="/client/dashboard" className="block">
          <span className="text-sm font-bold uppercase tracking-wider text-[var(--ccme-accent)]">
            CCME
          </span>
          <span className="mt-0.5 block text-sm text-[var(--ccme-muted)]">
            Espace client
          </span>
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {clientNavItems.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[var(--ccme-primary)]/10 text-[var(--ccme-primary)]"
                      : "text-[var(--ccme-muted)] hover:bg-[var(--ccme-surface)] hover:text-[var(--ccme-primary)]"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="border-t border-[var(--ccme-border)] px-5 py-4">
        <Link
          href="/"
          className="text-xs text-[var(--ccme-muted)] hover:text-[var(--ccme-primary)]"
        >
          ← Retour au site public
        </Link>
      </div>
    </aside>
  );
}

export function ClientMobileNav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-[var(--ccme-border)] bg-white px-3 py-2 md:hidden">
      {clientNavItems.slice(0, 6).map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium ${
            pathname.startsWith(item.href)
              ? "bg-[var(--ccme-primary)]/10 text-[var(--ccme-primary)]"
              : "text-[var(--ccme-muted)]"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
