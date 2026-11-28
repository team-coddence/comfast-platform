import { ChartBar } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";

export function AnalyticsPage() {
  return (
    <div className="flex flex-col gap-4 pb-8">
      <PageHeader title="Analytics" description="Portée et engagement de vos publications." />
      <div className="px-4 md:px-8">
        <EmptyState
          icon={ChartBar}
          title="Bientôt disponible"
          description="Les statistiques par publication (impressions, réactions, partages) arrivent prochainement. En attendant, retrouvez vos chiffres clés sur le tableau de bord."
          action={
            <Link to="/dashboard" className="rounded-md bg-gray-900 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-gray-800">
              Ouvrir le tableau de bord
            </Link>
          }
        />
      </div>
    </div>
  );
}
