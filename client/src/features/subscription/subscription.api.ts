import { api } from "@/lib/axios";
import type { Plan, Subscription, SubscriptionOverview } from "@/types/api";

export const listPlans = () => api.get<Plan[]>("/plans").then((r) => r.data);

export const getSubscription = () => api.get<SubscriptionOverview>("/subscription").then((r) => r.data);

export const requestSubscription = (input: { plan: string; billingCycle: "monthly" | "yearly" }) =>
  api.post<{ subscription: Subscription; message: string }>("/subscription/request", input).then((r) => r.data);

export const cancelSubscriptionRequest = () => api.delete("/subscription/request");

export const getSubscriptionHistory = () => api.get<Subscription[]>("/subscription/history").then((r) => r.data);
