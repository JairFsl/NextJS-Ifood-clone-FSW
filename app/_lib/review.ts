import type { RestaurantReview } from "@prisma/client";

export const MAX_REVIEW_COMMENT_LENGTH = 500;

export type SavedReview = Pick<RestaurantReview, "rating" | "comment">;

export interface ReviewInput {
  restaurantId: string;
  rating: number;
  comment: string | null;
}

const ratingFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Average rating as "4,5", or "Novo" for a restaurant without reviews. */
export const formatRating = (rating: number | null) =>
  rating === null ? "Novo" : ratingFormatter.format(rating);

export function parseReviewInput(input: unknown): ReviewInput | null {
  if (typeof input !== "object" || input === null) return null;
  const { restaurantId, rating, comment } = input as Record<string, unknown>;

  if (typeof restaurantId !== "string" || !restaurantId) return null;
  if (
    !Number.isInteger(rating) ||
    (rating as number) < 1 ||
    (rating as number) > 5
  ) {
    return null;
  }
  if (
    comment !== undefined &&
    comment !== null &&
    typeof comment !== "string"
  ) {
    return null;
  }

  const trimmedComment = comment?.trim() || null;
  if (trimmedComment && trimmedComment.length > MAX_REVIEW_COMMENT_LENGTH) {
    return null;
  }

  return { restaurantId, rating: rating as number, comment: trimmedComment };
}
