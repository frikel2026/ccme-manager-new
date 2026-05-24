type StatusVariant =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral";

const variantStyles: Record<StatusVariant, string> = {
  default: "bg-[var(--ccme-primary)]/8 text-[var(--ccme-primary)] ring-[var(--ccme-primary)]/10",
  success: "bg-emerald-50 text-emerald-700 ring-emerald-600/10",
  warning: "bg-amber-50 text-amber-800 ring-amber-600/10",
  danger: "bg-red-50 text-red-700 ring-red-600/10",
  info: "bg-sky-50 text-sky-700 ring-sky-600/10",
  neutral: "bg-slate-50 text-slate-600 ring-slate-500/10",
};

const dotColors: Record<StatusVariant, string> = {
  default: "bg-[var(--ccme-primary)]",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
  info: "bg-sky-500",
  neutral: "bg-slate-400",
};

type StatusBadgeProps = {
  label: string;
  variant?: StatusVariant;
  dot?: boolean;
};

export function StatusBadge({ label, variant = "default", dot = true }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${variantStyles[variant]}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dotColors[variant]}`} />}
      {label}
    </span>
  );
}

export function statusToVariant(status: string): StatusVariant {
  const map: Record<string, StatusVariant> = {
    active: "success",
    open: "info",
    pending: "warning",
    paid: "success",
    completed: "success",
    overdue: "danger",
    due: "warning",
    upcoming: "info",
    prospect: "warning",
    inactive: "neutral",
    in_review: "info",
    pending_documents: "warning",
    draft: "neutral",
    submitted: "info",
    cancelled: "neutral",
    closed: "neutral",
  };
  return map[status] ?? "default";
}

export function statusLabel(status: string): string {
  const map: Record<string, string> = {
    active: "Actif",
    open: "Ouvert",
    pending: "En attente",
    paid: "Payée",
    completed: "Terminé",
    overdue: "En retard",
    due: "À échéance",
    upcoming: "À venir",
    prospect: "Prospect",
    inactive: "Inactif",
    closed: "Clôturé",
    in_review: "En revue",
    pending_documents: "Docs manquants",
    draft: "Brouillon",
    submitted: "Déposé",
    cancelled: "Annulé",
  };
  return map[status] ?? status;
}
