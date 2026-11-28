import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createCalendarEvent, getCalendarEvents } from "@/features/planificateur/api/planificateur.api";
import { CalendarDayHeader } from "@/features/planificateur/components/CalendarDayHeader";
import { CalendarHourGrid } from "@/features/planificateur/components/CalendarHourGrid";
import { CalendarToolbar } from "@/features/planificateur/components/CalendarToolbar";
import { EventPopup } from "@/features/planificateur/components/EventPopup";
import { FloatingSearchBar } from "@/features/planificateur/components/FloatingSearchBar";
import { CalendarSkeleton } from "@/features/planificateur/components/PlanificateurSkeleton";
import { formatMonthLabel, getWeekDays, getWeekOffsetForDate } from "@/features/planificateur/constants";
import type { ActiveCell } from "@/features/planificateur/types";
import { useToast } from "@/components/ui/useToast";
import { errorMessage } from "@/lib/axios";

const WRAPPER_CLASSNAME = {
  // Pleine largeur, encoche seulement en haut/bas — utilisé sur la page /planificateur.
  page: "relative border-y border-gray-200 bg-white",
  // Carte flottante avec bordure + ombre complètes — utilisé dans la modal ouverte depuis le header.
  modal: "relative w-[1224px] max-w-full overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl",
};

interface CalendarWindowProps {
  variant?: "page" | "modal";
}

export function CalendarWindow({ variant = "page" }: CalendarWindowProps) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [weekOffset, setWeekOffset] = useState(0);
  const [search, setSearch] = useState("");
  const [activeCell, setActiveCell] = useState<ActiveCell | null>(null);

  const days = getWeekDays(weekOffset);
  const from = days[0].date;
  const to = new Date(days[6].date.getTime() + 24 * 60 * 60 * 1000);

  const calendar = useQuery({
    queryKey: ["calendar", from.toISOString(), to.toISOString()],
    queryFn: () => getCalendarEvents(from, to),
    placeholderData: (previous) => previous,
  });
  const events = calendar.data ?? [];

  if (calendar.isPending) {
    return variant === "page" ? <CalendarSkeleton /> : <div className={WRAPPER_CLASSNAME.modal}><CalendarSkeleton /></div>;
  }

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
      {/* Un seul conteneur de défilement pour les deux axes : l'en-tête des jours (sticky top)
          et la colonne des heures (sticky left) restent visibles quand la semaine défile
          horizontalement sur mobile, où les 7 colonnes ne tiennent pas en largeur. */}
      <div className="h-[65dvh] overflow-auto md:h-[615px]">
        <div className="min-w-[700px]">
          <CalendarDayHeader days={days} />
          <CalendarHourGrid
            days={days}
            events={visibleEvents}
            onCellClick={(dayIndex, hourIndex) => setActiveCell({ dayIndex, hourIndex })}
          />
        </div>
      </div>
      {calendar.isError && (
        <p role="alert" className="flex items-center justify-between gap-3 border-t border-red-100 bg-red-50 px-4 py-2 text-[12px] text-red-700">
          {errorMessage(calendar.error)}
          <button type="button" onClick={() => calendar.refetch()} className="font-semibold underline">
            Réessayer
          </button>
        </p>
      )}
      <FloatingSearchBar value={search} onChange={setSearch} />
      {activeCell && (
        <EventPopup
          days={days}
          initialDayIndex={activeCell.dayIndex}
          initialHourIndex={activeCell.hourIndex}
          onClose={() => setActiveCell(null)}
          onSubmit={async (input) => {
            const event = await createCalendarEvent(input);
            await Promise.all(["calendar", "posts", "dashboard-stats"].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
            toast.success(input.kind === "absence" ? "Absence enregistrée." : "Publication planifiée.");
            setWeekOffset(getWeekOffsetForDate(event.date)); // se place sur la semaine de l'événement ajouté
            setActiveCell(null);
          }}
        />
      )}
    </div>
  );
}
