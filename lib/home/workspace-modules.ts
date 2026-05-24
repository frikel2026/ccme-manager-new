import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Bell,
  Briefcase,
  Calculator,
  Clock,
  FileSignature,
  FolderOpen,
  Receipt,
  Scale,
  Settings,
  Shield,
  Users,
  UsersRound,
} from "lucide-react";

export type WorkspaceModule = {
  id: string;
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  accent?: "gold" | "teal" | "navy";
};

export const WORKSPACE_MODULES: WorkspaceModule[] = [
  {
    id: "clients",
    title: "Clients",
    description: "Portefeuille, fiches, import et suivi relationnel.",
    href: "/admin/clients",
    icon: Users,
    accent: "navy",
  },
  {
    id: "obligations",
    title: "Obligations & Formalités",
    description: "Fiscal, social, juridique, administratif et Office des Changes.",
    href: "/admin/obligations-formalites",
    icon: Shield,
    accent: "teal",
  },
  {
    id: "legal",
    title: "Actes juridiques",
    description: "Modèles, génération et suivi des actes corporate.",
    href: "/admin/actes-juridiques",
    icon: FileSignature,
    accent: "gold",
  },
  {
    id: "accounting",
    title: "Comptabilité",
    description: "Dossiers comptables, demandes et reporting.",
    href: "/admin/comptabilite",
    icon: Calculator,
    accent: "teal",
  },
  {
    id: "billing",
    title: "Facturation",
    description: "Devis, factures, encaissements et honoraires.",
    href: "/admin/facturation",
    icon: Receipt,
    accent: "gold",
  },
  {
    id: "hr",
    title: "Paie & RH",
    description: "Collaborateurs, paie, congés et productivité.",
    href: "/admin/hr",
    icon: UsersRound,
    accent: "navy",
  },
  {
    id: "timesheet",
    title: "Timesheet",
    description: "Suivi du temps, facturation et évaluation.",
    href: "/admin/hr/timesheets",
    icon: Clock,
    accent: "teal",
  },
  {
    id: "ged",
    title: "GED & Documents",
    description: "Coffre-fort documentaire et classement.",
    href: "/admin/ged",
    icon: FolderOpen,
    accent: "navy",
  },
  {
    id: "notifications",
    title: "Notifications & Alertes",
    description: "Échéances, retards et actions prioritaires.",
    href: "/admin/notifications",
    icon: Bell,
    accent: "gold",
  },
  {
    id: "analytics",
    title: "Reporting & Analytics",
    description: "Indicateurs, tableaux de bord et pilotage.",
    href: "/admin/dashboard",
    icon: BarChart3,
    accent: "teal",
  },
  {
    id: "cabinet",
    title: "Missions cabinet",
    description: "Lettres de mission et mandats d'engagement.",
    href: "/admin/cabinet/missions",
    icon: Briefcase,
    accent: "gold",
  },
  {
    id: "admin",
    title: "Administration",
    description: "Paramètres, utilisateurs et configuration.",
    href: "/admin/settings",
    icon: Settings,
    accent: "navy",
  },
  {
    id: "client-portal",
    title: "Espace client",
    description: "Portail sécurisé pour vos clients.",
    href: "/client/dashboard",
    icon: Scale,
    accent: "teal",
  },
];

export type QuickAction = {
  label: string;
  href: string;
  description?: string;
};

export const WORKSPACE_QUICK_ACTIONS: QuickAction[] = [
  { label: "Nouveau client", href: "/admin/clients/new", description: "Créer une fiche" },
  { label: "Acte juridique", href: "/admin/actes-juridiques", description: "Générer un acte" },
  { label: "Obligation / formalité", href: "/admin/obligations-formalites", description: "Ajouter une échéance" },
  { label: "Démarrer un timesheet", href: "/admin/hr/timesheets", description: "Suivi du temps" },
  { label: "Nouvelle facture", href: "/admin/facturation/factures/nouveau", description: "Émettre une facture" },
  { label: "Déposer un document", href: "/admin/ged", description: "GED cabinet" },
  { label: "Back-office", href: "/admin/dashboard", description: "Cockpit opérationnel" },
  { label: "Espace client", href: "/client/dashboard", description: "Portail client" },
];

export const WORKSPACE_PILLARS = [
  "Actes juridiques & formalités corporate",
  "Comptabilité, fiscalité et conformité",
  "Social, CNSS et paie",
  "Facturation & honoraires",
  "Timesheet & évaluation collaborateurs",
  "GED & gestion documentaire",
  "Relation client & pilotage",
] as const;
