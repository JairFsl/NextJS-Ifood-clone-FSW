import { Prisma } from "@prisma/client";
import { cartProductSourceSelect, MAX_ITEM_QUANTITY } from "@/app/_lib/cart";

export const MAX_ORDER_ITEMS = 50;

export const orderCardSelect = {
  id: true,
  status: true,
  restaurantId: true,
  totalPrice: true,
  restaurant: { select: { name: true, imageUrl: true } },
  products: {
    select: {
      id: true,
      quantity: true,
      product: { select: cartProductSourceSelect },
    },
  },
} satisfies Prisma.OrderSelect;

export type OrderCard = Prisma.OrderGetPayload<{
  select: typeof orderCardSelect;
}>;

export interface OrderItemInput {
  productId: string;
  quantity: number;
}

interface PricedOrderItem {
  price: Prisma.Decimal;
  discountPercentage: number;
  quantity: number;
}

const isValidItem = (item: {
  productId: unknown;
  quantity: unknown;
}): item is OrderItemInput =>
  typeof item.productId === "string" &&
  item.productId.length > 0 &&
  typeof item.quantity === "number" &&
  Number.isInteger(item.quantity) &&
  item.quantity >= 1 &&
  item.quantity <= MAX_ITEM_QUANTITY;

export function parseOrderItems(input: unknown): OrderItemInput[] | null {
  if (!Array.isArray(input) || input.length === 0) return null;
  if (input.length > MAX_ORDER_ITEMS) return null;

  const items = input.map((item) => ({
    productId: item?.productId as unknown,
    quantity: item?.quantity as unknown,
  }));

  if (!items.every(isValidItem)) return null;

  const productIds = new Set(items.map(({ productId }) => productId));
  return productIds.size === items.length ? items : null;
}

export function calculateOrderTotals(
  items: PricedOrderItem[],
  deliveryFee: Prisma.Decimal,
) {
  const zero = new Prisma.Decimal(0);

  const subTotalPrice = items.reduce(
    (sum, { price, quantity }) => sum.plus(price.times(quantity)),
    zero,
  );

  const totalDiscount = items
    .reduce(
      (sum, { price, quantity, discountPercentage }) =>
        sum.plus(
          price.times(quantity).times(discountPercentage).dividedBy(100),
        ),
      zero,
    )
    .toDecimalPlaces(2);

  return {
    subTotalPrice,
    totalDiscount,
    totalPrice: subTotalPrice.minus(totalDiscount).plus(deliveryFee),
  };
}
