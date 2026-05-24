import type { ClientObligation, ComplianceDashboardStats, ComplianceInsight } from "../types";

export function computeDashboardStats(obligations: ClientObligation[]): ComplianceDashboardStats {
  const today = new Date().toISOString().slice(0, 10);
  const weekEnd = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const monthEnd = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  return {
    dueToday: obligations.filter((o) => o.dueDate === today && !["termine", "archive", "paye"].includes(o.status)).length,
    dueThisWeek: obligations.filter(
      (o) => o.dueDate >= today && o.dueDate <= weekEnd && !["termine", "archive"].includes(o.status)
    ).length,
    dueThisMonth: obligations.filter(
      (o) => o.dueDate >= today && o.dueDate <= monthEnd && !["termine", "archive"].includes(o.status)
    ).length,
    late: obligations.filter((o) => o.status === "en_retard" || (o.dueDate < today && !["termine", "paye", "depose", "archive"].includes(o.status))).length,
    highRisk: obligations.filter((o) => o.riskLevel === "high" || o.riskLevel === "critical").length,
    missingDocuments: obligations.filter((o) => o.missingDocuments.length > 0 || o.status === "documents_manquants").length,
    unpaid: obligations.filter((o) => o.paymentStatus === "unpaid" && o.status !== "archive").length,
    rejected: obligations.filter((o) => o.status === "rejete").length,
    totalActive: obligations.filter((o) => !["archive", "termine"].includes(o.status)).length,
  };
}

export function generateComplianceInsights(
  obligations: ClientObligation[],
  stats: ComplianceDashboardStats
): ComplianceInsight[] {
  const insights: ComplianceInsight[] = [];

  if (stats.late > 0) {
    insights.push({
      id: "late",
      type: "delay",
      title: `${stats.late} obligation(s) en retard`,
      description: "Prioriser les déclarations CNSS et TVA pour limiter les pénalités DGI/CNSS.",
      severity: stats.late >= 3 ? "high" : "medium",
    });
  }

  if (stats.missingDocuments > 0) {
    insights.push({
      id: "docs",
      type: "document",
      title: `${stats.missingDocuments} dossier(s) avec pièces manquantes`,
      description: "Relancer les clients pour factures, relevés bancaires et PV d'AGO.",
      severity: "medium",
    });
  }

  if (stats.highRisk > 0) {
    insights.push({
      id: "risk",
      type: "risk",
      title: `${stats.highRisk} obligations à risque élevé`,
      description: "Validation manager recommandée avant dépôt SIMPL.",
      severity: "high",
    });
  }

  const byAssignee = new Map<string, number>();
  for (const o of obligations) {
    if (o.assigneeName && !["termine", "paye"].includes(o.status)) {
      byAssignee.set(o.assigneeName, (byAssignee.get(o.assigneeName) ?? 0) + 1);
    }
  }
  const max = [...byAssignee.entries()].sort((a, b) => b[1] - a[1])[0];
  if (max && max[1] >= 5) {
    insights.push({
      id: "workload",
      type: "workload",
      title: `Charge concentrée — ${max[0]}`,
      description: `${max[1]} obligations actives assignées. Envisager redistribution.`,
      severity: "medium",
    });
  }

  return insights;
}

export function normalizeStatus(status: string): ClientObligation["status"] {
  const map: Record<string, ClientObligation["status"]> = {
    pending: "a_preparer",
    in_progress: "en_cours",
    submitted: "depose",
    paid: "paye",
    late: "en_retard",
    cancelled: "archive",
  };
  return (map[status] ?? status) as ClientObligation["status"];
}
