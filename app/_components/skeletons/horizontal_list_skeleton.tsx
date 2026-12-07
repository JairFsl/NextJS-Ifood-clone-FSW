import ProductCardSkeleton from "./product_card_skeleton";
import RestaurantCardSkeleton from "./restaurant_card_skeleton";

interface HorizontalListSkeletonProps {
  item: "product" | "restaurant";
}

const HorizontalListSkeleton = ({ item }: HorizontalListSkeletonProps) => {
  const Card =
    item === "product" ? ProductCardSkeleton : RestaurantCardSkeleton;

  return (
    <div className="flex gap-4 overflow-x-scroll px-5 [&::-webkit-scrollbar]:hidden">
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} />
      ))}
    </div>
  );
};

export default HorizontalListSkeleton;
