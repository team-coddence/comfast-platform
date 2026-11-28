import type { LucideIcon } from "lucide-react";

export interface MetricCard {
  id: string;
  icon: LucideIcon;
  title: string;
  subtitle: string;
  value: string;
  badgeLabel: string;
  footerLabel: string;
  dark?: boolean;
  onFooterClick?: () => void;
}

export type PlatformKey = "x" | "instagram" | "gallery" | "linkedin" | "facebook" | "tiktok";

export type ContentStatus = "publie" | "planifie" | "echoue" | "brouillon";

export interface PlanningItem {
  id: string;
  title: string;
  handle: string;
  avatar: string;
  at: number; // timestamp (ms) de la publication, sert au tri chronologique
  date: string;
  time: string;
  platforms?: PlatformKey[];
  status: ContentStatus;
}
