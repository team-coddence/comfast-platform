import { CalendarWindow } from "@/features/planificateur/components/CalendarWindow";

export function PlanificateurPage() {
  return (
    <div className="flex flex-col gap-6 pb-8 pt-4 md:pt-6">
      <CalendarWindow />
    </div>
  );
}
