import { cn } from "@/app/_lib/utils";

interface RestaurantCardSkeletonProps {
  className?: string;
}

const RestaurantCardSkeleton = ({ className }: RestaurantCardSkeletonProps) => (
  <div
    className={cn(
      "flex min-w-[266px] max-w-[266px] flex-col gap-4 rounded-xl bg-neutral-200 p-2",
      className,
    )}
  >
    <div className="w-full animate-pulse space-y-2 rounded-lg">
      <div className="h-28 w-full rounded-md bg-neutral-400/50"></div>
      <div className="flex flex-col gap-2">
        <div className="h-4 w-2/3 rounded-md bg-neutral-400/50"></div>
        <div className="flex flex-row gap-4">
          <div className="h-4 w-1/2 rounded-md bg-neutral-400/50"></div>
          <div className="h-4 w-2/5 rounded-md bg-neutral-400/50"></div>
        </div>
      </div>
    </div>
  </div>
);

export default RestaurantCardSkeleton;
