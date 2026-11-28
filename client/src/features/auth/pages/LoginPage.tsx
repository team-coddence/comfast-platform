import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { AuthLayout } from "@/components/shared/AuthLayout";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { FormAlert } from "@/features/auth/components/FormAlert";
import { GoogleButton } from "@/features/auth/components/GoogleButton";
import { postLoginPath } from "@/features/auth/postLoginPath";
import { login } from "@/features/auth/auth.api";
import { useAuth } from "@/features/auth/useAuth";
import { ApiError, errorMessage } from "@/lib/axios";

export function LoginPage() {
  const { startSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiError | Error | null>(null);

  const oauthFailed = params.get("error") === "oauth_failed";

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const result = await login({ email, password });
      const user = await startSession(result);
      navigate(postLoginPath(location.search, user.role), { replace: true });
    } catch (caught) {
      setError(caught as Error);
      setSubmitting(false);
    }
  };

  const fieldError = (name: string) => (error instanceof ApiError ? error.field(name) : undefined);
  const generalError = error && !(error instanceof ApiError && error.code === "validation_error") ? errorMessage(error) : null;

  return (
    <AuthLayout
      title="Connexion"
      subtitle="Content de vous revoir sur Comfast."
      footer={
        <>
          Pas encore de compte ?{" "}
          <Link to={`/register${location.search}`} className="font-semibold text-gray-900 hover:underline">
            Créer un compte
          </Link>
        </>
      }
    >
      <GoogleButton />
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <FormAlert message={oauthFailed && !error ? "La connexion avec Google a échoué. Réessayez ou utilisez votre e-mail." : generalError} />
        <TextField label="Adresse e-mail" type="email" autoComplete="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} error={fieldError("email")} placeholder="vous@entreprise.bj" />
        <div className="flex flex-col gap-1.5">
          <TextField label="Mot de passe" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} error={fieldError("password")} />
          <Link to="/forgot-password" className="self-end text-[12px] text-gray-500 hover:text-gray-900 hover:underline">
            Mot de passe oublié ?
          </Link>
        </div>
        <Button type="submit" loading={submitting} className="w-full py-2.5">
          Se connecter
        </Button>
      </form>
    </AuthLayout>
  );
}
