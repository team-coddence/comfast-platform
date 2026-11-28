import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { formatFCFA } from "@/lib/format";
import type { Plan } from "@/types/api";

interface PlanCardProps {
  plan: Plan;
  cycle: "monthly" | "yearly";
  action?: ReactNode;
  current?: boolean;
}

/** Carte d'offre partagée par la landing, la modale d'upgrade et la page Abonnement. */
export function PlanCard({ plan, cycle, action, current }: PlanCardProps) {
  const price = cycle === "yearly" ? plan.priceYearly : plan.priceMonthly;
  return (
    <div className={`flex flex-col gap-4 rounded-xl border bg-white p-4 ${plan.highlighted ? "border-[#1070ff]" : "border-gray-200"}`}>
      <div className="flex items-center gap-2">
        <p className="text-[14px] font-semibold text-gray-900">{plan.name}</p>
        {plan.highlighted && <span className="rounded-full bg-[#1070ff]/10 px-2 py-0.5 text-[10px] font-semibold text-[#1070ff]">Le plus choisi</span>}
        {current && <span className="rounded-full bg-[#e6f4ea] px-2 py-0.5 text-[10px] font-semibold text-[#059669]">Offre actuelle</span>}
      </div>
      {plan.description && <p className="text-[12px] text-gray-500">{plan.description}</p>}
      <p className="text-gray-900">
        {price === 0 ? (
          <span className="text-[22px] font-bold">Gratuit</span>
        ) : (
          <>
            <span className="text-[22px] font-bold">{formatFCFA(price)}</span>
            <span className="text-[12px] text-gray-500"> / {cycle === "yearly" ? "an" : "mois"}</span>
          </>
        )}
      </p>
      {action}
      <ul className="flex flex-col gap-2 border-t border-gray-100 pt-3">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-center gap-2 text-[12px] text-gray-600">
            <Check className="size-3.5 shrink-0 text-[#01af3e]" />
            {feature}
          </li>
        ))}
      </ul>
    </div>
  );
}
