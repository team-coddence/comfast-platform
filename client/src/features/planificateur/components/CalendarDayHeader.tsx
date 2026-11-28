import { formatDayLabel } from "@/features/planificateur/constants";
import type { CalendarDay } from "@/features/planificateur/types";

interface CalendarDayHeaderProps {
  days: CalendarDay[];
}

export function CalendarDayHeader({ days }: CalendarDayHeaderProps) {
  return (
    // Grille partagée avec CalendarHourGrid (mêmes colonnes) pour que les traits verticaux
    // restent parfaitement alignés sur toute la hauteur, au lieu d'un flex par ligne qui peut
    // arrondir chaque rangée différemment et faire "sauter" les traits.
    <div className="sticky top-0 z-[2] grid h-11 grid-cols-[80px_repeat(7,minmax(0,1fr))] border-b border-gray-200 bg-white">
      <div className="sticky left-0 z-[1] flex flex-col justify-center gap-0.5 bg-white pl-4 text-gray-500">
        <p className="text-[10px] font-bold">+ GMT</p>
        <p className="truncate text-[9px]">Toute la journée</p>
      </div>
      {days.map((day) => (
        <div
          key={day.date.toISOString()}
          className={`flex items-center justify-center border-r border-gray-200 last:border-r-0 ${
            day.isToday ? "bg-[#e6f4ea]" : ""
          }`}
        >
          {day.isToday ? (
            <div className="flex items-center gap-1.5">
              <p className="text-[13px] font-bold text-gray-900">{formatDayLabel(day.date)}</p>
              <span className="flex size-6 items-center justify-center rounded-full bg-[#01af3e] text-[13px] font-bold text-white">
                {day.date.getDate()}
              </span>
            </div>
          ) : (
            <p className="text-[13px] font-medium text-[#8e8e93]">
              {formatDayLabel(day.date)} {day.date.getDate()}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
