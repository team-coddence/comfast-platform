import { PlatformIcons } from "@/features/dashboard/components/PlatformIcons";
import { StatusBadge } from "@/features/dashboard/components/StatusBadge";
import type { PlanningItem } from "@/features/dashboard/types";

/** Version carte de ContentTableRow, affichée sous md à la place du tableau. */
export function ContentCard({ id, highlighted, onSelect, title, handle, avatar, date, time, platforms, status }: PlanningItem & { highlighted?: boolean; onSelect?: () => void }) {
  return (
    <li
      id={`task-card-${id}`}
      onClick={onSelect}
      className={`flex flex-col gap-2.5 border-b border-gray-200 px-1 py-3 transition-colors duration-500 ${onSelect ? "cursor-pointer" : ""} ${
        highlighted ? "bg-[#e0edfa]" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <img src={avatar} alt="" className="size-[25px] shrink-0 rounded-full object-cover" />
          <div className="flex min-w-0 flex-col gap-1">
            <p className="truncate text-sm font-semibold text-gray-500">{title}</p>
            <p className="truncate text-[10px] text-[#a8a8a8]">{handle}</p>
          </div>
        </div>
        <StatusBadge status={status} />
      </div>
      <div className="flex items-center justify-between gap-3 pl-[35px]">
        <p className="text-[12px] text-gray-500">
          {date} · {time}
        </p>
        {platforms && <PlatformIcons platforms={platforms} />}
      </div>
    </li>
  );
}
