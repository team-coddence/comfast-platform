import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarClock, CheckCircle2, Link2, Sparkles } from "lucide-react";
import { ChoosePlatformModal } from "@/features/dashboard/components/ChoosePlatformModal";
import { MetricCard } from "@/features/dashboard/components/MetricCard";
import type { MetricCard as MetricCardData } from "@/features/dashboard/types";
import { formatNumber } from "@/lib/format";
import type { DashboardStats } from "@/types/api";

const PERIOD_BADGE: Record<DashboardStats["period"], string> = {
  week: "Cette semaine",
  month: "Ce mois-ci",
  year: "Cette année",
  all: "Depuis toujours",
};

const ofLimit = (used: number, limit: number | null) => (limit === null ? formatNumber(used) : `${formatNumber(used)} / ${formatNumber(limit)}`);

export function MetricsRow({ stats, canConnect }: { stats: DashboardStats; canConnect: boolean }) {
  const navigate = useNavigate();
  const [platformModalOpen, setPlatformModalOpen] = useState(false);

  const metrics: MetricCardData[] = [
    {
      id: "scheduled",
      icon: CalendarClock,
      title: "Publications planifiées",
      subtitle: "En attente de publication",
      value: formatNumber(stats.scheduled),
      badgeLabel: `+${stats.scheduledToday} aujourd'hui`,
      footerLabel: "Ouvrir le planificateur",
      dark: true,
      onFooterClick: () => navigate("/planificateur"),
    },
    {
      id: "published",
      icon: CheckCircle2,
      title: "Publications en ligne",
      subtitle: stats.failed ? `${stats.failed} échec(s) sur la période` : "Aucun échec sur la période",
      value: formatNumber(stats.published),
      badgeLabel: PERIOD_BADGE[stats.period],
      footerLabel: "Voir le calendrier",
      onFooterClick: () => navigate("/planificateur"),
    },
    {
      id: "accounts",
      icon: Link2,
      title: "Comptes connectés",
      subtitle: `Offre ${stats.plan.name}`,
      value: formatNumber(stats.connectedAccounts),
      badgeLabel: stats.connectedAccountsLimit === null ? "Illimité" : `${ofLimit(stats.connectedAccounts, stats.connectedAccountsLimit)} utilisés`,
      footerLabel: canConnect ? "Connecter un compte" : "Voir les comptes",
      onFooterClick: canConnect ? () => setPlatformModalOpen(true) : () => navigate("/accounts"),
    },
    {
      id: "ai",
      icon: Sparkles,
      title: "Générations IA",
      subtitle: "Ce mois-ci",
      value: formatNumber(stats.aiGenerationsThisMonth),
      badgeLabel: stats.aiGenerationsLimit === null ? "Illimité" : `${ofLimit(stats.aiGenerationsThisMonth, stats.aiGenerationsLimit)}`,
      footerLabel: "Ouvrir Marketa AI",
      onFooterClick: () => navigate("/marketa-ai"),
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 px-4 sm:grid-cols-2 md:px-8 xl:grid-cols-4 xl:gap-5">
      {metrics.map((metric) => (
        <MetricCard key={metric.id} {...metric} />
      ))}
      {platformModalOpen && <ChoosePlatformModal onClose={() => setPlatformModalOpen(false)} />}
    </div>
  );
}
