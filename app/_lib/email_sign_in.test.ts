import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildSignInEmail,
  consoleSender,
  createBrevoSender,
  createEmailProvider,
  createResendSender,
  MAGIC_LINK_MAX_AGE_SECONDS,
  parseMailbox,
} from "@/app/_lib/email_sign_in";

const LINK =
  "http://localhost:3000/api/auth/callback/email?token=abc&email=a%40b.com";

afterEach(() => vi.restoreAllMocks());

describe("buildSignInEmail", () => {
  it("G8: puts the link in both bodies", () => {
    const email = buildSignInEmail(LINK);

    expect(email.subject).toBe("Seu link de acesso ao FSW Food");
    expect(email.text).toContain(LINK);
    expect(email.html).toContain(LINK.replace("&", "&amp;"));
  });

  it("G8: escapes the link inside the HTML", () => {
    const email = buildSignInEmail(
      'https://x.test/"><script>alert(1)</script>',
    );

    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&quot;&gt;&lt;script&gt;");
  });
});

describe("createResendSender", () => {
  it("G8: posts the e-mail to Resend with the API key", async () => {
    const fetchFn = vi.fn(async () => new Response("{}", { status: 200 }));
    const send = createResendSender(
      "re_key",
      "FSW Food <login@fsw.test>",
      fetchFn,
    );

    await send({ identifier: "cliente@example.com", url: LINK });

    expect(fetchFn).toHaveBeenCalledOnce();
    const [url, init] = fetchFn.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers).toMatchObject({ Authorization: "Bearer re_key" });
    expect(JSON.parse(init.body as string)).toMatchObject({
      from: "FSW Food <login@fsw.test>",
      to: "cliente@example.com",
      subject: "Seu link de acesso ao FSW Food",
    });
  });

  it("G8: fails when Resend refuses, so NextAuth shows the error page", async () => {
    const fetchFn = vi.fn(async () => new Response("{}", { status: 422 }));
    const send = createResendSender("re_key", "from@fsw.test", fetchFn);

    await expect(
      send({ identifier: "cliente@example.com", url: LINK }),
    ).rejects.toThrow("status 422");
  });
});

describe("parseMailbox", () => {
  it("I2: splits a name and an address", () => {
    expect(parseMailbox("FSW Food <fsw.food@gmail.com>")).toEqual({
      name: "FSW Food",
      email: "fsw.food@gmail.com",
    });
  });

  it("I2: takes a bare address without a name", () => {
    expect(parseMailbox(" fsw.food@gmail.com ")).toEqual({
      name: undefined,
      email: "fsw.food@gmail.com",
    });
    expect(parseMailbox("<fsw.food@gmail.com>")).toEqual({
      name: undefined,
      email: "fsw.food@gmail.com",
    });
  });
});

describe("createBrevoSender", () => {
  it("I2: posts the e-mail to Brevo with the API key and a verified sender", async () => {
    const fetchFn = vi.fn(async () => new Response("{}", { status: 201 }));
    const send = createBrevoSender(
      "xkeysib-key",
      "FSW Food <fsw.food@gmail.com>",
      fetchFn,
    );

    await send({ identifier: "cliente@example.com", url: LINK });

    const [url, init] = fetchFn.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect(init.headers).toMatchObject({ "api-key": "xkeysib-key" });
    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({
      sender: { name: "FSW Food", email: "fsw.food@gmail.com" },
      to: [{ email: "cliente@example.com" }],
      subject: "Seu link de acesso ao FSW Food",
    });
    expect(body.htmlContent).toContain(LINK.replace("&", "&amp;"));
  });

  it("I2: fails when Brevo refuses, so NextAuth shows the error page", async () => {
    const fetchFn = vi.fn(async () => new Response("{}", { status: 401 }));
    const send = createBrevoSender("bad", "fsw.food@gmail.com", fetchFn);

    await expect(
      send({ identifier: "cliente@example.com", url: LINK }),
    ).rejects.toThrow("status 401");
  });
});

describe("createEmailProvider", () => {
  it("G8: is off when nothing is configured", () => {
    expect(createEmailProvider({})).toBeNull();
    expect(createEmailProvider({ RESEND_API_KEY: "re_key" })).toBeNull();
  });

  it("G8: uses Resend when the key and the sender are set", () => {
    const provider = createEmailProvider({
      RESEND_API_KEY: "re_key",
      EMAIL_FROM: "FSW Food <login@fsw.test>",
      EMAIL_LINKS_IN_CONSOLE: "true",
    });

    expect(provider).toMatchObject({
      id: "email",
      type: "email",
      from: "FSW Food <login@fsw.test>",
      maxAge: MAGIC_LINK_MAX_AGE_SECONDS,
    });
    expect(provider?.sendVerificationRequest).not.toBe(consoleSender);
  });

  it("I2: uses Brevo when only the Brevo key and the sender are set", async () => {
    const fetchFn = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}", { status: 201 }));
    const provider = createEmailProvider({
      BREVO_API_KEY: "xkeysib-key",
      EMAIL_FROM: "fsw.food@gmail.com",
      EMAIL_LINKS_IN_CONSOLE: "true",
    });

    await provider?.sendVerificationRequest({
      identifier: "cliente@example.com",
      url: LINK,
    } as never);

    expect(fetchFn).toHaveBeenCalledWith(
      "https://api.brevo.com/v3/smtp/email",
      expect.anything(),
    );
  });

  it("G8: prints the link in the console in development", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const provider = createEmailProvider({ EMAIL_LINKS_IN_CONSOLE: "true" });

    expect(provider?.sendVerificationRequest).toBe(consoleSender);
    await consoleSender({ identifier: "cliente@example.com", url: LINK });
    expect(info).toHaveBeenCalledWith(expect.stringContaining(LINK));
  });
});
