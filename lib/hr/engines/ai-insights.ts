import type { AiInsight, ProductivityMetrics, TeamDashboardStats } from "../types";

/** Rule-based AI insights (extensible to LLM API) */
export function generateAiInsights(
  stats: TeamDashboardStats,
  staffMetrics: ProductivityMetrics[]
): AiInsight[] {
  const insights: AiInsight[] = [];

  const overloaded = staffMetrics.filter(
    (m) => m.totalHours > 45 || m.efficiencyScore < 50
  );
  if (overloaded.length > 0) {
    insights.push({
      id: "overload-1",
      type: "overload",
      title: `${overloaded.length} collaborateur(s) en surcharge`,
      description: `${overloaded.map((s) => s.staffName).join(", ")} dépassent le seuil de charge ou ont une efficacité faible. Envisagez une redistribution des dossiers TVA et bilans.`,
      severity: "high",
      actionLabel: "Voir le planning",
    });
  }

  if (stats.lateToday >= 2) {
    insights.push({
      id: "delay-attendance",
      type: "delay",
      title: "Retards récurrents détectés",
      description: `${stats.lateToday} retards aujourd'hui. Analysez les créneaux d'arrivée et les transports pour les équipes comptables.`,
      severity: "medium",
    });
  }

  if (stats.delayedObligations > 5) {
    insights.push({
      id: "delay-obligations",
      type: "delay",
      title: "Risque sur les échéances fiscales",
      description: `${stats.delayedObligations} obligations en retard. Priorisez les déclarations TVA et CNSS des dossiers à forte rentabilité.`,
      severity: "high",
      actionLabel: "Voir les échéances",
    });
  }

  const top = [...staffMetrics].sort((a, b) => b.efficiencyScore - a.efficiencyScore)[0];
  const bottom = [...staffMetrics].sort((a, b) => a.efficiencyScore - b.efficiencyScore)[0];
  if (top && bottom && top.staffId !== bottom.staffId) {
    insights.push({
      id: "redistribution",
      type: "redistribution",
      title: "Optimisation staffing suggérée",
      description: `Transférer 2 à 3 dossiers de ${bottom.staffName} vers ${top.staffName} pour équilibrer la charge sans impacter les délais clients.`,
      severity: "medium",
      actionLabel: "Affecter dossiers",
    });
  }

  insights.push({
    id: "summary-daily",
    type: "summary",
    title: "Synthèse managériale du jour",
    description: `Équipe : ${stats.presentToday}/${stats.totalEmployees} présents. ${stats.tasksCompletedToday} tâches clôturées. ${stats.totalTrackedHours.toFixed(1)}h suivies. Score productivité moyen : ${stats.avgProductivityScore}%.`,
    severity: "low",
    actionLabel: "Exporter rapport",
  });

  return insights;
}
