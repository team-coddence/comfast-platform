import type { PlatformKey } from "@/features/dashboard/types";

export interface CalendarDay {
  date: Date;
  isToday: boolean;
}

export interface ActiveCell {
  dayIndex: number;
  hourIndex: number;
}

export type EventKind = "event" | "media" | "absence";

export interface CalendarEvent {
  id: string;
  date: string; // jour de l'événement, "YYYY-MM-DD" (indépendant de la semaine affichée)
  hourIndex: number; // 0-23, index dans CALENDAR_HOURS
  title: string;
  content?: string;
  platforms?: PlatformKey[];
  kind?: EventKind;
}
