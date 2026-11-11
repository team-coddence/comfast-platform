import { useState } from "react";
import { ArrowRight, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import type { MetricCard as MetricCardData } from "@/features/dashboard/types";

export function MetricCard({ icon: Icon, title, subtitle, value, badgeLabel, footerLabel, dark, onFooterClick }: MetricCardData) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div
      className={`flex min-w-px flex-1 flex-col overflow-hidden rounded-md bg-white ${dark ? "" : "border border-gray-200"}`}
    >
      <div className={`flex flex-col gap-5 p-5 ${dark ? "bg-black" : ""}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
                dark ? "bg-white/[0.13]" : "bg-gray-100"
              }`}
            >
              <Icon className={`size-4 ${dark ? "text-white" : "text-gray-900"}`} />
            </span>
            <div className="flex flex-col gap-0.5">
              <p className={`text-sm font-semibold whitespace-nowrap ${dark ? "text-white" : "text-gray-900"}`}>{title}</p>
              <p className={`text-[11px] whitespace-nowrap ${dark ? "text-white/50" : "text-gray-500"}`}>{subtitle}</p>
            </div>
          </div>
          <div className="relative">
            <button
              type="button"
              aria-label="Plus d'options"
              onClick={() => setMenuOpen((open) => !open)}
              className={`rounded p-0.5 hover:bg-black/10 ${dark ? "hover:bg-white/10" : ""}`}
            >
              <MoreHorizontal className={`size-4 shrink-0 ${dark ? "text-white" : "text-gray-900"}`} />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-6 z-10 flex w-36 flex-col overflow-hidden rounded-md border border-gray-200 bg-white py-1 text-gray-700 shadow-lg">
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-1.5 text-left text-[13px] hover:bg-gray-100"
                >
                  <Pencil className="size-3.5" />
                  Modifier
                </button>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-1.5 text-left text-[13px] hover:bg-gray-100"
                >
                  <Trash2 className="size-3.5" />
                  Supprimer
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <p className={`text-[28px] font-bold whitespace-nowrap ${dark ? "text-white" : "text-gray-900"}`}>{value}</p>
          <span
            className={`${dark ? "rounded-[3px]" : "rounded-full"} bg-[#e6f4ea] px-2 py-1 text-[11px] font-semibold whitespace-nowrap text-[#059669]`}
          >
            {badgeLabel}
          </span>
        </div>
      </div>
      {!dark && <div className="h-px w-full bg-gray-200" />}
      <button type="button" onClick={onFooterClick} className="flex w-full items-center justify-between px-5 py-2 hover:bg-gray-50">
        <p className="text-[13px] font-medium whitespace-nowrap text-gray-500">{footerLabel}</p>
        <ArrowRight className="size-3.5 shrink-0 text-gray-500" />
      </button>
    </div>
  );
}
