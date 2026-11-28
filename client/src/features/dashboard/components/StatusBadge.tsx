import type { ContentStatus } from "@/features/dashboard/types";

const STATUS_CONFIG: Record<ContentStatus, { label: string; className: string }> = {
  publie: { label: "Publié", className: "bg-[#e6f4ea] text-[#059669]" },
  planifie: { label: "Planifié", className: "bg-[#e0edfa] text-[#1070ff]" },
  echoue: { label: "Échoué", className: "bg-red-50 text-red-600" },
  brouillon: { label: "Brouillon", className: "bg-gray-100 text-gray-600" },
};

export function StatusBadge({ status }: { status: ContentStatus }) {
  const { label, className } = STATUS_CONFIG[status];

  return (
    <span className={`inline-flex h-[26px] items-center rounded-full px-2 py-1 text-[11px] whitespace-nowrap ${className}`}>
      ● {label}
    </span>
  );
}
