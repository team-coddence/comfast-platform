import { AlertTriangle, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({ title, message, confirmLabel = "Confirmer", danger, loading, onConfirm, onClose }: ConfirmDialogProps) {
  return (
    <Modal onClose={onClose} label={title} className="w-[420px] max-w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0px_12px_24px_0px_rgba(15,23,42,0.07)]">
      <div className="flex items-start justify-between px-5 pt-4">
        <span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${danger ? "bg-red-50" : "bg-gray-100"}`}>
          <AlertTriangle className={`size-4 ${danger ? "text-red-600" : "text-gray-700"}`} />
        </span>
        <button type="button" onClick={onClose} aria-label="Fermer" className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200">
          <X className="size-3" />
        </button>
      </div>
      <div className="flex flex-col gap-2 px-5 pb-5 pt-3">
        <p className="text-[14px] font-semibold text-gray-900">{title}</p>
        <p className="text-[13px] text-gray-500">{message}</p>
        <div className="flex justify-end gap-2 pt-3">
          <Button variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button variant={danger ? "danger" : "dark"} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
