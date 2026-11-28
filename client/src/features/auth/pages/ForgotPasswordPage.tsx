import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { AuthLayout } from "@/components/shared/AuthLayout";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { FormAlert } from "@/features/auth/components/FormAlert";
import { requestPasswordReset } from "@/features/auth/auth.api";
import { ApiError, errorMessage } from "@/lib/axios";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      setSent((await requestPasswordReset(email)).message);
    } catch (caught) {
      setError(caught as Error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Mot de passe oublié"
      subtitle="Saisissez votre adresse : nous vous enverrons un lien pour choisir un nouveau mot de passe."
      footer={
        <Link to="/login" className="font-semibold text-gray-900 hover:underline">
          Retour à la connexion
        </Link>
      }
    >
      {sent ? (
        <FormAlert tone="success" message={sent} />
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <FormAlert message={error && !(error instanceof ApiError && error.field("email")) ? errorMessage(error) : null} />
          <TextField label="Adresse e-mail" type="email" autoComplete="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} error={error instanceof ApiError ? error.field("email") : undefined} />
          <Button type="submit" loading={submitting} className="w-full py-2.5">
            Envoyer le lien
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
