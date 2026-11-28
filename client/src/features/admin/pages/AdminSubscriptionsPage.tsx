import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Pagination } from "@/components/shared/Pagination";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/useToast";
import { ActivateSubscriptionModal } from "@/features/admin/components/ActivateSubscriptionModal";
import { AssignPlanModal } from "@/features/admin/components/AssignPlanModal";
import { activateSubscription, assignSubscription, cancelAdminSubscription, listAdminSubscriptions, type AdminSubscription } from "@/features/admin/admin.api";
import { SUBSCRIPTION_STATUS } from "@/features/subscription/status";
import { errorMessage } from "@/lib/axios";
import { formatDate, formatFCFA } from "@/lib/format";

const PAGE_SIZE = 20;
const FILTERS = [
  { value: "pending", label: "En attente" },
  { value: "active", label: "Actifs" },
  { value: "", label: "Tous" },
];

export function AdminSubscriptionsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "pending";
  const [page, setPage] = useState(1);
  const [toActivate, setToActivate] = useState<AdminSubscription | null>(null);
  const [toCancel, setToCancel] = useState<AdminSubscription | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);

  const subscriptions = useQuery({
    queryKey: ["admin", "subscriptions", status, page],
    queryFn: () => listAdminSubscriptions({ status: status || undefined, page, page_size: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin"] });

  const activate = useMutation({
    mutationFn: ({ id, input }: { id: string; input: { paymentReference?: string; note?: string } }) => activateSubscription(id, input),
    onSuccess: () => { refresh(); toast.success("Abonnement activé. Le client a été prévenu."); setToActivate(null); },
  });
  const cancel = useMutation({
    mutationFn: (id: string) => cancelAdminSubscription(id),
    onSuccess: () => { refresh(); toast.success("Abonnement annulé."); setToCancel(null); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const assign = useMutation({
    mutationFn: assignSubscription,
    onSuccess: () => { refresh(); toast.success("Offre attribuée et activée."); setAssignOpen(false); },
  });

  const columns: Column<AdminSubscription>[] = [
    {
      key: "workspace",
      header: "Espace de travail",
      render: (s) => (
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-semibold text-gray-900">{s.workspace?.name ?? "Espace supprimé"}</span>
          <span className="truncate text-[11px] text-gray-400">{s.requestedBy ? `Demandé par ${s.requestedBy.name}` : ""}</span>
        </div>
      ),
    },
    { key: "plan", header: "Offre", width: "w-[130px]", render: (s) => s.plan.name },
    { key: "amount", header: "Montant", width: "w-[160px]", render: (s) => `${formatFCFA(s.amount)} / ${s.billingCycle === "yearly" ? "an" : "mois"}` },
    { key: "period", header: "Période", width: "w-[210px]", render: (s) => (s.currentPeriodEnd ? `${formatDate(s.currentPeriodStart!)} → ${formatDate(s.currentPeriodEnd)}` : `Demandé le ${formatDate(s.createdAt)}`) },
    { key: "ref", header: "Paiement", width: "w-[160px]", hideOnMobile: true, render: (s) => s.paymentReference || "—" },
    { key: "status", header: "Statut", width: "w-[110px]", render: (s) => <Badge tone={SUBSCRIPTION_STATUS[s.status].tone}>{SUBSCRIPTION_STATUS[s.status].label}</Badge> },
    {
      key: "actions",
      header: "",
      width: "w-[180px]",
      align: "right",
      render: (s) => (
        <div className="flex justify-end gap-1">
          {s.status === "pending" && <Button size="sm" onClick={() => setToActivate(s)}>Activer</Button>}
          {(s.status === "pending" || s.status === "active") && (
            <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => setToCancel(s)}>
              Annuler
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4 pb-8">
      <PageHeader
        title="Abonnements"
        description="Activez les demandes après réception du paiement, ou attribuez une offre directement."
        actions={
          <Button variant="dark" onClick={() => setAssignOpen(true)}>
            <Plus className="size-3.5" />
            Attribuer une offre
          </Button>
        }
      />
      <div className="flex flex-col gap-3 px-4 md:px-8">
        <div role="tablist" aria-label="Filtrer par statut" className="flex gap-1">
          {FILTERS.map(({ value, label }) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={status === value}
              onClick={() => {
                setParams(value ? { status: value } : { status: "" });
                setPage(1);
              }}
              className={`rounded-md px-2.5 py-1.5 text-[13px] transition-colors ${status === value ? "bg-gray-800 font-semibold text-white" : "font-medium text-[#6b6b6b] hover:bg-gray-100"}`}
            >
              {label}
            </button>
          ))}
        </div>
        {subscriptions.isError ? (
          <ErrorState error={subscriptions.error} onRetry={() => subscriptions.refetch()} />
        ) : (
          <>
            <DataTable
              columns={columns}
              rows={subscriptions.data?.results ?? []}
              rowKey={(s) => s._id}
              loading={subscriptions.isPending}
              empty={<EmptyState icon={CreditCard} title={status === "pending" ? "Aucune demande en attente" : "Aucun abonnement"} />}
            />
            {subscriptions.data && <Pagination page={page} pageSize={PAGE_SIZE} count={subscriptions.data.count} onChange={setPage} />}
          </>
        )}
      </div>
      {toActivate && (
        <ActivateSubscriptionModal
          subscription={toActivate}
          onClose={() => setToActivate(null)}
          onActivate={(input) => activate.mutateAsync({ id: toActivate._id, input }).then(() => undefined)}
        />
      )}
      {toCancel && (
        <ConfirmDialog
          danger
          title="Annuler cet abonnement ?"
          message={toCancel.status === "active" ? "L'espace repasse immédiatement sur l'offre gratuite." : "La demande sera refusée et le client prévenu."}
          confirmLabel="Annuler l'abonnement"
          loading={cancel.isPending}
          onConfirm={() => cancel.mutate(toCancel._id)}
          onClose={() => setToCancel(null)}
        />
      )}
      {assignOpen && <AssignPlanModal onClose={() => setAssignOpen(false)} onAssign={(input) => assign.mutateAsync(input).then(() => undefined)} />}
    </div>
  );
}
