"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { APP_BRAND_LINE, APP_NAME, APP_TAGLINE } from "@/lib/constants";
import { siteContact } from "@/lib/site-config";
import { publicFooterNav, publicMainNav } from "@/lib/navigation/public-nav";
import type { NavGroup } from "@/lib/navigation/types";

function NavLink({
  item,
  pathname,
  onNavigate,
}: {
  item: NavGroup;
  pathname: string;
  onNavigate?: () => void;
}) {
  const isActive =
    item.href === "/"
      ? pathname === "/"
      : pathname === item.href || pathname.startsWith(`${item.href}/`);

  if (item.items && item.items.length > 0) {
    return (
      <div className="group relative">
        <Link
          href={item.href}
          onClick={onNavigate}
          className={`inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
            isActive
              ? "bg-[var(--ccme-primary)]/10 text-[var(--ccme-primary)]"
              : "text-[var(--ccme-muted)] hover:text-[var(--ccme-primary)]"
          }`}
        >
          {item.label}
          <span className="text-[10px] opacity-60">▼</span>
        </Link>
        <div className="invisible absolute left-0 top-full z-50 min-w-[220px] rounded-lg border border-[var(--ccme-border)] bg-white py-2 opacity-0 shadow-lg transition-all group-hover:visible group-hover:opacity-100">
          {item.items.map((sub) => (
            <Link
              key={sub.href}
              href={sub.href}
              onClick={onNavigate}
              className="block px-4 py-2 text-sm text-[var(--ccme-muted)] hover:bg-[var(--ccme-surface)] hover:text-[var(--ccme-primary)]"
            >
              {sub.label}
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
        isActive
          ? "bg-[var(--ccme-primary)]/10 text-[var(--ccme-primary)]"
          : "text-[var(--ccme-muted)] hover:text-[var(--ccme-primary)]"
      }`}
    >
      {item.label}
    </Link>
  );
}

export function PublicNavbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobile = () => setMobileOpen(false);

  return (
    <nav className="sticky top-0 z-50 border-b border-[var(--ccme-border)] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--ccme-primary)] text-xs font-bold text-white">
            C
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block font-semibold text-[var(--ccme-primary)]">{APP_NAME}</span>
            <span className="hidden truncate text-[10px] font-medium text-[var(--ccme-muted)] sm:block">
              {APP_BRAND_LINE}
            </span>
          </span>
        </Link>

        <div className="hidden items-center gap-0.5 xl:flex">
          {publicMainNav.map((item) => (
            <NavLink key={item.href} item={item} pathname={pathname} />
          ))}
        </div>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/client/dashboard"
            className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm font-medium text-[var(--ccme-primary)] hover:bg-[var(--ccme-surface)]"
          >
            Espace client
          </Link>
          <Link
            href="/admin/dashboard"
            className="rounded-lg bg-[var(--ccme-primary)] px-3 py-2 text-sm font-medium text-white hover:bg-[var(--ccme-primary-light)]"
          >
            Back-office
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-md p-2 text-[var(--ccme-primary)] xl:hidden"
          aria-label="Menu"
        >
          {mobileOpen ? "✕" : "☰"}
        </button>
      </div>

      {mobileOpen && (
        <div className="max-h-[70vh] overflow-y-auto border-t border-[var(--ccme-border)] bg-white px-4 py-4 xl:hidden">
          <div className="flex flex-col gap-1">
            {publicMainNav.map((item) => (
              <div key={item.href}>
                <Link
                  href={item.href}
                  onClick={closeMobile}
                  className="block rounded-md px-3 py-2 text-sm font-semibold text-[var(--ccme-primary)] hover:bg-[var(--ccme-surface)]"
                >
                  {item.label}
                </Link>
                {item.items?.map((sub) => (
                  <Link
                    key={sub.href}
                    href={sub.href}
                    onClick={closeMobile}
                    className="block rounded-md py-1.5 pl-6 pr-3 text-sm text-[var(--ccme-muted)] hover:text-[var(--ccme-primary)]"
                  >
                    {sub.label}
                  </Link>
                ))}
              </div>
            ))}
            <Link
              href="/client/dashboard"
              onClick={closeMobile}
              className="mt-2 rounded-md px-3 py-2 text-sm font-medium text-[var(--ccme-accent)]"
            >
              Espace client
            </Link>
            <Link
              href="/admin/dashboard"
              onClick={closeMobile}
              className="rounded-md px-3 py-2 text-sm font-medium text-[var(--ccme-accent)]"
            >
              Back-office
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-[var(--ccme-border)] bg-[var(--ccme-primary)] text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <p className="font-semibold">{APP_NAME}</p>
          <p className="mt-2 text-sm text-white/70">
            Plateforme marocaine de gestion juridique, comptable et fiscale.
          </p>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/50">
            Ressources
          </p>
          <ul className="space-y-2">
            {publicFooterNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-sm text-white/80 hover:text-white"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/50">
            Contact
          </p>
          <p className="text-sm text-white/80">{siteContact.email}</p>
          {siteContact.phones.map((phone) => (
            <p key={phone} className="text-sm text-white/80">
              {phone}
            </p>
          ))}
          <p className="text-sm text-white/80">{siteContact.city}</p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
        © {new Date().getFullYear()} CCME — Cabinet Consulting Maghreb Expertise
      </div>
    </footer>
  );
}
