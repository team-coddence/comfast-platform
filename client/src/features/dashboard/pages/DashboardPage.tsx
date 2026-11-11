import { useState } from "react";
import { ContentTable } from "@/features/dashboard/components/ContentTable";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { DashboardSkeleton } from "@/features/dashboard/components/DashboardSkeleton";
import { GroupHeaderRow } from "@/features/dashboard/components/GroupHeaderRow";
import { MetricsRow } from "@/features/dashboard/components/MetricsRow";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";

export function DashboardPage() {
  const [validatedOpen, setValidatedOpen] = useState(false);
  const loading = useSimulatedLoading();

  if (loading) return <DashboardSkeleton />;

  return (
    // Résumé (titre + métriques) fixe en haut ; seul le contenu en dessous défile.
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-col gap-4 pb-3 pt-6">
        <DashboardHeader />
        <MetricsRow />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pb-8">
        <ContentTable />
        <div className="flex flex-col items-start px-8">
          <GroupHeaderRow
            label="VALIDÉ"
            count={5}
            collapsed={!validatedOpen}
            onToggle={() => setValidatedOpen((open) => !open)}
            uppercase
          />
          {validatedOpen && (
            // TODO: remplacer par les données réelles des contenus validés
            <p className="px-[17px] pt-2 text-[13px] text-gray-400">Aucun contenu validé à afficher pour le moment.</p>
          )}
        </div>
      </div>
    </div>
  );
}
