import Header from "@/app/_components/header";
import { LIST_LAYOUTS } from "@/app/_components/vertical_list";
import { cn } from "@/app/_lib/utils";
import ProductCardSkeleton from "./product_card_skeleton";
import RestaurantCardSkeleton from "./restaurant_card_skeleton";

interface ListPageSkeletonProps {
  title?: string;
  item: "product" | "restaurant";
}

/** Loading state of a ListPage; without a title, the title is a placeholder too. */
const ListPageSkeleton = ({ title, item }: ListPageSkeletonProps) => {
  const isProduct = item === "product";
  const Card = isProduct ? ProductCardSkeleton : RestaurantCardSkeleton;
  const layout = isProduct ? LIST_LAYOUTS.products : LIST_LAYOUTS.restaurants;

  return (
    <>
      <Header />
      <div className="mt-7 px-5" aria-busy="true">
        {title ? (
          <h1 className="text-xl font-bold">{title}</h1>
        ) : (
          <div className="h-7 w-40 animate-pulse rounded-md bg-neutral-400/50"></div>
        )}
        <div className={cn("mt-4 grid min-w-full gap-x-3 gap-y-4", layout)}>
          {Array.from({ length: 6 }, (_, index) => (
            <Card key={index} className="w-full min-w-full max-w-full" />
          ))}
        </div>
      </div>
    </>
  );
};

export default ListPageSkeleton;
