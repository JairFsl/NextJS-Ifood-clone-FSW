"use client";

import { MouseEvent } from "react";
import { HeartIcon } from "lucide-react";
import { signIn, useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import { toggleFavoriteRestaurant } from "@/app/_actions/restaurant";
import { Button } from "./ui/button";

interface LikeButtonProps {
  restaurantId: string;
}

/** Favorites the restaurant, or asks a visitor to sign in first. */
const LikeButton = ({ restaurantId }: LikeButtonProps) => {
  const { data } = useSession();
  const pathname = usePathname();

  const handleClick = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();

    if (!data?.user) {
      signIn();
      return;
    }

    const result = await toggleFavoriteRestaurant({
      restaurantId,
      callbackPath: pathname,
    });

    if (!result.ok && result.error === "UNAUTHENTICATED") signIn();
  };

  return (
    <Button
      onClick={handleClick}
      size="icon"
      aria-label="Favoritar restaurante"
      className="absolute right-2 top-2 flex h-7 w-7 items-center rounded-full bg-muted-foreground text-black"
    >
      <HeartIcon size={18} fill="#fff" strokeWidth={0} />
    </Button>
  );
};

export default LikeButton;
