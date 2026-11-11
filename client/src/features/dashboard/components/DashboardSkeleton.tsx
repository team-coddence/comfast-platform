import { Skeleton } from "@/components/ui/Skeleton";

export function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-3 pb-8">
      <div className="flex flex-col gap-4 pt-6">
        <div className="flex items-center justify-between px-8">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-4 w-72" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-32 rounded-lg" />
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
        </div>
        <div className="flex gap-5 px-8">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-[174px] flex-1" />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3 px-8">
        <Skeleton className="h-6 w-40" />
        <div className="flex flex-col overflow-hidden rounded-md border border-gray-200">
          <div className="h-[46px] border-b border-gray-200 bg-gray-50" />
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex h-[53px] items-center gap-3 border-b border-gray-200 px-4 last:border-b-0">
              <Skeleton className="h-4 w-64" />
              <Skeleton className="size-[25px] shrink-0 rounded-full" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="ml-auto h-6 w-16 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
