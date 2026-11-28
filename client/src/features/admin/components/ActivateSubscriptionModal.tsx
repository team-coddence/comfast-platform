import { useState } from "react";
import type { FormEvent } from "react";
import { X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { TextAreaField, TextField } from "@/components/ui/Field";
import { formatFCFA } from "@/lib/format";
import { errorMessage } from "@/lib/axios";
import type { AdminSubscription } from "@/features/admin/admin.api";

interface ActivateSubscriptionModalProps {
  subscription: AdminSubscription;
  onClose: () => void;
  onActivate: (input: { paymentReference?: string; note?: string }) => Promise<void>;
}

export function ActivateSubscriptionModal({ subscription, onClose, onActivate }: ActivateSubscriptionModalProps) {
  const [paymentReference, setPaymentReference] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onActivate({ paymentReference: paymentReference || undefined, note: note || undefined });
    } catch (caught) {
      setError(errorMessage(caught));
      setSaving(false);
    }
  };

  return (
    <Modal onClose={onClose} label="Activer l'abonnement" className="w-[460px] max-w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0px_12px_24px_0px_rgba(15,23,42,0.07)]">
      <form onSubmit={handleSubmit}>
        <div className="flex items-center justify-between px-5 pt-4">
          <p className="text-[14px] font-semibold text-gray-900">Activer l'abonnement</p>
          <button type="button" onClick={onClose} aria-label="Fermer" className="flex size-6 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200">
            <X className="size-3" />
          </button>
        </div>
        <div className="flex flex-col gap-4 px-5 pb-5 pt-3">
          <p className="text-[13px] text-gray-600">
            Offre <strong>{subscription.plan.name}</strong> pour « {subscription.workspace?.name ?? "espace supprimé"} » —{" "}
            {formatFCFA(subscription.amount)} / {subscription.billingCycle === "yearly" ? "an" : "mois"}. La période démarre maintenant.
          </p>
          <TextField label="Référence du paiement" value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} placeholder="Ex. MTN MoMo 0197000000, virement n° 1234" autoFocus />
          <TextAreaField label="Note interne" value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
          {error && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>Annuler</Button>
            <Button type="submit" variant="primary" loading={saving}>Activer</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
