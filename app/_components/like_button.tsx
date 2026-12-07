"use client";

import { MouseEvent, useOptimistic, useTransition } from "react";
import { HeartIcon } from "lucide-react";
import { signIn, useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import { toggleFavoriteRestaurant } from "@/app/_actions/restaurant";
import { cn } from "@/app/_lib/utils";
import { Button } from "./ui/button";

interface LikeButtonProps {
  restaurantId: string;
  isFavorite: boolean;
  className?: string;
}

/** Favorites the restaurant (showing the change right away), or asks a visitor to sign in first. */
const LikeButton = ({
  restaurantId,
  isFavorite,
  className,
}: LikeButtonProps) => {
  const { data } = useSession();
  const pathname = usePathname();
  const [optimisticFavorite, setOptimisticFavorite] = useOptimistic(isFavorite);
  const [, startTransition] = useTransition();

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();

    if (!data?.user) {
      signIn();
      return;
    }

    startTransition(async () => {
      setOptimisticFavorite(!optimisticFavorite);
      const result = await toggleFavoriteRestaurant({
        restaurantId,
        callbackPath: pathname,
      });

      if (!result.ok && result.error === "UNAUTHENTICATED") signIn();
    });
  };

  return (
    <Button
      onClick={handleClick}
      size="icon"
      aria-label="Favoritar restaurante"
      aria-pressed={optimisticFavorite}
      className={cn(
        "absolute right-2 top-2 flex h-7 w-7 items-center rounded-full bg-muted-foreground text-black",
        optimisticFavorite && "bg-primary hover:bg-primary/90",
        className,
      )}
    >
      <HeartIcon size={18} fill="#fff" strokeWidth={0} />
    </Button>
  );
};

export default LikeButton;
