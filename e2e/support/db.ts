import { PrismaClient } from "@prisma/client";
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
  ]);
}
