export const TEST_USER = {
  id: "e2e-test-user",
  name: "E2E Test User",
  email: "e2e@example.test",
};

export const TEST_SESSION_TOKEN = "e2e-test-session-token";

/** Browser state that makes the app see the test user as signed in. */
export const signedInState = {
  cookies: [
    {
      name: "next-auth.session-token",
      value: TEST_SESSION_TOKEN,
      domain: "localhost",
      path: "/",
      expires: -1,
      httpOnly: true,
      secure: false,
      sameSite: "Lax" as const,
    },
  ],
  origins: [],
};
