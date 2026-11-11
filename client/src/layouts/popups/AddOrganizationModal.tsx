import { useState } from "react";
import { ChevronDown, CircleQuestionMark, UserPlus, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";

interface AddOrganizationModalProps {
  onClose: () => void;
  onSubmit: (name: string) => void;
}

export function AddOrganizationModal({ onClose, onSubmit }: AddOrganizationModalProps) {
  const [name, setName] = useState("");
  const [access, setAccess] = useState<"link" | "invite">("link");

  const handleSubmit = () => {
    if (!name.trim()) return;
    onSubmit(name.trim());
  };

  return (
    <Modal
      onClose={onClose}
      className="w-[440px] max-w-[95vw] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0px_12px_24px_0px_rgba(15,23,42,0.07)]"
    >
      <div className="flex items-start justify-between px-5 pt-4">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gray-100">
            <UserPlus className="size-4 text-gray-700" />
          </span>
          <div>
            <p className="text-[14px] font-semibold text-gray-900">Ajouter une organisation</p>
            <p className="text-[12px] text-gray-500">Collaborate with members on this project.</p>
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
            <CircleQuestionMark className="size-3.5 text-gray-400" />
          </div>
          <input
            id="org-name"
            autoFocus
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && handleSubmit()}
            placeholder="Ex: Comfast Agency"
            className="w-full rounded-md border border-gray-200 px-3 py-2 text-[14px] text-gray-900 outline-none focus:border-gray-400"
          />
        </div>

        <div className="flex flex-col gap-1.5 rounded-md border border-dashed border-gray-200 p-3">
          <button
            type="button"
            onClick={() => setAccess((current) => (current === "link" ? "invite" : "link"))}
            className="flex items-center gap-1 text-[12px] font-medium text-gray-900"
          >
            {access === "link" ? "Members with link" : "Invitation uniquement"}
            <ChevronDown className="size-3 text-gray-500" />
          </button>
          <p className="text-[11px] text-gray-400">
            {access === "link"
              ? "Members who have the link have access to this project."
              : "Seuls les membres invités par e-mail auront accès à ce projet."}
          </p>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!name.trim()}
            className="rounded-md bg-[#01af3e] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#019636] disabled:opacity-40"
          >
            Ajouter
          </button>
        </div>
      </div>
    </Modal>
  );
}
