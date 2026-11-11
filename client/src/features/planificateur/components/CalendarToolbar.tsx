import { Calendar, CalendarSync, ChevronDown, ChevronLeft, ChevronRight, ListTree, Settings, XCircle } from "lucide-react";

interface CalendarToolbarProps {
  monthLabel: string;
  onPrevWeek: () => void;
  onNextWeek: () => void;
}

export function CalendarToolbar({ monthLabel, onPrevWeek, onNextWeek }: CalendarToolbarProps) {
  return (
    <div className="flex h-[91px] items-center justify-between border-b border-gray-200 px-4">
      <div className="flex items-center gap-3">
        <div className="rounded-md bg-gray-100 px-3 py-1.5">
          <p className="font-heading text-[13px] text-gray-900">Planificateur</p>
        </div>
        <div className="flex overflow-hidden rounded-md border border-gray-200">
          <button type="button" aria-label="Semaine précédente" onClick={onPrevWeek} className="flex items-center p-2 hover:bg-gray-50">
            <ChevronLeft className="size-3" />
          </button>
          <button
            type="button"
            aria-label="Semaine suivante"
            onClick={onNextWeek}
            className="flex items-center border-l border-gray-200 p-2 hover:bg-gray-50"
          >
            <ChevronRight className="size-3" />
          </button>
        </div>
        <p className="font-heading text-base text-gray-900">{monthLabel}</p>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          className="flex items-center gap-1.5 rounded-md border border-gray-200 bg-gray-100 px-3 py-1.5 text-[13px] font-medium text-gray-900 hover:bg-gray-200"
        >
          Semaine
          <ChevronDown className="size-2.5" />
        </button>
        <div className="h-4 w-px bg-gray-200" />
        <div className="flex items-center gap-0.5 text-gray-500">
          <button type="button" aria-label="Vue agenda" className="rounded p-2 hover:bg-gray-100 hover:text-gray-900">
            <ListTree className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Vue calendrier"
            className="flex items-center gap-1 rounded p-2 hover:bg-gray-100 hover:text-gray-900"
          >
            <Calendar className="size-4" />
            <span className="text-[12px] font-bold">1</span>
          </button>
          <button type="button" aria-label="Synchroniser" className="rounded p-2 hover:bg-gray-100 hover:text-gray-900">
            <CalendarSync className="size-4" />
          </button>
          <button type="button" aria-label="Paramètres" className="rounded p-2 hover:bg-gray-100 hover:text-gray-900">
            <Settings className="size-4" />
          </button>
          <div className="h-4 w-px bg-gray-200" />
          <button type="button" aria-label="Fermer" className="rounded p-2 hover:bg-gray-100 hover:text-gray-900">
            <XCircle className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
