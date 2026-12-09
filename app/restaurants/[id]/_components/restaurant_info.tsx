import { Category } from "@prisma/client";
import { StarIcon } from "lucide-react";
import Image from "next/image";
import DeliveryInfo from "@/app/_components/delivery_info";
import { Badge } from "@/app/_components/ui/badge";
import { RestaurantSummary } from "@/app/_lib/restaurant";
import { formatRating } from "@/app/_lib/review";

interface RestaurantInfoProps {
  restaurant: RestaurantSummary & {
    categories: Pick<Category, "id" | "name">[];
  };
  rating: number | null;
}

const RestaurantInfo = ({ restaurant, rating }: RestaurantInfoProps) => {
  return (
    <div className="relative z-20 mt-[-20px] rounded-t-3xl bg-white md:mt-0 md:rounded-none">
      <div className="flex flex-row items-center justify-between p-5 md:pt-0">
        <div className="flex flex-row items-center gap-2">
          <div className="relative h-10 w-10">
            <Image
              src={restaurant.imageUrl}
              alt={restaurant.name}
              fill
              sizes="40px"
              className="rounded-full object-cover shadow-sm"
            />
          </div>
          <span className="text-center text-2xl font-bold">
            {restaurant.name}
          </span>
        </div>

        <Badge
          variant={"outline"}
          data-testid="restaurant-rating"
          className="gap-2 bg-foreground text-white"
        >
          <StarIcon size={20} fill="#ffd900" strokeWidth={0} />
          {formatRating(rating)}
        </Badge>
      </div>

      <DeliveryInfo
        deliveryFee={Number(restaurant.deliveryFee)}
        deliveryTimeMinutes={restaurant.deliveryTimeMinutes}
        className="rounded-3xl py-5"
      />

      <div className="flex w-full flex-row items-center justify-between gap-2 p-5">
        {restaurant.categories.map((category) => (
          <Badge
            variant={"outline"}
            key={category.id}
            className="flex w-full justify-center rounded-sm border-none bg-gray-200 p-1 text-muted-foreground"
          >
            {category.name}
          </Badge>
        ))}
      </div>
    </div>
  );
};

export default RestaurantInfo;
