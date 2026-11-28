import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-gray-200 bg-white px-6 py-10 text-center">
      <span className="flex size-10 items-center justify-center rounded-full bg-gray-100">
        <Icon className="size-5 text-gray-500" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-[14px] font-semibold text-gray-900">{title}</p>
        {description && <p className="max-w-sm text-[13px] text-gray-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}
