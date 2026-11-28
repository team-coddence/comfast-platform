import { Search } from "lucide-react";

interface FloatingSearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export function FloatingSearchBar({ value, onChange }: FloatingSearchBarProps) {
  return (
    // z-10 : passe au-dessus de l'en-tête et de la colonne des heures du calendrier (sticky, z-[1]/z-[2]).
    <div className="pointer-events-none absolute inset-x-0 bottom-8 z-10 flex justify-center">
      <div className="pointer-events-auto flex w-[540px] max-w-[calc(100%-2rem)] items-center gap-3 rounded-lg border border-gray-200 bg-white/80 py-2.5 pr-1.5 pl-4 shadow-sm backdrop-blur-[10px]">
        <Search className="size-4 shrink-0 text-gray-500" />
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Rechercher des événements, des coéquipiers, des..."
          className="flex-1 truncate bg-transparent text-[13px] text-gray-900 outline-none placeholder:text-gray-500"
        />
        <span className="hidden shrink-0 rounded-[14px] sm:inline-block border border-gray-200 bg-gray-100 px-3 py-1.5 text-[12px] font-semibold text-gray-900">
          Réunion avec
        </span>
      </div>
    </div>
  );
}
