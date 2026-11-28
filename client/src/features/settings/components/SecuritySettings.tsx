import { useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { useToast } from "@/components/ui/useToast";
import { changePassword } from "@/features/auth/auth.api";
import { useAuth } from "@/features/auth/useAuth";
import { SettingsCard } from "@/features/settings/components/SettingsCard";
import { ApiError, errorMessage } from "@/lib/axios";
import { session } from "@/lib/session";

export function SecuritySettings() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  if (!user) return null;
  const mismatch = form.confirm.length > 0 && form.confirm !== form.newPassword;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (mismatch) return;
    setSaving(true);
    setError(null);
    try {
      const result = await changePassword({ currentPassword: user.hasPassword ? form.currentPassword : undefined, newPassword: form.newPassword });
      // Les autres appareils sont déconnectés ; celui-ci reçoit une nouvelle session.
      session.setTokens(result);
      setUser({ ...user, hasPassword: true });
      setForm({ currentPassword: "", newPassword: "", confirm: "" });
      toast.success("Mot de passe modifié. Vos autres appareils ont été déconnectés.");
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === "validation_error") setError(caught);
      else toast.error(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <SettingsCard
        title={user.hasPassword ? "Changer de mot de passe" : "Définir un mot de passe"}
        description={user.hasPassword ? "Après le changement, vos autres sessions sont fermées." : "Votre compte utilise la connexion Google. Ajoutez un mot de passe pour vous connecter aussi par e-mail."}
        footer={<Button type="submit" variant="dark" loading={saving} disabled={!form.newPassword || mismatch}>Enregistrer</Button>}
      >
        <div className="grid max-w-md grid-cols-1 gap-4">
          {user.hasPassword && (
            <TextField label="Mot de passe actuel" type="password" autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} error={error?.field("currentPassword")} />
          )}
          <TextField label="Nouveau mot de passe" type="password" autoComplete="new-password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} error={error?.field("newPassword")} hint="8 caractères minimum, avec au moins une lettre et un chiffre." />
          <TextField label="Confirmer le nouveau mot de passe" type="password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} error={mismatch ? "Les deux mots de passe ne correspondent pas." : undefined} />
        </div>
      </SettingsCard>
    </form>
  );
}
