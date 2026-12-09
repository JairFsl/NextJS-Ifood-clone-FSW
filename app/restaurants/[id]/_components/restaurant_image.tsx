import Image from "next/image";
import BackButton from "@/app/_components/back_button";
import LikeButton from "@/app/_components/like_button";
import { RestaurantSummary } from "@/app/_lib/restaurant";

interface RestaurantImageProps {
  restaurant: Pick<RestaurantSummary, "id" | "name" | "imageUrl">;
  isFavorite: boolean;
}

const RestaurantImage = ({ restaurant, isFavorite }: RestaurantImageProps) => {
  return (
    <div className="relative h-[250px] w-full md:h-[360px] md:overflow-hidden md:rounded-2xl">
      <Image
        src={restaurant.imageUrl}
        alt={restaurant.name}
        fill
        sizes="(min-width: 1280px) 640px, (min-width: 768px) 50vw, 100vw"
        priority
        className="object-cover"
      />

      <div className="absolute top-4 flex w-full flex-row items-center justify-between px-4">
        <BackButton />

        <LikeButton
          restaurantId={restaurant.id}
          isFavorite={isFavorite}
          className="static h-10 w-10"
        />
      </div>
    </div>
  );
};

export default RestaurantImage;
