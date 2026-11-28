import { useState } from "react";
import type { FormEvent } from "react";
import { MailWarning } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SelectField, TextField } from "@/components/ui/Field";
import { useToast } from "@/components/ui/useToast";
import { resendVerification, updateMe } from "@/features/auth/auth.api";
import { useAuth } from "@/features/auth/useAuth";
import { SettingsCard } from "@/features/settings/components/SettingsCard";
import { ApiError, errorMessage } from "@/lib/axios";

const COMMON_TIMEZONES = ["Africa/Porto-Novo", "Africa/Lagos", "Africa/Lome", "Africa/Abidjan", "Africa/Dakar", "Africa/Douala", "Africa/Casablanca", "Europe/Paris", "America/New_York"];

const allTimezones = (): string[] => {
  try {
    return (Intl as unknown as { supportedValuesOf: (key: string) => string[] }).supportedValuesOf("timeZone");
  } catch {
    return COMMON_TIMEZONES;
  }
};

export function ProfileSettings() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user?.name ?? "");
  const [timezone, setTimezone] = useState(user?.timezone ?? "Africa/Porto-Novo");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [resending, setResending] = useState(false);

  if (!user) return null;
  const others = allTimezones().filter((tz) => !COMMON_TIMEZONES.includes(tz));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      setUser(await updateMe({ name, timezone }));
      toast.success("Profil enregistré.");
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === "validation_error") setError(caught);
      else toast.error(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      toast.success((await resendVerification()).message);
    } catch (caught) {
      toast.error(errorMessage(caught));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {!user.emailVerified && (
        <div className="flex flex-col gap-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center">
          <MailWarning className="size-5 shrink-0 text-amber-700" />
          <p className="flex-1 text-[13px] text-amber-800">Votre adresse e-mail n'est pas encore confirmée. Vérifiez votre boîte de réception.</p>
          <Button variant="secondary" size="sm" onClick={handleResend} loading={resending}>
            Renvoyer l'e-mail
          </Button>
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <SettingsCard
          title="Profil"
          description="Ces informations sont visibles par les membres de vos espaces de travail."
          footer={<Button type="submit" variant="dark" loading={saving}>Enregistrer</Button>}
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TextField label="Nom complet" value={name} onChange={(e) => setName(e.target.value)} error={error?.field("name")} autoComplete="name" />
            <TextField label="Adresse e-mail" value={user.email} disabled hint="L'adresse e-mail ne peut pas être modifiée." />
            <SelectField label="Fuseau horaire" value={timezone} onChange={(e) => setTimezone(e.target.value)} error={error?.field("timezone")} hint="Utilisé pour l'affichage des dates et des heures de publication.">
              <optgroup label="Fréquents">
                {COMMON_TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>{tz.replace("_", " ")}</option>
                ))}
              </optgroup>
              <optgroup label="Tous les fuseaux">
                {others.map((tz) => (
                  <option key={tz} value={tz}>{tz.replace("_", " ")}</option>
                ))}
              </optgroup>
            </SelectField>
          </div>
        </SettingsCard>
      </form>
    </div>
  );
}
