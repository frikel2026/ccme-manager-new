export const ROLES = {
  ADMIN: "admin",
  DIRECTEUR: "directeur",
  COMPTABLE: "comptable",
  JURIDIQUE: "juridique",
  RH: "rh",
  EMPLOYE: "employe",
  CLIENT: "client",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const PERMISSIONS = {
  dashboard: ["admin", "directeur", "comptable", "juridique", "rh"],
  clients: ["admin", "directeur", "comptable"],
  facturation: ["admin", "comptable"],
  conformite: ["admin", "comptable"],
  comptabilite: ["admin", "directeur", "comptable"],
  juridique: ["admin", "juridique", "directeur"],
  missions: ["admin", "directeur", "comptable", "rh"],
  rh: ["admin", "rh", "directeur"],
  timesheet_admin: ["admin", "directeur", "rh"],
  ged: ["admin", "comptable", "juridique"],
  parametres: ["admin"],
  portail_employe: ["employe", "admin"],
  portail_client: ["client", "admin"],
} as const;

export type PermissionKey = keyof typeof PERMISSIONS;

export function parseRole(value: unknown): Role | undefined {
  if (typeof value !== "string") return undefined;
  return Object.values(ROLES).includes(value as Role) ? (value as Role) : undefined;
}

export function hasPermission(role: Role | undefined, permission: PermissionKey): boolean {
  if (!role) return false;
  return (PERMISSIONS[permission] as readonly string[]).includes(role);
}

/** Lit le rôle Clerk depuis publicMetadata (publicMetadata.role). */
export function getRoleFromSessionClaims(claims: unknown): Role | undefined {
  if (!claims || typeof claims !== "object") return undefined;

  const c = claims as Record<string, unknown>;

  const direct = parseRole(c.role);
  if (direct) return direct;

  const publicMeta = c.publicMetadata;
  if (publicMeta && typeof publicMeta === "object") {
    const fromPublic = parseRole((publicMeta as { role?: unknown }).role);
    if (fromPublic) return fromPublic;
  }

  const metadata = c.metadata;
  if (metadata && typeof metadata === "object") {
    const fromMeta = parseRole((metadata as { role?: unknown }).role);
    if (fromMeta) return fromMeta;
  }

  return undefined;
}

export type ErpRouteGuard = {
  permission: PermissionKey;
  /** Préfixe URL (sans regex) */
  prefix: string;
};

/** Règles middleware ERP — ordre du plus spécifique au plus général. */
export const ERP_ROUTE_GUARDS: ErpRouteGuard[] = [
  { prefix: "/admin/parametres", permission: "parametres" },
  { prefix: "/admin/logiciels", permission: "parametres" },
  { prefix: "/portail/employe", permission: "portail_employe" },
  { prefix: "/portail/client", permission: "portail_client" },
  { prefix: "/juridique", permission: "juridique" },
  { prefix: "/rh", permission: "rh" },
  { prefix: "/missions", permission: "missions" },
  { prefix: "/erp/facturation", permission: "facturation" },
  { prefix: "/erp/comptabilite", permission: "comptabilite" },
  { prefix: "/conformite", permission: "conformite" },
  { prefix: "/ged", permission: "ged" },
  { prefix: "/clients", permission: "clients" },
  { prefix: "/dashboard", permission: "dashboard" },
];

export function resolveErpPermission(pathname: string): PermissionKey | null {
  for (const guard of ERP_ROUTE_GUARDS) {
    if (pathname === guard.prefix || pathname.startsWith(`${guard.prefix}/`)) {
      return guard.permission;
    }
  }
  return null;
}

export function canAccessErpPath(pathname: string, role: Role | undefined): boolean {
  const permission = resolveErpPermission(pathname);
  if (!permission) return true;
  return hasPermission(role, permission);
}

export const ERP_MIDDLEWARE_MATCHER = [
  "/dashboard/:path*",
  "/clients/:path*",
  "/erp/facturation/:path*",
  "/erp/comptabilite/:path*",
  "/conformite/:path*",
  "/juridique/:path*",
  "/missions/:path*",
  "/rh/:path*",
  "/ged/:path*",
  "/admin/parametres/:path*",
  "/admin/logiciels/:path*",
  "/portail/employe/:path*",
  "/portail/client/:path*",
] as const;
