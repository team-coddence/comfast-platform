import { useState } from "react";
import { Sparkles, X } from "lucide-react";

const SEEN_KEY = "comfast:marketa-ai-popover-seen";

function wasSeen(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === "true";
  } catch {
    return false;
  }
}

interface DiscoverMarketaAIPopoverProps {
  onLearnMore: () => void;
}

/** Popover d'onboarding auto-affiché une fois, ancré sur l'entrée "Marketa AI" de la sidebar. */
export function DiscoverMarketaAIPopover({ onLearnMore }: DiscoverMarketaAIPopoverProps) {
  const [open, setOpen] = useState(() => !wasSeen());

  const dismiss = () => {
    setOpen(false);
    try {
      localStorage.setItem(SEEN_KEY, "true");
    } catch {
      // Stockage indisponible : le popover pourra réapparaître, sans conséquence.
    }
  };

  if (!open) return null;

  return (
    <div className="absolute left-full top-0 z-20 ml-3 w-[260px] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
      <button
        type="button"
        onClick={dismiss}
        aria-label="Fermer"
        className="absolute right-2 top-2 z-10 flex size-5 items-center justify-center rounded-full bg-white/90 text-gray-500 hover:bg-gray-100"
      >
        <X className="size-3" />
      </button>

      <div className="flex h-[110px] items-center justify-center bg-gray-100">
        <div className="h-[70px] w-[190px] rounded-md border border-gray-200 bg-white shadow-sm" />
      </div>

      <div className="flex flex-col gap-2 p-3.5">
        <span className="flex w-fit items-center gap-1 rounded-sm bg-[#1070ff] px-2 py-0.5">
          <Sparkles className="size-2.5 text-white" />
          <span className="text-[8px] font-semibold uppercase text-white">New</span>
        </span>
        <p className="text-[13px] font-semibold text-gray-900">Discover Marketa AI</p>
        <p className="text-[12px] text-gray-500">
          Use Marketa AI to automatically generate content, optimize your campaigns, and get smart recommendations
          powered by artificial intelligence.
        </p>
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => {
              dismiss();
              onLearnMore();
            }}
            className="text-[12px] font-medium text-[#1070ff] hover:underline"
          >
            Learn more
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="rounded-md bg-[#1070ff] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#0d5fdb]"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
