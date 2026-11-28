import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/shared/ErrorState";
import { CycleToggle } from "@/features/subscription/CycleToggle";
import { PlanCard } from "@/features/subscription/PlanCard";
import { getSubscription, listPlans, requestSubscription } from "@/features/subscription/subscription.api";
import { hasRole, useWorkspace } from "@/features/workspaces/useWorkspace";
import { errorMessage } from "@/lib/axios";
import { formatFCFA } from "@/lib/format";
import type { Plan } from "@/types/api";

interface UpgradePlanModalProps {
  onClose: () => void;
}

/** Choix d'une offre → confirmation → demande transmise à l'équipe Comfast, qui l'active après paiement. */
export function UpgradePlanModal({ onClose }: UpgradePlanModalProps) {
  const queryClient = useQueryClient();
  const { current } = useWorkspace();
  const isAdmin = hasRole(current?.role, "admin");
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [selected, setSelected] = useState<Plan | null>(null);

  const plans = useQuery({ queryKey: ["plans"], queryFn: listPlans });
  const overview = useQuery({ queryKey: ["subscription"], queryFn: getSubscription });
  const request = useMutation({
    mutationFn: (plan: Plan) => requestSubscription({ plan: plan.code, billingCycle: cycle }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["subscription"] }),
  });

  const closeButton = (
    <button
      type="button"
      onClick={onClose}
      aria-label="Fermer"
      className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200"
    >
      <X className="size-3" />
    </button>
  );

  if (selected) {
    const price = cycle === "yearly" ? selected.priceYearly : selected.priceMonthly;
    return (
      <Modal onClose={onClose} label="Confirmer la demande" className="w-[560px] max-w-full overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between px-5 pt-4">
          {!request.isSuccess ? (
            <button type="button" onClick={() => setSelected(null)} className="text-[13px] text-gray-500 hover:text-gray-900">
              Retour
            </button>
          ) : (
            <span />
          )}
          {closeButton}
        </div>

        <div className="flex flex-col items-center gap-6 px-5 py-8 text-center sm:px-10 sm:py-10">
          {request.isSuccess ? (
            <>
              <CheckCircle2 className="size-10 text-[#01af3e]" />
              <p className="text-[16px] font-semibold text-gray-900 sm:text-[18px]">Demande envoyée</p>
              <p className="max-w-sm text-[13px] text-gray-500">{request.data.message}</p>
              <Link to="/settings/billing" onClick={onClose} className="w-full max-w-[380px] rounded-md bg-gray-900 py-2.5 text-[13px] font-semibold text-white hover:bg-gray-800">
                Voir mon abonnement
              </Link>
            </>
          ) : (
            <>
              <p className="text-[16px] font-semibold text-gray-900 sm:text-[18px]">Passer à l'offre {selected.name} ?</p>
              <p className="max-w-sm text-[13px] text-gray-500">
                {formatFCFA(price)} / {cycle === "yearly" ? "an" : "mois"} pour « {current?.name} ». Après votre demande, l'équipe Comfast vous contacte pour le
                paiement (Mobile Money ou virement), puis active l'offre.
              </p>
              <CycleToggle value={cycle} onChange={setCycle} />
              {request.isError && <p role="alert" className="w-full max-w-[380px] rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">{errorMessage(request.error)}</p>}
              <Button variant="dark" onClick={() => request.mutate(selected)} loading={request.isPending} className="w-full max-w-[380px] py-2.5">
                Envoyer la demande
              </Button>
            </>
          )}
        </div>
      </Modal>
    );
  }

  const currentCode = overview.data?.plan.code;
  const pendingCode = overview.data?.pendingRequest?.plan.code;

  return (
    <Modal onClose={onClose} label="Choisir une offre" className="w-[860px] max-w-full overflow-hidden rounded-xl bg-white shadow-2xl">
      <div className="flex items-center justify-between gap-3 px-4 pt-5 sm:px-6">
        <p className="text-[16px] font-semibold text-gray-900 sm:text-[18px]">Quelle offre souhaitez-vous ?</p>
        {closeButton}
      </div>
      <div className="px-4 pt-4 sm:px-6">
        <CycleToggle value={cycle} onChange={setCycle} />
        {!isAdmin && <p className="mt-3 text-[12px] text-gray-500">Seuls les administrateurs de l'espace peuvent changer d'offre.</p>}
      </div>

      {plans.isPending ? (
        <div className="grid grid-cols-1 gap-4 p-4 sm:p-6 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-[300px]" />)}
        </div>
      ) : plans.isError ? (
        <div className="p-4 sm:p-6">
          <ErrorState error={plans.error} onRetry={() => plans.refetch()} title="Impossible de charger les offres" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 p-4 sm:p-6 md:grid-cols-3">
          {plans.data.map((plan) => {
            const isCurrent = plan.code === currentCode;
            const isPending = plan.code === pendingCode;
            return (
              <PlanCard
                key={plan._id}
                plan={plan}
                cycle={cycle}
                current={isCurrent}
                action={
                  <button
                    type="button"
                    onClick={() => setSelected(plan)}
                    disabled={!isAdmin || isCurrent || isPending || plan.priceMonthly === 0}
                    className={`w-full rounded-md py-2 text-[13px] font-semibold disabled:opacity-70 ${
                      isCurrent ? "bg-[#01af3e] text-white" : plan.highlighted ? "bg-[#1070ff] text-white hover:bg-[#0d5fdb]" : "bg-gray-900 text-white hover:bg-gray-800"
                    }`}
                  >
                    {isCurrent ? "Offre actuelle" : isPending ? "Demande envoyée" : plan.priceMonthly === 0 ? "Offre gratuite" : "Choisir cette offre"}
                  </button>
                }
              />
            );
          })}
        </div>
      )}
    </Modal>
  );
}
