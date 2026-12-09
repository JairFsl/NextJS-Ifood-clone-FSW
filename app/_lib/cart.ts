import type { Prisma, Product } from "@prisma/client";

export const MAX_ITEM_QUANTITY = 99;

export interface CartProduct
  extends Pick<
    Product,
    "id" | "name" | "imageUrl" | "discountPercentage" | "restaurantId"
  > {
  price: number;
  deliveryFee: number;
  quantity: number;
}

export const cartProductSourceSelect = {
  id: true,
  name: true,
  imageUrl: true,
  price: true,
  discountPercentage: true,
  restaurantId: true,
  restaurant: { select: { deliveryFee: true } },
} satisfies Prisma.ProductSelect;

/** Product as read from the database, with what the cart needs to add it. */
export type CartProductSource = Prisma.ProductGetPayload<{
  select: typeof cartProductSourceSelect;
}>;

const clampQuantity = (quantity: number) =>
  Math.min(Math.max(Math.trunc(quantity), 1), MAX_ITEM_QUANTITY);

export const toCartProduct = (
  product: CartProductSource,
  quantity: number,
): CartProduct => ({
  id: product.id,
  name: product.name,
  imageUrl: product.imageUrl,
  price: Number(product.price),
  discountPercentage: product.discountPercentage,
  restaurantId: product.restaurantId,
  deliveryFee: Number(product.restaurant.deliveryFee),
  quantity: clampQuantity(quantity),
});

export function addToCart(
  cart: CartProduct[],
  products: CartProduct[],
  emptyCart = false,
): CartProduct[] {
  const restaurantId = products[0]?.restaurantId;
  const startsNewCart =
    emptyCart || cart.some((item) => item.restaurantId !== restaurantId);
  const next = startsNewCart ? [] : [...cart];

  for (const product of products) {
    const index = next.findIndex((item) => item.id === product.id);
    const quantity =
      index === -1 ? product.quantity : next[index].quantity + product.quantity;
    const item = { ...product, quantity: clampQuantity(quantity) };

    if (index === -1) next.push(item);
    else next[index] = item;
  }

  return next;
}

export const changeCartQuantity = (
  cart: CartProduct[],
  productId: string,
  quantity: number,
) =>
  cart.map((item) =>
    item.id === productId
      ? { ...item, quantity: clampQuantity(quantity) }
      : item,
  );

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0;

const isPrice = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const isIntegerBetween = (value: unknown, min: number, max: number) =>
  Number.isInteger(value) &&
  (value as number) >= min &&
  (value as number) <= max;

const isCartProduct = (value: unknown): value is CartProduct => {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;

  return (
    isNonEmptyString(item.id) &&
    isNonEmptyString(item.name) &&
    isNonEmptyString(item.imageUrl) &&
    isNonEmptyString(item.restaurantId) &&
    isPrice(item.price) &&
    isPrice(item.deliveryFee) &&
    isIntegerBetween(item.discountPercentage, 0, 100) &&
    isIntegerBetween(item.quantity, 1, MAX_ITEM_QUANTITY)
  );
};

export function parseStoredCart(raw: string | null): CartProduct[] {
  if (!raw) return [];

  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data) || !data.every(isCartProduct)) return [];

    const restaurantIds = new Set(data.map((item) => item.restaurantId));
    const productIds = new Set(data.map((item) => item.id));
    if (restaurantIds.size > 1 || productIds.size !== data.length) return [];

    return data.map((item) => ({
      id: item.id,
      name: item.name,
      imageUrl: item.imageUrl,
      price: item.price,
      discountPercentage: item.discountPercentage,
      restaurantId: item.restaurantId,
      deliveryFee: item.deliveryFee,
      quantity: item.quantity,
    }));
  } catch {
    return [];
  }
}

const sumBy = (products: CartProduct[], value: (item: CartProduct) => number) =>
  products.reduce((total, item) => total + value(item), 0);

/** Preview of the order totals; the server computes the real ones. */
export function getCartTotals(products: CartProduct[]) {
  const subtotal = sumBy(products, (item) => item.price * item.quantity);
  const discount = sumBy(
    products,
    (item) => (item.price * item.quantity * item.discountPercentage) / 100,
  );
  const deliveryFee = products[0]?.deliveryFee ?? 0;

  return {
    subtotal,
    discount,
    deliveryFee,
    total: subtotal - discount + deliveryFee,
    itemCount: products.length,
  };
}

export type CartTotals = ReturnType<typeof getCartTotals>;
