import { useState } from "react";
import { Globe, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";

const DISMISSED_KEY = "comfast:timezone-modal-dismissed";

function detectTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Paris";
  } catch {
    return "Europe/Paris";
  }
}

function wasDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) === "true";
  } catch {
    return false;
  }
}

/** Popup auto-affiché une fois (par navigateur) pour proposer d'aligner le fuseau horaire du compte. */
export function TimezoneModal() {
  const [open, setOpen] = useState(() => !wasDismissed());
  const [dontAskAgain, setDontAskAgain] = useState(false);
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

  const handleUpdate = () => {
    // TODO: persister le fuseau horaire choisi côté API/paramètres utilisateur.
    try {
      localStorage.setItem(DISMISSED_KEY, "true");
    } catch {
      // Stockage indisponible.
    }
    setOpen(false);
  };

  if (!open) return null;

  return (
    <Modal onClose={dismiss} className="w-[420px] max-w-[95vw] overflow-hidden rounded-xl bg-white shadow-2xl">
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
          ultérieurement dans les <span className="text-gray-700 underline">paramètres</span>.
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
            Don't update
          </button>
          <button
            type="button"
            onClick={handleUpdate}
            className="rounded-md bg-gray-900 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-gray-800"
          >
            Update timezone
          </button>
        </div>
      </div>
    </Modal>
  );
}
