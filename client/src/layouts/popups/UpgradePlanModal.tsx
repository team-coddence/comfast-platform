import { useState } from "react";
import { Check, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import avatarPlaceholder from "@/assets/avatar-placeholder.jpg";

type Step = "plans" | "seats";
type Seats = "solo" | "team";

interface PriceRow {
  label: string;
  price: string;
  dotClassName: string;
}

interface PlanConfig {
  key: "starter" | "professional" | "organization";
  name: string;
  description: string;
  badge?: string;
  priceRows?: PriceRow[];
  freeNote?: string;
  cta: string;
  ctaDisabled?: boolean;
  ctaClassName: string;
  features: string[];
  footerLink?: string;
}

const PLANS: PlanConfig[] = [
  {
    key: "starter",
    name: "Starter",
    description: "Perfect for creators just getting started with social media automation.",
    freeNote: "Free, but limited features",
    cta: "Current plan",
    ctaDisabled: true,
    ctaClassName: "bg-[#01af3e] text-white",
    features: ["2 social accounts", "10 scheduled posts/month", "AI content (5 credits/mo)", "Basic dashboard"],
  },
  {
    key: "professional",
    name: "Professional",
    description: "Everything you need to grow and automate your social presence.",
    badge: "Most popular",
    priceRows: [
      { label: "Full", price: "$16/mo", dotClassName: "bg-[#7c3aed]" },
      { label: "Calendrier", price: "$3/mo", dotClassName: "bg-[#01af3e]" },
    ],
    cta: "Upgrade and choose seats",
    ctaClassName: "bg-[#1070ff] text-white hover:bg-[#0d5fdb]",
    features: ["Unlimited accounts", "Unlimited scheduling", "AI content (200 credits/mo)", "Priority support"],
  },
  {
    key: "organization",
    name: "Organization",
    description: "For teams and agencies managing multiple brands at scale.",
    priceRows: [
      { label: "Full", price: "$55/mo", dotClassName: "bg-[#7c3aed]" },
      { label: "Dev", price: "$25/mo", dotClassName: "bg-[#f59e0b]" },
      { label: "Collab", price: "$5/mo", dotClassName: "bg-[#1070ff]" },
    ],
    cta: "Upgrade and choose seats",
    ctaClassName: "bg-[#1070ff] text-white hover:bg-[#0d5fdb]",
    features: ["Everything in Pro", "5 team members", "Unlimited AI credits", "Dedicated support"],
    footerLink: "Or, contact sales",
  },
];

interface UpgradePlanModalProps {
  onClose: () => void;
}

export function UpgradePlanModal({ onClose }: UpgradePlanModalProps) {
  const [step, setStep] = useState<Step>("plans");
  const [seats, setSeats] = useState<Seats>("solo");

  const handleUpgrade = (plan: PlanConfig["key"]) => {
    if (plan === "starter") return;
    setStep("seats");
  };

  if (step === "seats") {
    return (
      <Modal onClose={onClose} className="w-[560px] max-w-[95vw] overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between px-5 pt-4">
          <button type="button" onClick={() => setStep("plans")} className="text-[13px] text-gray-500 hover:text-gray-900">
            Cancel
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200"
          >
            <X className="size-3" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-8 px-10 py-12">
          <p className="text-center text-[18px] font-semibold text-gray-900">Who are you upgrading to a Professional plan?</p>

          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setSeats("solo")}
              className={`flex w-[220px] flex-col items-center gap-3 rounded-xl border p-6 text-center transition-colors ${
                seats === "solo" ? "border-gray-900" : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <img src={avatarPlaceholder} alt="" className="size-10 rounded-full object-cover" />
              <div>
                <p className="text-[13px] font-semibold text-gray-900">Just me</p>
                <p className="text-[11px] text-gray-500">You can always invite people later</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSeats("team")}
              className={`flex w-[220px] flex-col items-center gap-3 rounded-xl border p-6 text-center transition-colors ${
                seats === "team" ? "border-gray-900" : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <div className="flex items-center">
                <img src={avatarPlaceholder} alt="" className="z-10 size-10 rounded-full border-2 border-white object-cover" />
                {[0, 1, 2].map((index) => (
                  <span
                    key={index}
                    className="-ml-2.5 flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-gray-300 bg-gray-50"
                  />
                ))}
              </div>
              <div>
                <p className="text-[13px] font-semibold text-gray-900">Me and my team</p>
                <p className="text-[11px] text-gray-500">Get seats for multiple people</p>
              </div>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full max-w-[380px] rounded-md bg-gray-900 py-2.5 text-[13px] font-semibold text-white hover:bg-gray-800"
          >
            Next: Seats and payment
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal onClose={onClose} className="w-[860px] max-w-[95vw] overflow-hidden rounded-xl bg-white shadow-2xl">
      <div className="flex items-center justify-between px-6 pt-5">
        <p className="text-[18px] font-semibold text-gray-900">Which plan and seats would you like?</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200"
        >
          <X className="size-3" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4 p-6">
        {PLANS.map((plan) => (
          <div key={plan.key} className="flex flex-col gap-4 rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-2">
              <p className="text-[14px] font-semibold text-gray-900">{plan.name}</p>
              {plan.badge && (
                <span className="rounded-full bg-[#1070ff]/10 px-2 py-0.5 text-[10px] font-semibold text-[#1070ff]">
                  {plan.badge}
                </span>
              )}
            </div>
            <p className="text-[12px] text-gray-500">{plan.description}</p>

            {plan.freeNote && <p className="text-[12px] font-medium text-gray-400">{plan.freeNote}</p>}
            {plan.priceRows && (
              <div className="flex flex-col gap-2">
                {plan.priceRows.map((row) => (
                  <div key={row.label} className="flex items-center justify-between rounded-md bg-gray-50 px-2.5 py-1.5">
                    <span className="flex items-center gap-1.5 text-[12px] font-medium text-gray-700">
                      <span className={`size-2 rounded-full ${row.dotClassName}`} />
                      {row.label}
                    </span>
                    <span className="text-[12px] text-gray-500">{row.price}</span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => handleUpgrade(plan.key)}
              disabled={plan.ctaDisabled}
              className={`w-full rounded-md py-2 text-[13px] font-semibold disabled:opacity-70 ${plan.ctaClassName}`}
            >
              {plan.cta}
            </button>
            {plan.footerLink && (
              <p className="-mt-2 text-center text-[11px] text-gray-400 underline">{plan.footerLink}</p>
            )}

            <div className="flex flex-col gap-2 border-t border-gray-100 pt-3">
              {plan.features.map((feature) => (
                <div key={feature} className="flex items-center gap-2 text-[12px] text-gray-600">
                  <Check className="size-3.5 shrink-0 text-[#01af3e]" />
                  {feature}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
