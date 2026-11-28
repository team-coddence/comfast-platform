import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/useAuth";
import { FullScreenLoader } from "@/features/auth/components/RouteGuards";

/** Retour de Google : les jetons arrivent dans le fragment de l'URL (#access=…&refresh=…). */
export function OAuthCallbackPage() {
  const { startSession } = useAuth();
  const navigate = useNavigate();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const params = new URLSearchParams(window.location.hash.slice(1));
    const access = params.get("access");
    const refresh = params.get("refresh");
    // Remove the tokens from the address bar and the history right away.
    window.history.replaceState(null, "", window.location.pathname);
    if (!access || !refresh) {
      navigate("/login?error=oauth_failed", { replace: true });
      return;
    }
    startSession({ access, refresh })
      .then((user) => navigate(user.role === "superadmin" ? "/admin" : "/dashboard", { replace: true }))
      .catch(() => navigate("/login?error=oauth_failed", { replace: true }));
  }, [startSession, navigate]);

  return <FullScreenLoader />;
}
