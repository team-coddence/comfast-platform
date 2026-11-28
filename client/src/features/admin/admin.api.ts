import { api } from "@/lib/axios";
import type { Paginated, Plan, Subscription, User, UserRef } from "@/types/api";

export interface AdminStats {
  users: { total: number; newThisMonth: number; suspended: number };
  workspaces: { total: number; paid: number; free: number };
  posts: { scheduled: number; published: number; failed: number; publishedThisMonth: number };
  subscriptions: { active: number; pending: number; byPlan: { code: string; name: string; count: number }[] };
  revenue: { mrr: number; currency: string };
  recentUsers: User[];
  pendingRequests: AdminSubscription[];
}

export type AdminUser = User & { lastLoginAt: string | null; workspaceCount: number };

export interface AdminWorkspace {
  _id: string;
  name: string;
  color: string;
  isPersonal: boolean;
  owner: UserRef | null;
  createdAt: string;
  memberCount: number;
  plan: { _id: string; code: string; name: string } | null;
  currentPeriodEnd: string | null;
}

export type AdminSubscription = Subscription & {
  workspace: { _id: string; name: string } | null;
  plan: { _id: string; code: string; name: string };
};

export const getAdminStats = () => api.get<AdminStats>("/admin/stats").then((r) => r.data);

export const listAdminUsers = (params: { search?: string; status?: string; role?: string; page: number; page_size: number }) =>
  api.get<Paginated<AdminUser>>("/admin/users", { params }).then((r) => r.data);

export const updateAdminUser = (id: string, input: { status?: string; role?: string }) => api.patch<User>(`/admin/users/${id}`, input).then((r) => r.data);

export const listAdminWorkspaces = (params: { search?: string; page: number; page_size: number }) =>
  api.get<Paginated<AdminWorkspace>>("/admin/workspaces", { params }).then((r) => r.data);

export const listAdminSubscriptions = (params: { status?: string; page: number; page_size: number }) =>
  api.get<Paginated<AdminSubscription>>("/admin/subscriptions", { params }).then((r) => r.data);

export const assignSubscription = (input: { workspace: string; plan: string; billingCycle: string; paymentReference?: string; note?: string }) =>
  api.post<Subscription>("/admin/subscriptions", input).then((r) => r.data);

export const activateSubscription = (id: string, input: { paymentReference?: string; note?: string }) =>
  api.post<Subscription>(`/admin/subscriptions/${id}/activate`, input).then((r) => r.data);

export const cancelAdminSubscription = (id: string) => api.post<Subscription>(`/admin/subscriptions/${id}/cancel`).then((r) => r.data);

export const listAdminPlans = () => api.get<Plan[]>("/admin/plans").then((r) => r.data);

export const createPlan = (input: Partial<Plan>) => api.post<Plan>("/admin/plans", input).then((r) => r.data);

export const updatePlan = (id: string, input: Partial<Plan>) => api.patch<Plan>(`/admin/plans/${id}`, input).then((r) => r.data);

export interface SystemStatus {
  database: "ok" | "error";
  email: { configured: boolean };
  services: { id: string; label: string; required: boolean; configured: boolean; disables: string | null }[];
}

export const getSystemStatus = () => api.get<SystemStatus>("/admin/system").then((r) => r.data);

export const sendTestEmail = (to: string) => api.post<{ message: string }>("/admin/system/test-email", { to }).then((r) => r.data);
