import { CalendarWindow } from "@/features/planificateur/components/CalendarWindow";
import { PlanificateurSkeleton } from "@/features/planificateur/components/PlanificateurSkeleton";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";

export function PlanificateurPage() {
  const loading = useSimulatedLoading();

  if (loading) return <PlanificateurSkeleton />;

  return (
    <div className="flex flex-col gap-6 pb-8 pt-6">
      <CalendarWindow />
    </div>
  );
}
