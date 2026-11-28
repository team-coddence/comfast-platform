import { Link } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { SystemMessage } from "@/features/system/pages/SystemMessage";

export function ForbiddenPage({ embedded }: { embedded?: boolean }) {
  return (
    <SystemMessage
      embedded={embedded}
      icon={ShieldAlert}
      code="403"
      title="Accès refusé"
      message="Vous n'avez pas les droits nécessaires pour afficher cette page."
      action={<Link to="/dashboard" className="rounded-md bg-gray-900 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-gray-800">Retour au tableau de bord</Link>}
    />
  );
}
