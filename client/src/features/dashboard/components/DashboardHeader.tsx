import { useState } from "react";
import { ChevronDown, RefreshCw, RotateCcw } from "lucide-react";
import type { StatsPeriod } from "@/features/dashboard/api/dashboard.api";

const PERIODS: { value: StatsPeriod; label: string }[] = [
  { value: "month", label: "Ce mois-ci" },
  { value: "week", label: "Cette semaine" },
  { value: "year", label: "Cette année" },
  { value: "all", label: "Tout" },
];

interface DashboardHeaderProps {
  firstName?: string;
  period: StatsPeriod;
  onPeriodChange: (period: StatsPeriod) => void;
  onRefresh: () => void;
  refreshing: boolean;
}

const greeting = () => (new Date().getHours() >= 18 ? "Bonsoir" : "Bonjour");

export function DashboardHeader({ firstName, period, onPeriodChange, onRefresh, refreshing }: DashboardHeaderProps) {
  const [periodOpen, setPeriodOpen] = useState(false);
  const periodLabel = PERIODS.find((item) => item.value === period)?.label ?? PERIODS[0].label;

  const handleReset = () => {
    onPeriodChange("month");
    setPeriodOpen(false);
    onRefresh();
  };

  return (
    <div className="flex flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between md:px-8">
      <div className="flex flex-col gap-1">
        <p className="text-xl font-bold text-gray-900 sm:text-2xl">
          {greeting()}
          {firstName ? ` ${firstName}` : ""} ! 👋
        </p>
        <p className="text-[13px] text-gray-500">Voici le résumé des données globales</p>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative">
          <button
            type="button"
            onClick={() => setPeriodOpen((open) => !open)}
            aria-expanded={periodOpen}
            className={`flex items-center gap-1.5 rounded-lg border bg-white px-3.5 py-2 text-[13px] font-medium text-gray-900 hover:bg-gray-50 ${
              periodOpen ? "border-[#01af3e]" : "border-gray-200"
            }`}
          >
            {periodLabel}
            <ChevronDown className={`size-3 transition-transform ${periodOpen ? "rotate-180" : ""}`} />
          </button>
          {periodOpen && (
            <div className="absolute left-0 top-[38px] z-10 flex w-40 sm:left-auto sm:right-0 flex-col overflow-hidden rounded-md border border-gray-200 bg-white py-1 shadow-lg">
              {PERIODS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    onPeriodChange(value);
                    setPeriodOpen(false);
                  }}
                  className={`px-3 py-1.5 text-left text-[13px] hover:bg-gray-100 ${
                    value === period ? "font-semibold text-gray-900" : "text-gray-600"
                  }`}
                >
                  {label}
                </button>
              ))}
              <div className="my-1 h-px bg-gray-200" />
              <button
                type="button"
                onClick={handleReset}
                className="flex items-center gap-2 px-3 py-1.5 text-left text-[13px] text-gray-600 hover:bg-gray-100"
              >
                <RotateCcw className="size-3.5" />
                Réinitialiser
              </button>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className={`flex items-center gap-1.5 rounded-lg border bg-white px-3.5 py-2 text-[13px] font-medium text-gray-900 transition-colors hover:bg-gray-50 ${
            refreshing ? "border-[#01af3e]" : "border-gray-200"
          }`}
        >
          <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Actualiser
        </button>
      </div>
    </div>
  );
}
