import { cn } from "@/app/_lib/utils";

interface ProductCardSkeletonProps {
  className?: string;
}

const ProductCardSkeleton = ({ className }: ProductCardSkeletonProps) => (
  <div
    className={cn(
      "flex w-[180px] min-w-[160px] flex-col gap-4 rounded-xl bg-neutral-200 p-2",
      className,
    )}
  >
    <div className="w-full animate-pulse space-y-2 rounded-lg p-1">
      <div className="h-28 w-full rounded-md bg-neutral-400/50"></div>
      <div className="flex flex-col gap-2">
        <div className="h-4 w-2/3 rounded-md bg-neutral-400/50"></div>
        <div className="flex flex-row gap-2">
          <div className="h-4 w-2/5 rounded-md bg-neutral-400/50"></div>
          <div className="h-4 w-2/5 rounded-md bg-neutral-400/50"></div>
        </div>
        <div className="h-4 w-2/4 rounded-md bg-neutral-400/50"></div>
      </div>
    </div>
  </div>
);

export default ProductCardSkeleton;
