import { execSync } from "node:child_process";
import { db } from "./db";
import { TEST_USER } from "./test_user";

/** Recreates the test database with seed data, plus the test user. */
async function prepareDatabase() {
  execSync("prisma migrate reset --force --skip-generate", {
    stdio: "inherit",
  });

  await db.user.create({ data: TEST_USER });
}

prepareDatabase()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
