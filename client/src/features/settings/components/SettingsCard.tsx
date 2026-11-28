import type { ReactNode } from "react";

export function SettingsCard({ title, description, children, footer }: { title: string; description?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-md border border-gray-200 bg-white">
      <div className="flex flex-col gap-1 px-5 pt-5">
        <h2 className="font-sans text-[15px] font-semibold text-gray-900">{title}</h2>
        {description && <p className="text-[12px] text-gray-500">{description}</p>}
      </div>
      <div className="px-5 py-5">{children}</div>
      {footer && <div className="flex justify-end gap-2 border-t border-gray-100 bg-gray-50/60 px-5 py-3">{footer}</div>}
    </div>
  );
}
