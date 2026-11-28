import { Wrench } from "lucide-react";
import { SystemMessage } from "@/features/system/pages/SystemMessage";

export function MaintenancePage() {
  return (
    <SystemMessage
      icon={Wrench}
      title="Maintenance en cours"
      message="Comfast est en cours de mise à jour. Revenez dans quelques minutes."
      action={
        <button type="button" onClick={() => window.location.reload()} className="rounded-md bg-gray-900 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-gray-800">
          Réessayer
        </button>
      }
    />
  );
}
