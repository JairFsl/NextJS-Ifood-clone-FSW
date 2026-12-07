import { Prisma, RestaurantReview } from "@prisma/client";

export type OrderItemProps = Prisma.OrderGetPayload<{
  include: {
    restaurant: true;
    products: {
      include: {
        product: {
          include: {
            restaurant: true;
          };
        };
      };
    };
  };
}>;

export type SavedReview = Pick<RestaurantReview, "rating" | "comment">;

export interface IOrderItem {
  order: OrderItemProps;
  review: SavedReview | null;
}
