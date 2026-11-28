import type { ReactNode } from "react";

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}

/** Même en-tête que DashboardHeader : titre 20/24px, sous-titre gris, actions à droite. */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-3 px-4 pt-4 sm:flex-row sm:items-center sm:justify-between md:px-8 md:pt-6">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="font-sans text-xl font-bold text-gray-900 sm:text-2xl">{title}</h1>
        {description && <p className="text-[13px] text-gray-500">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
