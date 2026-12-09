import { AlarmClockIcon, BikeIcon, StarIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { RestaurantSummary } from "@/app/_lib/restaurant";
import { formatRating } from "@/app/_lib/review";
import { cn, formatPrice } from "@/app/_lib/utils";
import LikeButton from "./like_button";

interface RestaurantItemProps {
  restaurant: RestaurantSummary;
  isFavorite: boolean;
  rating: number | null;
  className?: string;
}

const RestaurantItem = ({
  restaurant,
  isFavorite,
  rating,
  className,
}: RestaurantItemProps) => {
  return (
    <Link
      href={`/restaurants/${restaurant.id}`}
      className={cn("min-w-[266px] max-w-[266px]", className)}
    >
      <div className="w-full space-y-3 rounded-lg p-1 hover:bg-slate-200">
        <div className="relative h-[150px] w-full">
          <Image
            src={restaurant.imageUrl}
            alt={restaurant.name}
            fill
            sizes="(min-width: 1024px) 430px, (min-width: 768px) 50vw, 100vw"
            className="rounded-lg object-cover shadow-sm"
          />

          <div
            data-testid="restaurant-rating"
            className="absolute left-2 top-2 flex items-center gap-0.5 rounded-xl bg-white px-2 text-black"
          >
            <StarIcon size={20} fill="#ffd900" strokeWidth={0} />
            {formatRating(rating)}
          </div>

          <LikeButton restaurantId={restaurant.id} isFavorite={isFavorite} />
        </div>

        <div className="flex flex-col gap-2">
          <h2 className="truncate font-semibold">{restaurant.name}</h2>

          <div className="flex items-center gap-9">
            <div className="flex min-w-28 gap-1">
              <BikeIcon size={16} className="text-primary" />
              <span className="text-sm text-muted-foreground">
                {Number(restaurant.deliveryFee) > 0
                  ? formatPrice(Number(restaurant.deliveryFee))
                  : "Entrega Grátis"}
              </span>
            </div>

            <div className="flex gap-1">
              <AlarmClockIcon size={16} className="text-primary" />
              <span className="text-xs text-muted-foreground">
                {restaurant.deliveryTimeMinutes} min
              </span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default RestaurantItem;
