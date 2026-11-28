// Shapes returned by the Comfast API (/api/v1).

export type Role = "owner" | "admin" | "editor" | "viewer";
export type ServerPlatform = "twitter" | "linkedin" | "facebook" | "instagram" | "tiktok" | "facebook_page" | "linkedin_page" | "instagram_business";
export type PostStatus = "draft" | "scheduled" | "published" | "failed";

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface User {
  _id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  provider: "local" | "google" | "twitter" | "linkedin";
  emailVerified: boolean;
  role: "user" | "superadmin";
  status: "active" | "suspended";
  timezone: string;
  hasPassword: boolean;
  createdAt: string;
}

export interface UserRef {
  _id: string;
  name: string;
  email?: string;
  avatarUrl?: string | null;
}

export interface Session {
  access: string;
  refresh: string;
  user: User;
  defaultWorkspaceId?: string;
}

export interface Workspace {
  _id: string;
  name: string;
  color: string;
  isPersonal: boolean;
  role: Role;
  memberCount?: number;
}

export interface Member {
  _id: string;
  role: Role;
  joinedAt: string;
  user: UserRef | null;
}

export interface Invitation {
  _id: string;
  email: string;
  role: Exclude<Role, "owner">;
  status: "pending" | "accepted" | "revoked" | "expired";
  expiresAt: string;
  isExpired?: boolean;
  createdAt: string;
}

export interface Account {
  _id: string;
  platform: ServerPlatform;
  handle: string;
  status: "connected" | "disconnected";
  avatarUrl?: string | null;
  user?: UserRef;
  createdAt: string;
}

export interface Post {
  _id: string;
  title?: string;
  content: string;
  platforms: ServerPlatform[];
  mediaUrl?: string;
  mediaType?: "image" | "video";
  scheduledFor: string;
  status: PostStatus;
  user: UserRef | null;
  createdAt: string;
}

export interface Absence {
  _id: string;
  title: string;
  reason?: string;
  startsAt: string;
  endsAt: string;
  allDay: boolean;
  user: UserRef | null;
}

export interface PlanLimits {
  socialAccounts: number | null;
  postsPerMonth: number | null;
  aiGenerationsPerMonth: number | null;
  members: number | null;
}

export interface Plan {
  _id: string;
  code: string;
  name: string;
  description?: string;
  priceMonthly: number;
  priceYearly: number;
  currency: string;
  limits: PlanLimits;
  features: string[];
  highlighted: boolean;
  isDefault: boolean;
  isActive: boolean;
  sortOrder: number;
}

export type SubscriptionStatus = "pending" | "active" | "canceled" | "expired";

export interface Subscription {
  _id: string;
  workspace: string | { _id: string; name: string };
  plan: Plan | { _id: string; code: string; name: string };
  status: SubscriptionStatus;
  billingCycle: "monthly" | "yearly";
  amount: number;
  currency: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  requestedBy?: UserRef;
  activatedBy?: UserRef;
  paymentReference?: string;
  note?: string;
  createdAt: string;
}

export type QuotaKind = keyof PlanLimits;

export interface SubscriptionOverview {
  plan: Plan;
  subscription: Subscription | null;
  pendingRequest: Subscription | null;
  usage: Record<QuotaKind, { used: number; limit: number | null }>;
  periodResetsAt: string;
}

export interface DashboardStats {
  period: "week" | "month" | "year" | "all";
  scheduled: number;
  scheduledToday: number;
  published: number;
  failed: number;
  drafts: number;
  connectedAccounts: number;
  connectedAccountsLimit: number | null;
  aiGenerationsThisMonth: number;
  aiGenerationsLimit: number | null;
  plan: { code: string; name: string };
}

export interface AppNotification {
  _id: string;
  type: string;
  title: string;
  body?: string;
  link?: string;
  readAt: string | null;
  createdAt: string;
}

export interface Generation {
  _id: string;
  prompt: string;
  content: string;
  tone?: string;
  mediaUrl?: string;
  createdAt: string;
}
