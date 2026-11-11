import { PLATFORM_ICON } from "@/features/dashboard/components/platformIconMap";
import type { PlatformKey } from "@/features/dashboard/types";

export function PlatformIcons({ platforms }: { platforms: PlatformKey[] }) {
  return (
    <div className="flex items-center justify-center gap-2">
      {platforms.map((platform) => (
        <span
          key={platform}
          className="flex size-[27px] shrink-0 items-center justify-center rounded-lg border border-gray-200/5 bg-white"
        >
          {PLATFORM_ICON[platform]}
        </span>
      ))}
    </div>
  );
}
