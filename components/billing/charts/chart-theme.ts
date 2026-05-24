export const BILLING_CHART = {
  navy: "#0c1a2e",
  navyLight: "#152a45",
  gold: "#b8956c",
  teal: "#3d8b8b",
  grid: "var(--billing-chart-grid)",
  muted: "#94a3b8",
  paid: "#3d8b8b",
  unpaid: "#b8956c",
  vat: "#4a7cff",
} as const;

/** Shared Recharts animation — smooth SaaS feel */
export const CHART_ANIMATION = {
  isAnimationActive: true,
  animationDuration: 900,
  animationEasing: "ease-out" as const,
};

export function billingTooltipStyle() {
  return {
    background: "var(--billing-card)",
    border: "1px solid var(--billing-border)",
    borderRadius: 10,
    fontSize: 12,
    boxShadow: "var(--billing-shadow-md)",
    padding: "8px 12px",
  };
}
