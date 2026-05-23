import { Skeleton } from "@/components/ui/skeleton";

export default function MeasurementsLoading() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-2xl">
      <Skeleton className="h-10 w-64 mb-8" />
      <Skeleton className="h-[500px] w-full rounded-xl" />
    </div>
  );
}
