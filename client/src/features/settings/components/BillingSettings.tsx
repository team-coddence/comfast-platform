import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { ErrorState } from "@/components/shared/ErrorState";
import { Badge } from "@/components/ui/Badge";
import { SUBSCRIPTION_STATUS } from "@/features/subscription/status";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/useToast";
import { SettingsCard } from "@/features/settings/components/SettingsCard";
import { CycleToggle } from "@/features/subscription/CycleToggle";
import { PlanCard } from "@/features/subscription/PlanCard";
import { cancelSubscriptionRequest, getSubscription, getSubscriptionHistory, listPlans, requestSubscription } from "@/features/subscription/subscription.api";
import { hasRole, useWorkspace } from "@/features/workspaces/useWorkspace";
import { errorMessage } from "@/lib/axios";
import { formatDate, formatFCFA, formatNumber } from "@/lib/format";
import type { QuotaKind, Subscription } from "@/types/api";

const QUOTA_LABELS: Record<QuotaKind, string> = {
  socialAccounts: "Comptes sociaux",
  postsPerMonth: "Publications ce mois-ci",
  aiGenerationsPerMonth: "Générations IA ce mois-ci",
  members: "Membres (invitations comprises)",
};

const planName = (subscription: Subscription) => subscription.plan.name;

export function BillingSettings() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { current } = useWorkspace();
  const isAdmin = hasRole(current?.role, "admin");
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");

  const overview = useQuery({ queryKey: ["subscription"], queryFn: getSubscription });
  const plans = useQuery({ queryKey: ["plans"], queryFn: listPlans });
  const history = useQuery({ queryKey: ["subscription", "history"], queryFn: getSubscriptionHistory });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["subscription"] });
  const request = useMutation({
    mutationFn: (plan: string) => requestSubscription({ plan, billingCycle: cycle }),
    onSuccess: (result) => { refresh(); toast.success(result.message); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const cancel = useMutation({
    mutationFn: cancelSubscriptionRequest,
    onSuccess: () => { refresh(); toast.success("Demande retirée."); },
    onError: (error) => toast.error(errorMessage(error)),
  });

  if (overview.isPending) return <Skeleton className="h-[420px]" />;
  if (overview.isError) return <ErrorState error={overview.error} onRetry={() => overview.refetch()} />;

  const { plan, subscription, pendingRequest, usage, periodResetsAt } = overview.data;

  const historyColumns: Column<Subscription>[] = [
    { key: "plan", header: "Offre", render: (s) => <span className="font-semibold text-gray-900">{planName(s)}</span> },
    { key: "amount", header: "Montant", width: "w-[160px]", render: (s) => `${formatFCFA(s.amount)} / ${s.billingCycle === "yearly" ? "an" : "mois"}` },
    { key: "period", header: "Période", width: "w-[220px]", render: (s) => (s.currentPeriodStart && s.currentPeriodEnd ? `${formatDate(s.currentPeriodStart)} → ${formatDate(s.currentPeriodEnd)}` : "—") },
    { key: "status", header: "Statut", width: "w-[120px]", render: (s) => <Badge tone={SUBSCRIPTION_STATUS[s.status].tone}>{SUBSCRIPTION_STATUS[s.status].label}</Badge> },
  ];

  return (
    <div className="flex flex-col gap-4">
      <SettingsCard
        title={`Offre ${plan.name}`}
        description={
          subscription?.currentPeriodEnd
            ? `Active jusqu'au ${formatDate(subscription.currentPeriodEnd)} — ${formatFCFA(subscription.amount)} / ${subscription.billingCycle === "yearly" ? "an" : "mois"}.`
            : "Offre gratuite. Les compteurs mensuels se réinitialisent le " + formatDate(periodResetsAt) + "."
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(Object.keys(QUOTA_LABELS) as QuotaKind[]).map((kind) => {
            const { used, limit } = usage[kind];
            const ratio = limit ? Math.min(used / limit, 1) : 0;
            return (
              <div key={kind} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[12px] font-medium">
                  <span className="text-gray-600">{QUOTA_LABELS[kind]}</span>
                  <span className="text-gray-400">{limit === null ? `${formatNumber(used)} · illimité` : `${formatNumber(used)} sur ${formatNumber(limit)}`}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200">
                  <div className={`h-1.5 rounded-full ${ratio >= 1 ? "bg-red-500" : "bg-gray-900"}`} style={{ width: `${limit === null ? 0 : ratio * 100}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </SettingsCard>

      {pendingRequest && (
        <div className="flex flex-col gap-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center">
          <Clock className="size-5 shrink-0 text-amber-700" />
          <p className="flex-1 text-[13px] text-amber-800">
            Demande d'offre <strong>{planName(pendingRequest)}</strong> ({formatFCFA(pendingRequest.amount)} / {pendingRequest.billingCycle === "yearly" ? "an" : "mois"}) en attente d'activation.
            Un administrateur Comfast l'activera à réception de votre paiement (Mobile Money ou virement).
          </p>
          {isAdmin && <Button variant="secondary" size="sm" onClick={() => cancel.mutate()} loading={cancel.isPending}>Retirer la demande</Button>}
        </div>
      )}

      <SettingsCard title="Changer d'offre" description={isAdmin ? "Choisissez une offre : la demande est transmise à l'équipe Comfast." : "Seuls les administrateurs de l'espace peuvent changer d'offre."}>
        <div className="flex flex-col gap-4">
          <CycleToggle value={cycle} onChange={setCycle} />
          {plans.isPending ? (
            <Skeleton className="h-[300px]" />
          ) : plans.isError ? (
            <ErrorState error={plans.error} onRetry={() => plans.refetch()} />
          ) : (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
              {plans.data.map((item) => {
                const isCurrent = item.code === plan.code;
                const isPending = pendingRequest?.plan.code === item.code;
                return (
                  <PlanCard
                    key={item._id}
                    plan={item}
                    cycle={cycle}
                    current={isCurrent}
                    action={
                      <Button
                        variant={item.highlighted ? "primary" : "dark"}
                        disabled={!isAdmin || isCurrent || item.priceMonthly === 0 || isPending}
                        loading={request.isPending && request.variables === item.code}
                        onClick={() => request.mutate(item.code)}
                        className="w-full"
                      >
                        {isCurrent ? "Offre actuelle" : isPending ? "Demande envoyée" : item.priceMonthly === 0 ? "Offre gratuite" : "Demander cette offre"}
                      </Button>
                    }
                  />
                );
              })}
            </div>
          )}
        </div>
      </SettingsCard>

      <SettingsCard title="Historique">
        {history.isError ? (
          <ErrorState error={history.error} onRetry={() => history.refetch()} />
        ) : (
          <DataTable
            columns={historyColumns}
            rows={history.data ?? []}
            rowKey={(s) => s._id}
            loading={history.isPending}
            empty={<p className="py-4 text-center text-[13px] text-gray-400">Aucun abonnement pour le moment.</p>}
          />
        )}
      </SettingsCard>
    </div>
  );
}
