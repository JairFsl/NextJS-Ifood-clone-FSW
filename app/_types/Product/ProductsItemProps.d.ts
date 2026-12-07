import { Restaurant, Product } from "@prisma/client";

export interface ProductsItemProps extends Product {
  restaurant: Restaurant;
}

export interface CartProduct
  extends Pick<
    Product,
    "id" | "name" | "imageUrl" | "discountPercentage" | "restaurantId"
  > {
  price: number;
  deliveryFee: number;
  quantity: number;
}
