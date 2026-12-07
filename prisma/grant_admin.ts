import { PrismaClient, UserRole } from "@prisma/client";

const USAGE = "Usage: pnpm admin:grant <email> [--revoke]";

/** Gives (or with --revoke, removes) the admin role of a user who has already signed in once. */
async function main() {
  const [email, flag] = process.argv.slice(2);
  if (!email || (flag && flag !== "--revoke")) throw new Error(USAGE);

  const role = flag ? UserRole.USER : UserRole.ADMIN;
  const db = new PrismaClient();

  try {
    const { count } = await db.user.updateMany({
      where: { email: { equals: email, mode: "insensitive" } },
      data: { role },
    });
    if (count === 0) {
      throw new Error(`No user with e-mail ${email}. Sign in once first.`);
    }
    console.log(`${email} is now ${role}.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
