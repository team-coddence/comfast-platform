import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  pageSize: number;
  count: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, pageSize, count, onChange }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (count <= pageSize) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, count);

  return (
    <div className="flex items-center justify-between gap-3 pt-3 text-[12px] text-gray-500">
      <p>
        {from}–{to} sur {count}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          aria-label="Page précédente"
          className="flex size-7 items-center justify-center rounded-md border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40"
        >
          <ChevronLeft className="size-3.5" />
        </button>
        <span className="px-2">
          {page} / {pages}
        </span>
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page >= pages}
          aria-label="Page suivante"
          className="flex size-7 items-center justify-center rounded-md border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40"
        >
          <ChevronRight className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
