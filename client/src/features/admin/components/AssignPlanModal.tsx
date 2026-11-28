import { useState } from "react";
import type { FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { SelectField, TextField } from "@/components/ui/Field";
import { listAdminPlans, listAdminWorkspaces } from "@/features/admin/admin.api";
import { errorMessage } from "@/lib/axios";
import { formatFCFA } from "@/lib/format";

interface AssignPlanModalProps {
  onClose: () => void;
  onAssign: (input: { workspace: string; plan: string; billingCycle: string; paymentReference?: string }) => Promise<void>;
}

/** Attribue directement une offre à un espace (paiement reçu hors plateforme). */
export function AssignPlanModal({ onClose, onAssign }: AssignPlanModalProps) {
  const [search, setSearch] = useState("");
  const [workspace, setWorkspace] = useState("");
  const [plan, setPlan] = useState("");
  const [billingCycle, setBillingCycle] = useState("monthly");
  const [paymentReference, setPaymentReference] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const workspaces = useQuery({ queryKey: ["admin", "workspaces", search], queryFn: () => listAdminWorkspaces({ search, page: 1, page_size: 20 }) });
  const plans = useQuery({ queryKey: ["admin", "plans"], queryFn: listAdminPlans });

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onAssign({ workspace, plan, billingCycle, paymentReference: paymentReference || undefined });
    } catch (caught) {
      setError(errorMessage(caught));
      setSaving(false);
    }
  };

  return (
    <Modal onClose={onClose} label="Attribuer une offre" className="w-[480px] max-w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0px_12px_24px_0px_rgba(15,23,42,0.07)]">
      <form onSubmit={handleSubmit}>
        <div className="flex items-center justify-between px-5 pt-4">
          <p className="text-[14px] font-semibold text-gray-900">Attribuer une offre</p>
          <button type="button" onClick={onClose} aria-label="Fermer" className="flex size-6 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200">
            <X className="size-3" />
          </button>
        </div>
        <div className="flex flex-col gap-4 px-5 pb-5 pt-3">
          <TextField label="Rechercher un espace de travail" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nom de l'espace" autoFocus />
          <SelectField label="Espace de travail" required value={workspace} onChange={(e) => setWorkspace(e.target.value)}>
            <option value="">{workspaces.isPending ? "Chargement…" : "Choisir…"}</option>
            {workspaces.data?.results.map((w) => (
              <option key={w._id} value={w._id}>
                {w.name}{w.owner ? ` — ${w.owner.name}` : ""} ({w.plan?.name ?? "—"})
              </option>
            ))}
          </SelectField>
          <div className="grid grid-cols-2 gap-3">
            <SelectField label="Offre" required value={plan} onChange={(e) => setPlan(e.target.value)}>
              <option value="">Choisir…</option>
              {plans.data?.map((p) => (
                <option key={p._id} value={p.code}>{p.name} — {formatFCFA(p.priceMonthly)}/mois</option>
              ))}
            </SelectField>
            <SelectField label="Facturation" value={billingCycle} onChange={(e) => setBillingCycle(e.target.value)}>
              <option value="monthly">Mensuelle</option>
              <option value="yearly">Annuelle</option>
            </SelectField>
          </div>
          <TextField label="Référence du paiement" value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} placeholder="Ex. Moov Money 0195000000" />
          {error && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>Annuler</Button>
            <Button type="submit" variant="primary" loading={saving} disabled={!workspace || !plan}>Attribuer et activer</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
