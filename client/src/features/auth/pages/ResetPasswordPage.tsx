import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { AuthLayout } from "@/components/shared/AuthLayout";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { FormAlert } from "@/features/auth/components/FormAlert";
import { confirmPasswordReset } from "@/features/auth/auth.api";
import { ApiError, errorMessage } from "@/lib/axios";

export function ResetPasswordPage() {
  const { token = "" } = useParams();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const mismatch = confirm.length > 0 && confirm !== password;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (mismatch) return;
    setSubmitting(true);
    setError(null);
    try {
      setDone((await confirmPasswordReset({ token, password })).message);
    } catch (caught) {
      setError(caught as Error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Nouveau mot de passe" subtitle="Choisissez un mot de passe que vous n'utilisez nulle part ailleurs.">
      {done ? (
        <div className="flex flex-col gap-4">
          <FormAlert tone="success" message={done} />
          <Link to="/login" className="rounded-md bg-[#01af3e] py-2.5 text-center text-[13px] font-semibold text-white hover:bg-[#019636]">
            Se connecter
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <FormAlert message={error && !(error instanceof ApiError && error.field("password")) ? errorMessage(error) : null} />
          <TextField label="Nouveau mot de passe" type="password" autoComplete="new-password" required autoFocus value={password} onChange={(e) => setPassword(e.target.value)} error={error instanceof ApiError ? error.field("password") : undefined} hint="8 caractères minimum, avec au moins une lettre et un chiffre." />
          <TextField label="Confirmer le mot de passe" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} error={mismatch ? "Les deux mots de passe ne correspondent pas." : undefined} />
          <Button type="submit" loading={submitting} disabled={!password || mismatch} className="w-full py-2.5">
            Enregistrer
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
