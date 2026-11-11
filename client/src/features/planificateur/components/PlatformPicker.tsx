import { PLATFORM_ICON } from "@/features/dashboard/components/platformIconMap";
import type { PlatformKey } from "@/features/dashboard/types";

const PLATFORM_KEYS: PlatformKey[] = ["x", "instagram", "gallery", "linkedin"];

interface PlatformPickerProps {
  selected: PlatformKey[];
  onToggle: (platform: PlatformKey) => void;
}

export function PlatformPicker({ selected, onToggle }: PlatformPickerProps) {
  return (
    <div className="flex items-center gap-[9px]">
      {PLATFORM_KEYS.map((platform) => {
        const isSelected = selected.includes(platform);
        return (
          <button
            type="button"
            key={platform}
            onClick={() => onToggle(platform)}
            aria-pressed={isSelected}
            className={`flex size-[27px] shrink-0 items-center justify-center rounded-lg border transition-colors ${
              isSelected ? "border-[#01af3e] bg-[#e6f4ea]" : "border-gray-200 bg-white hover:bg-gray-50"
            }`}
          >
            {PLATFORM_ICON[platform]}
          </button>
        );
      })}
    </div>
  );
}
