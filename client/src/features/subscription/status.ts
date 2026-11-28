import type { BadgeTone } from "@/components/ui/Badge";
import type { SubscriptionStatus } from "@/types/api";

export const SUBSCRIPTION_STATUS: Record<SubscriptionStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "En attente", tone: "amber" },
  active: { label: "Active", tone: "green" },
  canceled: { label: "Annulée", tone: "gray" },
  expired: { label: "Expirée", tone: "red" },
};
