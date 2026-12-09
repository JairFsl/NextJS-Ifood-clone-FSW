import { execSync } from "node:child_process";
import { db } from "./db";
import { TEST_USER } from "./test_user";

function assertNoRealEmailService() {
  if (process.env.BREVO_API_KEY !== "" || process.env.EMAIL_FROM !== "") {
    throw new Error(
      'BREVO_API_KEY and EMAIL_FROM must be set to "" in .env.test, or the tests would send real e-mails.',
    );
  }
}

async function prepareDatabase() {
  assertNoRealEmailService();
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
