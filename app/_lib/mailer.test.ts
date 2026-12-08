import { afterEach, describe, expect, it, vi } from "vitest";
import {
  consoleMailer,
  createBrevoMailer,
  createMailer,
  parseMailbox,
} from "@/app/_lib/mailer";

const MESSAGE = {
  to: "cliente@example.com",
  subject: "Assunto",
  html: "<p>Olá</p>",
  text: "Olá",
};

afterEach(() => vi.restoreAllMocks());

describe("parseMailbox", () => {
  it("I2: splits a name and an address", () => {
    expect(parseMailbox("FSW Food <fsw.food@gmail.com>")).toEqual({
      name: "FSW Food",
      email: "fsw.food@gmail.com",
    });
    expect(parseMailbox("FSW Food<fsw.food@gmail.com>")).toEqual({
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

describe("createBrevoMailer", () => {
  it("I2: posts the e-mail to Brevo with the API key, a verified sender and both bodies", async () => {
    const fetchFn = vi.fn(async () => new Response("{}", { status: 201 }));
    const send = createBrevoMailer(
      "xkeysib-key",
      "FSW Food <fsw.food@gmail.com>",
      fetchFn,
    );

    await send(MESSAGE);

    const [url, init] = fetchFn.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect(init.headers).toMatchObject({ "api-key": "xkeysib-key" });
    expect(JSON.parse(init.body as string)).toEqual({
      sender: { name: "FSW Food", email: "fsw.food@gmail.com" },
      to: [{ email: "cliente@example.com" }],
      subject: "Assunto",
      htmlContent: "<p>Olá</p>",
      textContent: "Olá",
    });
  });

  it("I2: fails when Brevo refuses, so the caller can show an error", async () => {
    const fetchFn = vi.fn(async () => new Response("{}", { status: 401 }));
    const send = createBrevoMailer("bad", "fsw.food@gmail.com", fetchFn);

    await expect(send(MESSAGE)).rejects.toThrow("status 401");
  });
});

describe("createMailer", () => {
  it("G8: is off when nothing is configured", () => {
    expect(createMailer({})).toBeNull();
    expect(createMailer({ BREVO_API_KEY: "xkeysib-key" })).toBeNull();
  });

  it("I2: uses Brevo when the key and the sender are set, even with the console on", async () => {
    const fetchFn = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}", { status: 201 }));
    const send = createMailer({
      BREVO_API_KEY: "xkeysib-key",
      EMAIL_FROM: "fsw.food@gmail.com",
      EMAIL_LINKS_IN_CONSOLE: "true",
    });

    await send?.(MESSAGE);

    expect(fetchFn).toHaveBeenCalledWith(
      "https://api.brevo.com/v3/smtp/email",
      expect.anything(),
    );
  });

  it("G8: prints the e-mail in the console in development", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});

    expect(createMailer({ EMAIL_LINKS_IN_CONSOLE: "true" })).toBe(
      consoleMailer,
    );
    await consoleMailer(MESSAGE);
    expect(info).toHaveBeenCalledWith(
      expect.stringContaining("cliente@example.com: Assunto\nOlá"),
    );
  });
});
