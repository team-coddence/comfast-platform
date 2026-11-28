import type { ReactNode } from "react";

// Mêmes pastilles que StatusBadge (fond clair, texte coloré, arrondi complet).
const TONES = {
  green: "bg-[#e6f4ea] text-[#059669]",
  blue: "bg-[#e0edfa] text-[#1070ff]",
  gray: "bg-gray-100 text-gray-600",
  red: "bg-red-50 text-red-600",
  amber: "bg-amber-50 text-amber-700",
  dark: "bg-gray-900 text-white",
} as const;

export type BadgeTone = keyof typeof TONES;

export function Badge({ tone = "gray", children, dot }: { tone?: BadgeTone; children: ReactNode; dot?: boolean }) {
  return (
    <span className={`inline-flex h-[24px] items-center gap-1 rounded-full px-2 text-[11px] font-medium whitespace-nowrap ${TONES[tone]}`}>
      {dot && <span aria-hidden="true">●</span>}
      {children}
    </span>
  );
}
