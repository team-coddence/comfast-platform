import { PlatformIcons } from "@/features/dashboard/components/PlatformIcons";
import { StatusBadge } from "@/features/dashboard/components/StatusBadge";
import type { PlanningItem } from "@/features/dashboard/types";

export function ContentTableRow({ id, highlighted, onSelect, title, handle, avatar, date, time, platforms, status }: PlanningItem & { highlighted?: boolean; onSelect?: () => void }) {
  return (
    <tr
      id={`task-${id}`}
      onClick={onSelect}
      className={`h-[53px] border-b border-gray-200 transition-colors duration-500 hover:bg-gray-50 ${onSelect ? "cursor-pointer" : ""} ${
        highlighted ? "bg-[#e0edfa]" : ""
      }`}
    >
      <td className="px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <img src={avatar} alt="" className="size-[25px] shrink-0 rounded-full object-cover" />
          <div className="flex flex-col justify-center gap-1 overflow-hidden">
            {onSelect ? (
              <button type="button" onClick={onSelect} className="truncate text-left text-sm font-semibold text-gray-500 hover:text-gray-900">
                {title}
              </button>
            ) : (
              <p className="truncate text-sm font-semibold text-gray-500">{title}</p>
            )}
            <p className="truncate text-[10px] text-[#a8a8a8]">{handle}</p>
          </div>
        </div>
      </td>
      <td className="truncate px-3.5 text-[12px] text-gray-500">{date}</td>
      <td className="truncate px-3.5 text-[12px] text-gray-500">{time}</td>
      <td className="px-3.5">{platforms && <PlatformIcons platforms={platforms} />}</td>
      <td className="px-3.5 text-right">
        <StatusBadge status={status} />
      </td>
    </tr>
  );
}
