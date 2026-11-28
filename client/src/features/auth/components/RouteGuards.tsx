import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/useAuth";
import { Spinner } from "@/components/ui/Spinner";
import { ForbiddenPage } from "@/features/system/pages/ForbiddenPage";
import { postLoginPath } from "@/features/auth/postLoginPath";

export function FullScreenLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#f9f9f9]" role="status" aria-label="Chargement">
      <Spinner className="size-6 text-gray-400" />
    </div>
  );
}

/** Pages de l'application : redirige vers /login en gardant la destination. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, initializing } = useAuth();
  const location = useLocation();
  if (initializing) return <FullScreenLoader />;
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return <>{children}</>;
}

/** Connexion / inscription : inutile une fois connecté. Respecte ?next= (ex. lien d'invitation). */
export function RequireGuest({ children }: { children: ReactNode }) {
  const { user, initializing } = useAuth();
  const location = useLocation();
  if (initializing) return <FullScreenLoader />;
  if (user) return <Navigate to={postLoginPath(location.search, user.role)} replace />;
  return <>{children}</>;
}

export function RequireSuperAdmin({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (user?.role !== "superadmin") return <ForbiddenPage embedded />;
  return <>{children}</>;
}
