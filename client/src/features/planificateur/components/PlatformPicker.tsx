import { PLATFORM_ICON, PLATFORM_LABEL } from "@/features/dashboard/components/platformIconMap";
import { PICKABLE_PLATFORMS } from "@/lib/platforms";
import type { PlatformKey } from "@/features/dashboard/types";


interface PlatformPickerProps {
  selected: PlatformKey[];
  onToggle: (platform: PlatformKey) => void;
}

export function PlatformPicker({ selected, onToggle }: PlatformPickerProps) {
  return (
    <div className="flex items-center gap-[9px]">
      {PICKABLE_PLATFORMS.map((platform) => {
        const isSelected = selected.includes(platform);
        return (
          <button
            type="button"
            key={platform}
            onClick={() => onToggle(platform)}
            aria-pressed={isSelected}
            aria-label={PLATFORM_LABEL[platform]}
            title={PLATFORM_LABEL[platform]}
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
