import { useState } from "react";
import { useIsFetching, useQuery, useQueryClient } from "@tanstack/react-query";
import { ContentTable } from "@/features/dashboard/components/ContentTable";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { DashboardSkeleton } from "@/features/dashboard/components/DashboardSkeleton";
import { MetricsRow } from "@/features/dashboard/components/MetricsRow";
import { getDashboardStats, type StatsPeriod } from "@/features/dashboard/api/dashboard.api";
import { ErrorState } from "@/components/shared/ErrorState";
import { useAuth } from "@/features/auth/useAuth";
import { hasRole, useWorkspace } from "@/features/workspaces/useWorkspace";

export function DashboardPage() {
  const { user } = useAuth();
  const { current } = useWorkspace();
  const queryClient = useQueryClient();
  const [period, setPeriod] = useState<StatsPeriod>("month");
  const stats = useQuery({ queryKey: ["dashboard-stats", period], queryFn: () => getDashboardStats(period) });
  const fetching = useIsFetching({ predicate: (query) => ["dashboard-stats", "posts"].includes(String(query.queryKey[0])) }) > 0;

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    queryClient.invalidateQueries({ queryKey: ["posts"] });
  };

  if (stats.isPending) return <DashboardSkeleton />;

  const canEdit = hasRole(current?.role, "editor");

  return (
    // À partir de lg : résumé (titre + métriques) fixe en haut, seul le contenu en dessous défile.
    // En dessous, les métriques empilées prendraient tout l'écran : toute la page défile.
    <div className="flex flex-col lg:h-full">
      <div className="flex shrink-0 flex-col gap-4 pb-3 pt-4 md:pt-6">
        <DashboardHeader
          firstName={user?.name.split(" ")[0]}
          period={period}
          onPeriodChange={setPeriod}
          onRefresh={refresh}
          refreshing={fetching}
        />
        {stats.isError ? (
          <div className="px-4 md:px-8">
            <ErrorState error={stats.error} onRetry={() => stats.refetch()} />
          </div>
        ) : (
          <MetricsRow stats={stats.data} canConnect={hasRole(current?.role, "admin")} />
        )}
      </div>
      <div className="flex flex-col gap-3 pb-8 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
        <ContentTable label="Planifié" statuses="scheduled,draft,failed" allowAdd canEdit={canEdit} />
        <ContentTable label="Publié" statuses="published" uppercase defaultOpen={false} newestFirst canEdit={canEdit} />
      </div>
    </div>
  );
}
