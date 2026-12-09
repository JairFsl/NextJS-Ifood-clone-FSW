import HorizontalList from "@/app/_components/horizontal_list";
import ProductCardSkeleton from "./product_card_skeleton";
import RestaurantCardSkeleton from "./restaurant_card_skeleton";

interface HorizontalListSkeletonProps {
  item: "product" | "restaurant";
}

const HorizontalListSkeleton = ({ item }: HorizontalListSkeletonProps) => {
  const Card =
    item === "product" ? ProductCardSkeleton : RestaurantCardSkeleton;

  return (
    <HorizontalList>
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} />
      ))}
    </HorizontalList>
  );
};

export default HorizontalListSkeleton;
