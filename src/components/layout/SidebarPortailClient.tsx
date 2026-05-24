"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CreditCard, FileText, FolderOpen, Home } from "lucide-react";

const ITEMS = [
  { href: "/portail/client", label: "Accueil", icon: Home },
  { href: "/portail/client/factures", label: "Factures", icon: FileText },
  { href: "/portail/client/documents", label: "Documents", icon: FolderOpen },
  { href: "/portail/client/factures", label: "Paiement", icon: CreditCard },
];

export function SidebarPortailClient() {
  const pathname = usePathname();
  return (
    <aside className="w-56 border-r border-[#1e2d42] bg-[#0d1520] p-3">
      <p className="mb-4 text-sm font-bold text-[#c9a84c]">Portail client</p>
      <nav className="space-y-1">
        {ITEMS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href + label}
            href={href}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
              pathname === href ? "bg-[#1a2840] text-[#c9a84c]" : "text-[#b8c5d9] hover:bg-[#152033]"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
