import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AuthLayout } from "@/components/shared/AuthLayout";
import { Spinner } from "@/components/ui/Spinner";
import { FormAlert } from "@/features/auth/components/FormAlert";
import { verifyEmail } from "@/features/auth/auth.api";
import { useAuth } from "@/features/auth/useAuth";
import { errorMessage } from "@/lib/axios";

export function VerifyEmailPage() {
  const { token = "" } = useParams();
  const { user, setUser } = useAuth();
  const [state, setState] = useState<{ status: "pending" | "done" | "error"; message?: string }>({ status: "pending" });
  const started = useRef(false);

  useEffect(() => {
    // The token is single-use: StrictMode's double effect must not spend it twice.
    if (started.current) return;
    started.current = true;
    verifyEmail(token)
      .then((result) => setState({ status: "done", message: result.message }))
      .catch((error) => setState({ status: "error", message: errorMessage(error) }));
  }, [token]);

  useEffect(() => {
    if (state.status === "done" && user && !user.emailVerified) setUser({ ...user, emailVerified: true });
  }, [state.status, user, setUser]);

  return (
    <AuthLayout title="Confirmation de l'adresse e-mail">
      {state.status === "pending" ? (
        <div className="flex items-center gap-2 text-[13px] text-gray-500">
          <Spinner /> Vérification en cours…
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <FormAlert tone={state.status === "done" ? "success" : "error"} message={state.message} />
          <Link to={user ? "/dashboard" : "/login"} className="rounded-md bg-gray-900 py-2.5 text-center text-[13px] font-semibold text-white hover:bg-gray-800">
            {user ? "Aller au tableau de bord" : "Se connecter"}
          </Link>
        </div>
      )}
    </AuthLayout>
  );
}
