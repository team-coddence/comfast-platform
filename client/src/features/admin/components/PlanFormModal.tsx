import { useState } from "react";
import type { FormEvent } from "react";
import { X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { TextAreaField, TextField } from "@/components/ui/Field";
import { ApiError, errorMessage } from "@/lib/axios";
import type { Plan, PlanLimits } from "@/types/api";

interface PlanFormModalProps {
  plan?: Plan;
  onClose: () => void;
  onSave: (input: Partial<Plan>) => Promise<void>;
}

const LIMITS: { key: keyof PlanLimits; label: string }[] = [
  { key: "socialAccounts", label: "Comptes sociaux" },
  { key: "postsPerMonth", label: "Publications / mois" },
  { key: "aiGenerationsPerMonth", label: "Générations IA / mois" },
  { key: "members", label: "Membres" },
];

const toLimitInput = (value: number | null | undefined) => (value === null || value === undefined ? "" : String(value));

export function PlanFormModal({ plan, onClose, onSave }: PlanFormModalProps) {
  const [form, setForm] = useState({
    code: plan?.code ?? "",
    name: plan?.name ?? "",
    description: plan?.description ?? "",
    priceMonthly: String(plan?.priceMonthly ?? 0),
    priceYearly: String(plan?.priceYearly ?? 0),
    features: (plan?.features ?? []).join("\n"),
    highlighted: plan?.highlighted ?? false,
    isActive: plan?.isActive ?? true,
    limits: Object.fromEntries(LIMITS.map(({ key }) => [key, toLimitInput(plan?.limits[key])])) as Record<keyof PlanLimits, string>,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<ApiError | Error | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave({
        code: form.code,
        name: form.name,
        description: form.description,
        priceMonthly: Number(form.priceMonthly),
        priceYearly: Number(form.priceYearly),
        features: form.features.split("\n").map((line) => line.trim()).filter(Boolean),
        highlighted: form.highlighted,
        isActive: form.isActive,
        limits: Object.fromEntries(LIMITS.map(({ key }) => [key, form.limits[key] === "" ? null : Number(form.limits[key])])) as unknown as PlanLimits,
      });
    } catch (caught) {
      setError(caught as Error);
      setSaving(false);
    }
  };

  const fieldError = (name: string) => (error instanceof ApiError ? error.field(name) : undefined);

  return (
    <Modal onClose={onClose} label={plan ? "Modifier l'offre" : "Nouvelle offre"} className="w-[560px] max-w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0px_12px_24px_0px_rgba(15,23,42,0.07)]">
      <form onSubmit={handleSubmit}>
        <div className="flex items-center justify-between px-5 pt-4">
          <p className="text-[14px] font-semibold text-gray-900">{plan ? `Modifier « ${plan.name} »` : "Nouvelle offre"}</p>
          <button type="button" onClick={onClose} aria-label="Fermer" className="flex size-6 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200">
            <X className="size-3" />
          </button>
        </div>
        <div className="flex flex-col gap-4 px-5 pb-5 pt-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField label="Nom" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={fieldError("name")} />
            <TextField label="Code" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} error={fieldError("code")} hint="Identifiant technique, ex. professional" disabled={plan?.isDefault} />
          </div>
          <TextField label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField label="Prix mensuel (FCFA)" type="number" min={0} step={1} inputMode="numeric" value={form.priceMonthly} onChange={(e) => setForm({ ...form, priceMonthly: e.target.value })} error={fieldError("priceMonthly")} />
            <TextField label="Prix annuel (FCFA)" type="number" min={0} step={1} inputMode="numeric" value={form.priceYearly} onChange={(e) => setForm({ ...form, priceYearly: e.target.value })} error={fieldError("priceYearly")} />
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-[12px] font-medium text-gray-700">Limites (vide = illimité)</legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {LIMITS.map(({ key, label }) => (
                <TextField
                  key={key}
                  label={label}
                  type="number"
                  min={0}
                  step={1}
                  placeholder="∞"
                  value={form.limits[key]}
                  onChange={(e) => setForm({ ...form, limits: { ...form.limits, [key]: e.target.value } })}
                  error={fieldError(`limits.${key}`)}
                />
              ))}
            </div>
          </fieldset>
          <TextAreaField label="Avantages affichés (un par ligne)" rows={4} value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} />
          <div className="flex flex-wrap gap-4 text-[13px] text-gray-700">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.highlighted} onChange={(e) => setForm({ ...form, highlighted: e.target.checked })} className="size-4" />
              Mise en avant (« Le plus choisi »)
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.isActive} disabled={plan?.isDefault} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="size-4" />
              Proposée aux clients
            </label>
          </div>
          {error && !(error instanceof ApiError && error.code === "validation_error") && (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">{errorMessage(error)}</p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>Annuler</Button>
            <Button type="submit" variant="dark" loading={saving}>Enregistrer</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
