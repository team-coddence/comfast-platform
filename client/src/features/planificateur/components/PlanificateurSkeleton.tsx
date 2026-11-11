import { Skeleton } from "@/components/ui/Skeleton";

export function PlanificateurSkeleton() {
  return (
    <div className="flex flex-col gap-6 pb-8 pt-6">
      <div className="flex flex-col gap-4 border-y border-gray-200 bg-white p-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-7 w-16" />
          <Skeleton className="h-5 w-28" />
        </div>
        <Skeleton className="h-[571px] w-full" />
      </div>
    </div>
  );
}
