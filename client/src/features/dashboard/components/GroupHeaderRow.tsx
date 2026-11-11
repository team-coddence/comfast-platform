import { ChevronDown } from "lucide-react";

interface GroupHeaderRowProps {
  label: string;
  count: number;
  collapsed: boolean;
  onToggle: () => void;
  uppercase?: boolean;
}

export function GroupHeaderRow({ label, count, collapsed, onToggle, uppercase }: GroupHeaderRowProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={!collapsed}
      className="flex items-center gap-2 rounded px-[17px] py-1 hover:bg-gray-100"
    >
      <ChevronDown className={`size-3 shrink-0 text-gray-500 transition-transform ${collapsed ? "-rotate-90" : ""}`} />
      <span
        className={`rounded-[4px] bg-[#0084ff]/10 px-2 py-0.5 text-[12px] font-bold ${
          uppercase ? "uppercase text-[#0084ff]" : "text-[#111827]"
        }`}
      >
        {label}
      </span>
      <span className="text-[12px] text-[#5c6166]">{count}</span>
    </button>
  );
}
