import { useState } from "react";
import { ChevronDown, RefreshCw, RotateCcw } from "lucide-react";

const PERIODS = ["Ce mois-ci", "Cette semaine", "Cette année", "Tout"];

export function DashboardHeader() {
  const [period, setPeriod] = useState(PERIODS[0]);
  const [periodOpen, setPeriodOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 700);
  };

  const handleReset = () => {
    setPeriod(PERIODS[0]);
    setPeriodOpen(false);
    handleRefresh();
  };

  return (
    <div className="flex items-center justify-between px-8">
      <div className="flex flex-col gap-1">
        <p className="text-2xl font-bold text-gray-900">Good morning! 👋</p>
        <p className="text-[13px] text-gray-500">Voici le résumé des données globales</p>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative">
          <button
            type="button"
            onClick={() => setPeriodOpen((open) => !open)}
            className={`flex items-center gap-1.5 rounded-lg border bg-white px-3.5 py-2 text-[13px] font-medium text-gray-900 hover:bg-gray-50 ${
              periodOpen ? "border-[#01af3e]" : "border-gray-200"
            }`}
          >
            {period}
            <ChevronDown className={`size-3 transition-transform ${periodOpen ? "rotate-180" : ""}`} />
          </button>
          {periodOpen && (
            <div className="absolute right-0 top-[38px] z-10 flex w-40 flex-col overflow-hidden rounded-md border border-gray-200 bg-white py-1 shadow-lg">
              {PERIODS.map((label) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setPeriod(label);
                    setPeriodOpen(false);
                  }}
                  className={`px-3 py-1.5 text-left text-[13px] hover:bg-gray-100 ${
                    label === period ? "font-semibold text-gray-900" : "text-gray-600"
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
                Reset Data
              </button>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={handleRefresh}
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
