import { Plus } from "lucide-react";
import { CALENDAR_HOURS, dateToInputValue } from "@/features/planificateur/constants";
import type { CalendarDay, CalendarEvent, EventKind } from "@/features/planificateur/types";

const KIND_STYLES: Record<EventKind, string> = {
  event: "bg-[#01af3e]/10 text-[#026a4e]",
  media: "bg-blue-500/10 text-blue-700",
  absence: "bg-gray-400/20 text-gray-600",
};

interface CalendarHourGridProps {
  days: CalendarDay[];
  events: CalendarEvent[];
  onCellClick: (dayIndex: number, hourIndex: number) => void;
}

export function CalendarHourGrid({ days, events, onCellClick }: CalendarHourGridProps) {
  return (
    // Le défilement (vertical et horizontal) est géré par le conteneur parent dans CalendarWindow.
    <div>
      {CALENDAR_HOURS.map((hour, hourIndex) => (
        // Même grille que CalendarDayHeader (grid-cols-[80px_repeat(7,...)]) : les colonnes
        // sont ainsi calculées une seule fois et restent alignées pixel pour pixel sur toute
        // la hauteur, au lieu d'un flex par ligne qui peut arrondir chacune différemment.
        <div key={hour} className="grid h-16 grid-cols-[80px_repeat(7,minmax(0,1fr))] border-b border-gray-200 last:border-b-0">
          <p className="sticky left-0 z-[1] bg-white pl-4 pt-0 text-[11px] font-medium text-gray-500">{hour}</p>
          {days.map((day, dayIndex) => {
            const cellEvents = events.filter((item) => item.date === dateToInputValue(day.date) && item.hourIndex === hourIndex);
            const event = cellEvents[0];
            return (
              <button
                type="button"
                key={day.date.toISOString()}
                onClick={() => onCellClick(dayIndex, hourIndex)}
                className={`group flex items-center justify-center overflow-hidden border-r border-gray-200 p-1 last:border-r-0 ${
                  day.isToday ? "bg-black/[0.02]" : ""
                }`}
              >
                {event ? (
                  <span
                    title={cellEvents.map((item) => item.title).join("\n")}
                    className={`w-full truncate rounded px-2 py-1 text-[11px] font-medium ${KIND_STYLES[event.kind ?? "event"]}`}
                  >
                    {event.title}
                    {cellEvents.length > 1 && <span className="ml-1 opacity-70">+{cellEvents.length - 1}</span>}
                  </span>
                ) : (
                  <Plus className="size-3.5 text-gray-400 opacity-0 transition-opacity group-hover:opacity-40" />
                )}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
