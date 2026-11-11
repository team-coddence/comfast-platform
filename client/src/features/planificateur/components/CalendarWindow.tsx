import { useEffect, useState } from "react";
import { createCalendarEvent, getCalendarEvents } from "@/features/planificateur/api/planificateur.api";
import { CalendarDayHeader } from "@/features/planificateur/components/CalendarDayHeader";
import { CalendarHourGrid } from "@/features/planificateur/components/CalendarHourGrid";
import { CalendarToolbar } from "@/features/planificateur/components/CalendarToolbar";
import { EventPopup } from "@/features/planificateur/components/EventPopup";
import { FloatingSearchBar } from "@/features/planificateur/components/FloatingSearchBar";
import { formatMonthLabel, getWeekDays, getWeekOffsetForDate } from "@/features/planificateur/constants";
import type { ActiveCell, CalendarEvent } from "@/features/planificateur/types";

const WRAPPER_CLASSNAME = {
  // Pleine largeur, encoche seulement en haut/bas — utilisé sur la page /planificateur.
  page: "relative border-y border-gray-200 bg-white",
  // Carte flottante avec bordure + ombre complètes — utilisé dans la modal ouverte depuis le header.
  modal: "relative w-[1224px] max-w-[95vw] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl",
};

interface CalendarWindowProps {
  variant?: "page" | "modal";
}

export function CalendarWindow({ variant = "page" }: CalendarWindowProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [search, setSearch] = useState("");
  const [activeCell, setActiveCell] = useState<ActiveCell | null>(null);

  const days = getWeekDays(weekOffset);

  useEffect(() => {
    getCalendarEvents().then(setEvents);
  }, []);

  const visibleEvents = search
    ? events.filter((event) => event.title.toLowerCase().includes(search.toLowerCase()))
    : events;

  return (
    <div className={WRAPPER_CLASSNAME[variant]}>
      <CalendarToolbar
        monthLabel={formatMonthLabel(days)}
        onPrevWeek={() => setWeekOffset((offset) => offset - 1)}
        onNextWeek={() => setWeekOffset((offset) => offset + 1)}
      />
      <CalendarDayHeader days={days} />
      <CalendarHourGrid
        days={days}
        events={visibleEvents}
        onCellClick={(dayIndex, hourIndex) => setActiveCell({ dayIndex, hourIndex })}
      />
      <FloatingSearchBar value={search} onChange={setSearch} />
      {activeCell && (
        <EventPopup
          days={days}
          initialDayIndex={activeCell.dayIndex}
          initialHourIndex={activeCell.hourIndex}
          onClose={() => setActiveCell(null)}
          onSubmit={async (input) => {
            const event = await createCalendarEvent(input);
            setEvents((current) => [...current, event]);
            setWeekOffset(getWeekOffsetForDate(event.date)); // se place sur la semaine de l'événement ajouté
            setActiveCell(null);
          }}
        />
      )}
    </div>
  );
}
