"use client";

import { Restaurant } from "@prisma/client";
import { ChevronLeftIcon } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import LikeButton from "@/app/_components/like_button";
import { Button } from "@/app/_components/ui/button";

interface RestaurantImageProps {
  restaurant: Restaurant;
  isFavorite: boolean;
}

const RestaurantImage = ({ restaurant, isFavorite }: RestaurantImageProps) => {
  const router = useRouter();
  return (
    <div className="relative h-[250px] w-full md:h-[360px] md:overflow-hidden md:rounded-2xl">
      <Image
        src={restaurant.imageUrl}
        alt={restaurant.name}
        fill
        sizes="100%"
        quality={100}
        className="object-cover"
      />

      <div className="absolute top-4 flex w-full flex-row items-center justify-between px-4">
        <Button
          onClick={() => router.back()}
          size={"icon"}
          className="rounded-full bg-white text-foreground shadow-sm hover:text-white"
        >
          <ChevronLeftIcon />
        </Button>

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
