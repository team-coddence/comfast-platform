import { api } from "@/lib/axios";
import type { CalendarEvent } from "@/features/planificateur/types";

// Stockage en mémoire en attendant le vrai backend.
// TODO: remplacer ces deux fonctions par de vrais appels, ex:
//   export const getCalendarEvents = () => api.get<CalendarEvent[]>("/planificateur/events").then((r) => r.data);
//   export const createCalendarEvent = (input) => api.post<CalendarEvent>("/planificateur/events", input).then((r) => r.data);
// Le reste du code (CalendarWindow) ne dépend que de ces signatures, donc rien d'autre à changer.
const mockEvents: CalendarEvent[] = [];

export async function getCalendarEvents(): Promise<CalendarEvent[]> {
  return mockEvents;
}

export async function createCalendarEvent(input: Omit<CalendarEvent, "id">): Promise<CalendarEvent> {
  const event: CalendarEvent = { ...input, id: crypto.randomUUID() };
  mockEvents.push(event);
  return event;
}

void api;
