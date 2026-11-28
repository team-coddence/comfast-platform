import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/Skeleton";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  /** Largeur fixe, ex. "w-[120px]". */
  width?: string;
  align?: "left" | "right";
  /** Masquée sur la carte mobile (déjà visible ailleurs, ex. dans le titre). */
  hideOnMobile?: boolean;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  empty?: ReactNode;
  onRowClick?: (row: T) => void;
}

/**
 * Tableau au style de ContentTable (en-têtes 12px gris, lignes de 53px) sur
 * desktop, et liste de cartes sous md — même principe que ContentTable/ContentCard.
 */
export function DataTable<T>({ columns, rows, rowKey, loading, empty, onRowClick }: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="flex flex-col overflow-hidden rounded-md border border-gray-200 bg-white">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex h-[53px] items-center gap-3 border-b border-gray-200 px-4 last:border-b-0">
            <Skeleton className="h-4 w-48 min-w-0 shrink" />
            <Skeleton className="hidden h-4 w-24 sm:block" />
            <Skeleton className="ml-auto h-6 w-16 shrink-0 rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  if (rows.length === 0 && empty) return <>{empty}</>;

  const [primary, ...rest] = columns;

  return (
    <>
      <ul className="flex flex-col rounded-md border border-gray-200 bg-white md:hidden">
        {rows.map((row) => (
          <li
            key={rowKey(row)}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={`flex flex-col gap-2 border-b border-gray-200 px-3.5 py-3 last:border-b-0 ${onRowClick ? "cursor-pointer hover:bg-gray-50" : ""}`}
          >
            <div className="min-w-0 text-[13px]">{primary.render(row)}</div>
            <dl className="flex flex-col gap-1.5">
              {rest.filter((column) => !column.hideOnMobile).map((column) => (
                <div key={column.key} className="flex items-center justify-between gap-3 text-[12px]">
                  <dt className="text-gray-400">{column.header}</dt>
                  <dd className="min-w-0 text-right text-gray-600">{column.render(row)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto rounded-md border border-gray-200 bg-white md:block">
        <table className="w-full text-left">
          <thead>
            <tr className="h-[46px] border-b border-gray-200 text-[12px] font-medium text-gray-500">
              {columns.map((column) => (
                <th key={column.key} scope="col" className={`px-3.5 font-medium ${column.width ?? ""} ${column.align === "right" ? "text-right" : ""}`}>
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`h-[53px] border-b border-gray-200 last:border-b-0 hover:bg-gray-50 ${onRowClick ? "cursor-pointer" : ""}`}
              >
                {columns.map((column) => (
                  <td key={column.key} className={`px-3.5 py-2 text-[13px] text-gray-600 ${column.align === "right" ? "text-right" : ""}`}>
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
