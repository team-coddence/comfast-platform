import { useState } from "react";
import { Archive, CreditCard, TrendingUp } from "lucide-react";
import { ChoosePlatformModal } from "@/features/dashboard/components/ChoosePlatformModal";
import { MetricCard } from "@/features/dashboard/components/MetricCard";
import type { MetricCard as MetricCardData } from "@/features/dashboard/types";

// Cartes dont le clic ouvre le choix de plateforme (connexion d'un compte social).
const CONNECTED_ACCOUNTS_IDS = new Set(["connected-1", "connected-2"]);

// TODO: remplacer par les données réelles (src/features/dashboard/api/dashboard.api.ts)
const METRICS: MetricCardData[] = [
  {
    id: "scheduled",
    icon: CreditCard,
    title: "Scheduled Posts",
    subtitle: "Aperçu et dépenses",
    value: "3",
    badgeLabel: "+2 aujourd'hui",
    footerLabel: "Programmer un post",
    dark: true,
  },
  {
    id: "published",
    icon: Archive,
    title: "Published Posts",
    subtitle: "Croissance régulière",
    value: "0",
    badgeLabel: "Depuis toujours",
    footerLabel: "Voir le résumé",
  },
  {
    id: "connected-1",
    icon: Archive,
    title: "Connected Accounts",
    subtitle: "Croissance régulière",
    value: "1",
    badgeLabel: "Actif",
    footerLabel: "Voir le résumé",
  },
  {
    id: "connected-2",
    icon: TrendingUp,
    title: "Connected Accounts",
    subtitle: "Track Your Wealth Growth",
    value: "1",
    badgeLabel: "Actif",
    footerLabel: "Analyze performance",
  },
];

export function MetricsRow() {
  const [platformModalOpen, setPlatformModalOpen] = useState(false);

  return (
    <div className="flex gap-5 px-8">
      {METRICS.map((metric) => (
        <MetricCard
          key={metric.id}
          {...metric}
          onFooterClick={CONNECTED_ACCOUNTS_IDS.has(metric.id) ? () => setPlatformModalOpen(true) : undefined}
        />
      ))}
      {platformModalOpen && <ChoosePlatformModal onClose={() => setPlatformModalOpen(false)} />}
    </div>
  );
}
