// Navigation sidebar ERP (dashboard) — CCME Manager Premium

import {
  LayoutDashboard,
  Briefcase,
  CheckSquare,
  Users,
  FolderOpen,
  Calendar,
  BookOpen,
  UserCog,
  TrendingUp,
  Archive,
  Library,
  Settings2,
  Scale,
  Bell,
  Receipt,
  FileText,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  group?: string;
  badgeKey?: string;
  description?: string;
}

export const NAV_GROUPS = [
  "Pilotage",
  "Clients & Dossiers",
  "Comptabilité",
  "Cabinet",
] as const;

export const navItems: NavItem[] = [
  {
    href: "/",
    label: "Tableau de bord",
    icon: LayoutDashboard,
    group: "Pilotage",
    description: "Vue exécutive KPIs",
  },
  {
    href: "/pilotage",
    label: "Pilotage dossiers",
    icon: Briefcase,
    group: "Pilotage",
    badgeKey: "dossiers_retard",
    description: "Centre opérationnel",
  },
  {
    href: "/taches",
    label: "Tâches & suivi",
    icon: CheckSquare,
    group: "Pilotage",
    badgeKey: "taches_retard",
    description: "Gestion des tâches",
  },
  {
    href: "/echeances",
    label: "Échéances & Alertes",
    icon: Calendar,
    group: "Pilotage",
    badgeKey: "echeances_urgent",
    description: "Fiscal, social, juridique",
  },
  {
    href: "/clients",
    label: "Clients",
    icon: Users,
    group: "Clients & Dossiers",
    description: "Portefeuille clients",
  },
  {
    href: "/dossiers",
    label: "Dossiers & Missions",
    icon: Archive,
    group: "Clients & Dossiers",
    description: "Missions par client",
  },
  {
    href: "/pilotage-staff",
    label: "Pilotage Staff",
    icon: UserCog,
    group: "Clients & Dossiers",
    description: "Équipe & charge travail",
  },
  {
    href: "/productivity",
    label: "Productivité & Performance",
    icon: TrendingUp,
    group: "Clients & Dossiers",
    description: "KPIs équipe",
  },
  {
    href: "/suivi",
    label: "Suivi comptable",
    icon: BookOpen,
    group: "Comptabilité",
    badgeKey: "obligations_retard",
    description: "Obligations fiscales",
  },
  {
    href: "/ged",
    label: "GED Documents",
    icon: FolderOpen,
    group: "Comptabilité",
    description: "Gestion documentaire",
  },
  {
    href: "/relances",
    label: "Relances",
    icon: Bell,
    group: "Comptabilité",
    badgeKey: "relances_ouvertes",
    description: "Impayés & docs manquants",
  },
  {
    href: "/facturation",
    label: "Facturation",
    icon: Receipt,
    group: "Comptabilité",
    description: "Factures & devis",
  },
  {
    href: "/factures-clients",
    label: "Factures clients",
    icon: FileText,
    group: "Comptabilité",
    description: "OCR → validation cabinet",
  },
  {
    href: "/bibliotheque",
    label: "Bibliothèque Régl.",
    icon: Library,
    group: "Cabinet",
    description: "CGI, CNSS, codes",
  },
  {
    href: "/cabinet-suite",
    label: "Cabinet Suite",
    icon: Settings2,
    group: "Cabinet",
    description: "Outils IA avancés",
  },
  {
    href: "/actes",
    label: "Actes juridiques",
    icon: Scale,
    group: "Cabinet",
    description: "Constitution, modif, diss.",
  },
];

export type BadgeCounts = {
  dossiers_retard?: number;
  taches_retard?: number;
  echeances_urgent?: number;
  obligations_retard?: number;
  relances_ouvertes?: number;
};
