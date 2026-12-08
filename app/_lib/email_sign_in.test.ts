import { describe, expect, it, vi } from "vitest";
import {
  createEmailProvider,
  MAGIC_LINK_MAX_AGE_SECONDS,
} from "@/app/_lib/email_sign_in";

const LINK =
  "http://localhost:3000/api/auth/callback/email?token=abc&email=a%40b.com";
const REQUEST = { identifier: "cliente@example.com", url: LINK, token: "abc" };

describe("createEmailProvider", () => {
  it("G8: is off without a mailer", () => {
    expect(createEmailProvider(null)).toBeNull();
  });

  it("G8: is a NextAuth e-mail provider with 15-minute links", () => {
    const provider = createEmailProvider(vi.fn(), "FSW Food <login@fsw.test>");

    expect(provider).toMatchObject({
      id: "email",
      type: "email",
      from: "FSW Food <login@fsw.test>",
      maxAge: MAGIC_LINK_MAX_AGE_SECONDS,
    });
  });

  it("G8: e-mails the sign-in link through the mailer", async () => {
    const sendMail = vi.fn(async () => {});
    const provider = createEmailProvider(sendMail);

    await provider?.sendVerificationRequest(REQUEST as never);

    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "cliente@example.com",
        subject: "Seu link de acesso ao FSW Food",
        text: expect.stringContaining(LINK),
      }),
    );
  });

  it("G4: refuses a new link while the last one is less than a minute old", async () => {
    const sendMail = vi.fn(async () => {});
    const canSend = vi.fn(async () => false);
    const provider = createEmailProvider(sendMail, undefined, canSend);

    await expect(
      provider?.sendVerificationRequest(REQUEST as never),
    ).rejects.toThrow("less than a minute");
    expect(canSend).toHaveBeenCalledWith("cliente@example.com", "abc");
    expect(sendMail).not.toHaveBeenCalled();
  });
});
