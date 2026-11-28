import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AuthLayout } from "@/components/shared/AuthLayout";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { useToast } from "@/components/ui/useToast";
import { FormAlert } from "@/features/auth/components/FormAlert";
import { GoogleButton } from "@/features/auth/components/GoogleButton";
import { postLoginPath } from "@/features/auth/postLoginPath";
import { register } from "@/features/auth/auth.api";
import { useAuth } from "@/features/auth/useAuth";
import { ApiError, errorMessage } from "@/lib/axios";

export function RegisterPage() {
  const { startSession } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const update = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const result = await register(form);
      const user = await startSession(result);
      toast.success("Compte créé. Un e-mail de confirmation vous a été envoyé.");
      navigate(postLoginPath(location.search, user.role), { replace: true });
    } catch (caught) {
      setError(caught as Error);
      setSubmitting(false);
    }
  };

  const fieldError = (name: string) => (error instanceof ApiError ? error.field(name) : undefined);
  const generalError = error && !(error instanceof ApiError && (error.code === "validation_error" || error.code === "email_taken")) ? errorMessage(error) : null;

  return (
    <AuthLayout
      title="Créer un compte"
      subtitle="Gratuit, sans carte bancaire. Votre espace de travail est créé automatiquement."
      footer={
        <>
          Déjà inscrit ?{" "}
          <Link to={`/login${location.search}`} className="font-semibold text-gray-900 hover:underline">
            Se connecter
          </Link>
        </>
      }
    >
      <GoogleButton />
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <FormAlert message={generalError} />
        <TextField label="Nom complet" autoComplete="name" required autoFocus value={form.name} onChange={update("name")} error={fieldError("name")} placeholder="Aïcha Houngbédji" />
        <TextField label="Adresse e-mail" type="email" autoComplete="email" required value={form.email} onChange={update("email")} error={fieldError("email")} placeholder="vous@entreprise.bj" />
        <TextField
          label="Mot de passe"
          type="password"
          autoComplete="new-password"
          required
          value={form.password}
          onChange={update("password")}
          error={fieldError("password")}
          hint="8 caractères minimum, avec au moins une lettre et un chiffre."
        />
        <Button type="submit" loading={submitting} className="w-full py-2.5">
          Créer mon compte
        </Button>
      </form>
    </AuthLayout>
  );
}
