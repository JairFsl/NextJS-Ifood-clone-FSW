/** Prisma result as plain JSON for Client Components (Decimals become strings, dates ISO strings). */
export const serialize = <T>(value: T): T => JSON.parse(JSON.stringify(value));
