import { useState } from "react";
import { CircleQuestionMark, UserPlus, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { errorMessage } from "@/lib/axios";

interface AddOrganizationModalProps {
  onClose: () => void;
  onSubmit: (name: string) => Promise<void>;
}

export function AddOrganizationModal({ onClose, onSubmit }: AddOrganizationModalProps) {
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(name.trim());
    } catch (caught) {
      setError(errorMessage(caught));
      setSubmitting(false);
    }
  };

  return (
    <Modal
      onClose={onClose}
      label="Ajouter une organisation"
      className="w-[440px] max-w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0px_12px_24px_0px_rgba(15,23,42,0.07)]"
    >
      <div className="flex items-start justify-between px-5 pt-4">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gray-100">
            <UserPlus className="size-4 text-gray-700" />
          </span>
          <div>
            <p className="text-[14px] font-semibold text-gray-900">Ajouter une organisation</p>
            <p className="text-[12px] text-gray-500">Un espace de travail séparé, avec ses comptes et ses publications.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200"
        >
          <X className="size-3" />
        </button>
      </div>

      <div className="flex flex-col gap-4 px-5 pb-5 pt-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            <label htmlFor="org-name" className="text-[12px] font-medium text-gray-700">
              Nom de l'organisation
            </label>
            <CircleQuestionMark className="size-3.5 text-gray-400" aria-hidden="true" />
          </div>
          <input
            id="org-name"
            autoFocus
            type="text"
            value={name}
            maxLength={60}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && handleSubmit()}
            placeholder="Ex : Agence Wémè Digital"
            className="w-full rounded-md border border-gray-200 px-3 py-2 text-[14px] text-gray-900 outline-none focus:border-gray-400"
          />
        </div>

        <div className="flex flex-col gap-1.5 rounded-md border border-dashed border-gray-200 p-3">
          <p className="text-[12px] font-medium text-gray-900">Accès sur invitation</p>
          <p className="text-[11px] text-gray-400">Vous en serez propriétaire. Invitez ensuite vos collègues depuis Paramètres → Membres.</p>
        </div>

        {error && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!name.trim() || submitting}
            className="rounded-md bg-[#01af3e] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#019636] disabled:opacity-40"
          >
            {submitting ? "Création…" : "Ajouter"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
