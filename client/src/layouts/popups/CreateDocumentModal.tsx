import { useState } from "react";
import { X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";

interface CreateDocumentModalProps {
  onClose: () => void;
  // TODO: brancher sur le vrai backend documents (création + navigation vers l'éditeur).
  onSubmit?: (input: { title: string; isPrivate: boolean }) => void;
}

export function CreateDocumentModal({ onClose, onSubmit }: CreateDocumentModalProps) {
  const [title, setTitle] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);

  const handleSubmit = () => {
    onSubmit?.({ title: title.trim(), isPrivate });
    onClose();
  };

  return (
    <Modal
      onClose={onClose}
      className="w-[480px] max-w-[95vw] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0px_12px_24px_0px_rgba(15,23,42,0.07)]"
    >
      <div className="flex items-center justify-between px-4 pb-2 pt-3">
        <div className="flex items-center gap-2">
          <span className="border-b-2 border-gray-900 pb-1 text-[13px] font-semibold text-gray-900">Document</span>
          <span className="pb-1 text-[13px] text-gray-400">Mes documents</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="flex size-6 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200"
        >
          <X className="size-3" />
        </button>
      </div>

      <div className="flex flex-col gap-1 px-4 pb-4 pt-2">
        <input
          autoFocus
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && handleSubmit()}
          placeholder="Donner un nom à ce document..."
          className="w-full bg-transparent text-[18px] font-semibold text-gray-900 outline-none placeholder:font-normal placeholder:text-gray-400"
        />
        <p className="text-[13px] text-gray-400">Écrivez quelque chose ou tapez « / » pour les commandes</p>
      </div>

      <div className="h-px w-full bg-gray-200" />

      <div className="flex items-center justify-between px-4 py-3">
        <label className="flex items-center gap-2 text-[13px] text-gray-600">
          <button
            type="button"
            role="switch"
            aria-checked={isPrivate}
            onClick={() => setIsPrivate((current) => !current)}
            className={`relative h-5 w-9 rounded-full transition-colors ${isPrivate ? "bg-gray-900" : "bg-gray-200"}`}
          >
            <span
              className={`absolute top-0.5 size-4 rounded-full bg-white transition-transform ${
                isPrivate ? "translate-x-[18px]" : "translate-x-0.5"
              }`}
            />
          </button>
          Privé
        </label>
        <button
          type="button"
          onClick={handleSubmit}
          className="rounded-md bg-gray-900 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-gray-800"
        >
          Créer un document
        </button>
      </div>
    </Modal>
  );
}
