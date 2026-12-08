import { describe, expect, it } from "vitest";
import {
  changePasswordSchema,
  signInSchema,
  signUpSchema,
  twoFactorSettingSchema,
} from "@/app/_lib/auth_forms";

const firstError = (result: {
  success: boolean;
  error?: { issues: { message: string; path: PropertyKey[] }[] };
}) => result.error?.issues[0];

describe("signUpSchema", () => {
  const valid = {
    name: "  Maria  ",
    email: "  Maria@Example.COM ",
    password: "senha-forte",
    confirmPassword: "senha-forte",
  };

  it("G1: trims the name and normalizes the e-mail", () => {
    expect(signUpSchema.parse(valid)).toMatchObject({
      name: "Maria",
      email: "maria@example.com",
    });
  });

  it.each([
    [{ password: "curta", confirmPassword: "curta" }, "pelo menos 8"],
    [
      { password: "a".repeat(129), confirmPassword: "a".repeat(129) },
      "no máximo 128",
    ],
    [{ confirmPassword: "outra-senha" }, "não são iguais"],
    [{ email: "sem-arroba" }, "e-mail válido"],
    [{ name: " " }, "Informe seu nome"],
  ])("G1: refuses %o", (change, message) => {
    const issue = firstError(signUpSchema.safeParse({ ...valid, ...change }));

    expect(issue?.message).toContain(message);
  });

  it("G1: puts the mismatch on the confirmation field", () => {
    const issue = firstError(
      signUpSchema.safeParse({ ...valid, confirmPassword: "outra-senha" }),
    );

    expect(issue?.path).toEqual(["confirmPassword"]);
  });
});

describe("signInSchema", () => {
  it("G1: the code is optional and must have 6 digits", () => {
    const base = { email: "a@b.com", password: "x" };

    expect(signInSchema.safeParse(base).success).toBe(true);
    expect(
      signInSchema.safeParse({ ...base, code: " 012345 " }).data?.code,
    ).toBe("012345");
    expect(signInSchema.safeParse({ ...base, code: "12345" }).success).toBe(
      false,
    );
    expect(signInSchema.safeParse({ ...base, code: "abcdef" }).success).toBe(
      false,
    );
  });

  it("G1: needs a password", () => {
    expect(
      signInSchema.safeParse({ email: "a@b.com", password: "" }).success,
    ).toBe(false);
  });
});

describe("account settings schemas", () => {
  it("G5: changing the password works without a current one (first password)", () => {
    expect(
      changePasswordSchema.safeParse({
        password: "senha-nova",
        confirmPassword: "senha-nova",
      }).success,
    ).toBe(true);
  });

  it("G5: turning two-factor on or off needs the password", () => {
    expect(
      twoFactorSettingSchema.safeParse({ enabled: true, currentPassword: "" })
        .success,
    ).toBe(false);
    expect(
      twoFactorSettingSchema.safeParse({ enabled: "yes", currentPassword: "x" })
        .success,
    ).toBe(false);
  });
});
