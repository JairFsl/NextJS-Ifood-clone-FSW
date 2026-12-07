/**
 * Turns Prisma results into plain JSON so they can be passed to Client Components.
 * Decimals become strings and dates ISO strings, so read numbers with `Number(...)`.
 */
export const serialize = <T>(value: T): T => JSON.parse(JSON.stringify(value));
