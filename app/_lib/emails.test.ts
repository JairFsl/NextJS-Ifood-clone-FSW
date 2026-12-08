import { describe, expect, it } from "vitest";
import {
  accountExistsEmail,
  emailVerificationEmail,
  passwordResetEmail,
  signInLinkEmail,
  twoFactorCodeEmail,
} from "@/app/_lib/emails";

const LINK =
  "http://localhost:3000/api/auth/callback/email?token=abc&email=a%40b.com";

describe("e-mail templates", () => {
  it.each([
    ["G8", signInLinkEmail, "Seu link de acesso ao FSW Food"],
    ["G4", emailVerificationEmail, "Confirme seu e-mail no FSW Food"],
    ["G4", passwordResetEmail, "Crie uma nova senha no FSW Food"],
    ["G4", accountExistsEmail, "Você já tem uma conta no FSW Food"],
  ])("%s: puts the link in both bodies (%s)", (_item, build, subject) => {
    const email = build(LINK);

    expect(email.subject).toBe(subject);
    expect(email.text).toContain(LINK);
    expect(email.html).toContain(LINK.replace("&", "&amp;"));
  });

  it("G8: escapes the link inside the HTML", () => {
    const email = signInLinkEmail('https://x.test/"><script>alert(1)</script>');

    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&quot;&gt;&lt;script&gt;");
  });

  it("G5: shows the code in the subject and both bodies", () => {
    const email = twoFactorCodeEmail("012345");

    expect(email.subject).toContain("012345");
    expect(email.text).toContain("012345");
    expect(email.html).toContain("012345");
  });
});
