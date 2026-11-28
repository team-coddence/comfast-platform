interface CycleToggleProps {
  value: "monthly" | "yearly";
  onChange: (value: "monthly" | "yearly") => void;
}

export function CycleToggle({ value, onChange }: CycleToggleProps) {
  return (
    <div role="radiogroup" aria-label="Période de facturation" className="inline-flex rounded-md bg-gray-100 p-0.5 text-[12px]">
      {(["monthly", "yearly"] as const).map((cycle) => (
        <button
          key={cycle}
          type="button"
          role="radio"
          aria-checked={value === cycle}
          onClick={() => onChange(cycle)}
          className={`rounded px-3 py-1.5 font-medium transition-colors ${value === cycle ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
        >
          {cycle === "monthly" ? "Mensuel" : "Annuel"}
        </button>
      ))}
    </div>
  );
}
