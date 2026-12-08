import { readFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { defineConfig, devices } from "@playwright/test";

const testEnv = parseEnv(
  readFileSync(path.join(__dirname, ".env.test"), "utf8"),
) as Record<string, string>;

Object.assign(process.env, testEnv);

const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/support/global_setup.ts",
  workers: 1,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? "github" : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: testEnv.NEXTAUTH_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chrome",
      use: {
        ...devices["Desktop Chrome"],
        channel: isCI ? undefined : "chrome",
      },
    },
  ],
  webServer: {
    command: "pnpm test:e2e:server",
    url: testEnv.NEXTAUTH_URL,
    env: testEnv,
    timeout: 300_000,
    reuseExistingServer: process.env.E2E_REUSE_SERVER === "1",
  },
});
