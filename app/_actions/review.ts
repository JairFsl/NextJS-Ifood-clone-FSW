"use server";

import { OrderStatus } from "@prisma/client";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/app/_lib/auth";
import { db } from "@/app/_lib/prisma";
import { parseReviewInput, ReviewInput } from "@/app/_lib/review";

export type ReviewRestaurantResult =
  | { ok: true }
  | {
      ok: false;
      error: "UNAUTHENTICATED" | "INVALID_REVIEW" | "NO_FINISHED_ORDER";
    };

/** Saves the signed-in user's review of a restaurant they have a finished order from; reviewing again updates it. */
export const reviewRestaurant = async (
  input: ReviewInput,
): Promise<ReviewRestaurantResult> => {
  const session = await getServerSession(authOptions);
  if (!session?.user) return { ok: false, error: "UNAUTHENTICATED" };

  const review = parseReviewInput(input);
  if (!review) return { ok: false, error: "INVALID_REVIEW" };

  const userId = session.user.id;
  const finishedOrder = await db.order.findFirst({
    where: {
      userId,
      restaurantId: review.restaurantId,
      status: OrderStatus.FINISHED,
    },
    select: { id: true },
  });
  if (!finishedOrder) return { ok: false, error: "NO_FINISHED_ORDER" };

  const { restaurantId, rating, comment } = review;
  await db.restaurantReview.upsert({
    where: { userId_restaurantId: { userId, restaurantId } },
    create: { userId, restaurantId, rating, comment },
    update: { rating, comment },
  });

  revalidatePath("/", "layout");
  return { ok: true };
};
