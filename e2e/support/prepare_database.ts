import { execSync } from "node:child_process";
import { db } from "./db";
import { TEST_SESSION_TOKEN, TEST_USER } from "./test_user";

const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

/** Recreates the test database with seed data, plus the test user and its session. */
async function prepareDatabase() {
  execSync("prisma migrate reset --force --skip-generate", {
    stdio: "inherit",
  });

  await db.user.create({ data: TEST_USER });
  await db.session.create({
    data: {
      sessionToken: TEST_SESSION_TOKEN,
      userId: TEST_USER.id,
      expires: new Date(Date.now() + ONE_YEAR_MS),
    },
  });
}

prepareDatabase()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
