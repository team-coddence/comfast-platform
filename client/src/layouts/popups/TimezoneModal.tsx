import { useState } from "react";
import { Globe, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/useToast";
import { updateMe } from "@/features/auth/auth.api";
import { useAuth } from "@/features/auth/useAuth";
import { errorMessage } from "@/lib/axios";

const DISMISSED_KEY = "comfast:timezone-modal-dismissed";

function detectTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Porto-Novo";
  } catch {
    return "Africa/Porto-Novo";
  }
}

function wasDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) === "true";
  } catch {
    return false;
  }
}

/**
 * Proposé quand le fuseau du navigateur diffère de celui du compte, une fois par
 * navigateur (« Ne plus afficher ce message »).
 */
export function TimezoneModal() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(() => !wasDismissed());
  const [dontAskAgain, setDontAskAgain] = useState(false);
  const [saving, setSaving] = useState(false);
  const timezone = detectTimezone();

  const dismiss = () => {
    setOpen(false);
    if (dontAskAgain) {
      try {
        localStorage.setItem(DISMISSED_KEY, "true");
      } catch {
        // Stockage indisponible, tant pis : le message pourra réapparaître.
      }
    }
  };

  const handleUpdate = async () => {
    setSaving(true);
    try {
      setUser(await updateMe({ timezone }));
      toast.success(`Fuseau horaire réglé sur ${timezone}.`);
      setOpen(false);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (!open || !user || user.timezone === timezone) return null;

  return (
    <Modal onClose={dismiss} label="Fuseau horaire" className="w-[420px] max-w-full overflow-hidden rounded-xl bg-white shadow-2xl">
      <div className="flex items-start justify-between px-5 pt-4">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gray-100">
          <Globe className="size-4 text-gray-700" />
        </span>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Fermer"
          className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200"
        >
          <X className="size-3" />
        </button>
      </div>

      <div className="flex flex-col gap-3 px-5 pb-5 pt-3">
        <p className="text-[14px] font-semibold text-gray-900">Paramétrer le fuseau horaire sur {timezone}</p>
        <p className="text-[12px] text-gray-500">
          Souhaitez-vous choisir le fuseau horaire de votre emplacement actuel ? Vous pourrez le mettre à jour
          ultérieurement dans les <span className="text-gray-700 underline">paramètres</span>. Fuseau actuel du compte : {user.timezone}.
        </p>

        <label className="flex items-center gap-2 text-[12px] text-gray-600">
          <input
            type="checkbox"
            checked={dontAskAgain}
            onChange={(event) => setDontAskAgain(event.target.checked)}
            className="size-3.5 rounded border-gray-300"
          />
          Ne plus afficher ce message
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={dismiss}
            className="rounded-md border border-gray-200 px-3.5 py-2 text-[13px] font-medium text-gray-700 hover:bg-gray-50"
          >
            Ne pas modifier
          </button>
          <button
            type="button"
            onClick={handleUpdate}
            disabled={saving}
            className="rounded-md bg-gray-900 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-gray-800 disabled:opacity-40"
          >
            Mettre à jour
          </button>
        </div>
      </div>
    </Modal>
  );
}
