import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { ErrorState } from "@/components/shared/ErrorState";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/useToast";
import { PlanFormModal } from "@/features/admin/components/PlanFormModal";
import { createPlan, listAdminPlans, updatePlan } from "@/features/admin/admin.api";
import { formatFCFA } from "@/lib/format";
import type { Plan } from "@/types/api";

const limit = (value: number | null) => (value === null ? "∞" : String(value));

export function AdminPlansPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Plan | "new" | null>(null);
  const plans = useQuery({ queryKey: ["admin", "plans"], queryFn: listAdminPlans });

  const save = useMutation({
    mutationFn: (input: Partial<Plan>) => (editing && editing !== "new" ? updatePlan(editing._id, input) : createPlan(input)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "plans"] });
      queryClient.invalidateQueries({ queryKey: ["plans"] });
      toast.success(editing === "new" ? "Offre créée." : "Offre enregistrée.");
      setEditing(null);
    },
  });

  const columns: Column<Plan>[] = [
    {
      key: "name",
      header: "Offre",
      render: (p) => (
        <div className="flex flex-col">
          <span className="flex items-center gap-2 font-semibold text-gray-900">
            {p.name}
            {p.isDefault && <Badge>Par défaut</Badge>}
            {p.highlighted && <Badge tone="blue">Mise en avant</Badge>}
          </span>
          <span className="text-[11px] text-gray-400">{p.code}</span>
        </div>
      ),
    },
    { key: "monthly", header: "Mensuel", width: "w-[130px]", render: (p) => formatFCFA(p.priceMonthly) },
    { key: "yearly", header: "Annuel", width: "w-[140px]", render: (p) => formatFCFA(p.priceYearly) },
    { key: "limits", header: "Comptes · Posts · IA · Membres", width: "w-[220px]", render: (p) => [p.limits.socialAccounts, p.limits.postsPerMonth, p.limits.aiGenerationsPerMonth, p.limits.members].map(limit).join(" · ") },
    { key: "active", header: "Statut", width: "w-[110px]", render: (p) => (p.isActive ? <Badge tone="green">Proposée</Badge> : <Badge>Masquée</Badge>) },
    { key: "actions", header: "", width: "w-[100px]", align: "right", render: (p) => <Button variant="ghost" size="sm" onClick={() => setEditing(p)}>Modifier</Button> },
  ];

  return (
    <div className="flex flex-col gap-4 pb-8">
      <PageHeader
        title="Offres"
        description="Prix en FCFA et limites appliquées à chaque espace de travail."
        actions={
          <Button variant="dark" onClick={() => setEditing("new")}>
            <Plus className="size-3.5" />
            Nouvelle offre
          </Button>
        }
      />
      <div className="px-4 md:px-8">
        {plans.isError ? (
          <ErrorState error={plans.error} onRetry={() => plans.refetch()} />
        ) : (
          <DataTable columns={columns} rows={plans.data ?? []} rowKey={(p) => p._id} loading={plans.isPending} onRowClick={setEditing} />
        )}
      </div>
      {editing && (
        <PlanFormModal
          plan={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSave={(input) => save.mutateAsync(input).then(() => undefined)}
        />
      )}
    </div>
  );
}
