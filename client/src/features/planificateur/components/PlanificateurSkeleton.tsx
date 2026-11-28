import { Skeleton } from "@/components/ui/Skeleton";

/** Toolbar + grille, affiché pendant le premier chargement de la semaine. */
export function CalendarSkeleton() {
  return (
    <div className="flex flex-col gap-4 border-y border-gray-200 bg-white p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="hidden h-7 w-28 sm:block" />
        <Skeleton className="h-7 w-16" />
        <Skeleton className="h-5 w-28" />
      </div>
      <Skeleton className="h-[65dvh] w-full md:h-[571px]" />
    </div>
  );
}

export function PlanificateurSkeleton() {
  return (
    <div className="flex flex-col gap-6 pb-8 pt-4 md:pt-6">
      <CalendarSkeleton />
    </div>
  );
}
