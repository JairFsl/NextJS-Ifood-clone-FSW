import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createSessionCookie } from "./session";
import { signedInState, TEST_USER } from "./test_user";

/** Saves the browser state of a signed-in test user for `test.use({ storageState: signedInState })`. */
async function globalSetup() {
  mkdirSync(path.dirname(signedInState), { recursive: true });
  writeFileSync(
    signedInState,
    JSON.stringify({
      cookies: [await createSessionCookie(TEST_USER)],
      origins: [],
    }),
  );
}

export default globalSetup;
