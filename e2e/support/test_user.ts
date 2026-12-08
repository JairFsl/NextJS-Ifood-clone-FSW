import { readFileSync } from "node:fs";
import path from "node:path";

export const TEST_USER = {
  id: "e2e-test-user",
  name: "E2E Test User",
  email: "e2e@example.test",
};

/** Browser state (written by `global_setup.ts`) that makes the app see the test user as signed in. */
export const signedInState = path.join(
  __dirname,
  "..",
  ".auth",
  "signed_in.json",
);

export const readSignedInCookies = () =>
  JSON.parse(readFileSync(signedInState, "utf8")).cookies;
