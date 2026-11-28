import { Link } from "react-router-dom";
import { SearchX } from "lucide-react";
import { SystemMessage } from "@/features/system/pages/SystemMessage";

export function NotFoundPage({ embedded }: { embedded?: boolean }) {
  return (
    <SystemMessage
      embedded={embedded}
      icon={SearchX}
      code="404"
      title="Page introuvable"
      message="Cette page n'existe pas ou a été déplacée."
      action={<Link to="/" className="rounded-md bg-gray-900 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-gray-800">Retour à l'accueil</Link>}
    />
  );
}
