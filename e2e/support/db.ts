import { OrderStatus, PrismaClient } from "@prisma/client";
import { TEST_USER } from "./test_user";

/** Throws unless DATABASE_URL points to a test database, so tests never touch development data. */
export function assertTestDatabase() {
  const url = process.env.DATABASE_URL;
  const databaseName = url ? new URL(url).pathname.slice(1) : "(not set)";

  if (!databaseName.endsWith("_test")) {
    throw new Error(
      `Refusing to run against "${databaseName}": DATABASE_URL must point to a *_test database (see .env.test).`,
    );
  }
}

assertTestDatabase();

export const db = new PrismaClient();

/** Removes everything the test user created, so each signed-in test starts clean. */
export async function resetTestUserData() {
  await db.$transaction([
    db.orderProduct.deleteMany({ where: { order: { userId: TEST_USER.id } } }),
    db.order.deleteMany({ where: { userId: TEST_USER.id } }),
    db.favoriteRestaurants.deleteMany({ where: { userId: TEST_USER.id } }),
    db.restaurantReview.deleteMany({ where: { userId: TEST_USER.id } }),
    db.user.update({ where: { id: TEST_USER.id }, data: { role: "USER" } }),
  ]);
}

interface TestOrderOptions {
  restaurantName: string;
  userId?: string;
  status?: OrderStatus;
  productCount?: number;
  createdAt?: Date;
}

/** Saves an order (for the test user by default) straight in the database, with quantities 1, 2, 3... */
export async function createTestOrder({
  restaurantName,
  userId = TEST_USER.id,
  status = OrderStatus.CONFIRMED,
  productCount = 1,
  createdAt,
}: TestOrderOptions) {
  const restaurant = await db.restaurant.findFirstOrThrow({
    where: { name: restaurantName },
    include: { Product: { take: productCount, orderBy: { name: "asc" } } },
  });
  const products = restaurant.Product.map((product, index) => ({
    product,
    quantity: index + 1,
  }));

  await db.order.create({
    data: {
      userId,
      restaurantId: restaurant.id,
      deliveryFee: restaurant.deliveryFee,
      deliveryTime: restaurant.deliveryTimeMinutes,
      subTotalPrice: 10,
      totalDiscount: 0,
      totalPrice: 10,
      status,
      createdAt,
      products: {
        createMany: {
          data: products.map(({ product, quantity }) => ({
            productId: product.id,
            quantity,
          })),
        },
      },
    },
  });

  return { restaurant, products };
}
