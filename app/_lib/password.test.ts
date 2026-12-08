import { describe, expect, it } from "vitest";
import {
  getDummyPasswordHash,
  hashPassword,
  verifyPassword,
} from "@/app/_lib/password";

describe("hashPassword / verifyPassword", () => {
  it("G1: accepts the right password and refuses a wrong one", async () => {
    const hash = await hashPassword("senha-forte-123");

    expect(hash).toMatch(/^scrypt\$16384\$8\$5\$[^$]+\$[^$]+$/);
    expect(hash).not.toContain("senha-forte-123");
    expect(await verifyPassword("senha-forte-123", hash)).toBe(true);
    expect(await verifyPassword("senha-forte-124", hash)).toBe(false);
  });

  it("G1: uses a new salt each time", async () => {
    const [first, second] = await Promise.all([
      hashPassword("mesma senha"),
      hashPassword("mesma senha"),
    ]);

    expect(first).not.toBe(second);
  });

  it("G1: treats equivalent Unicode spellings as the same password", async () => {
    const hash = await hashPassword("café-senha");

    expect(await verifyPassword("café-senha", hash)).toBe(true);
  });

  it.each(["", "bcrypt$x", "scrypt$16384$8$5$", "plain text"])(
    "G1: never matches a malformed hash %p",
    async (storedHash) => {
      expect(await verifyPassword("qualquer", storedHash)).toBe(false);
    },
  );

  it("G1: the dummy hash is a real hash that matches nothing typed", async () => {
    const dummy = await getDummyPasswordHash();

    expect(dummy).toMatch(/^scrypt\$/);
    expect(await getDummyPasswordHash()).toBe(dummy);
    expect(await verifyPassword("", dummy)).toBe(false);
  });
});
