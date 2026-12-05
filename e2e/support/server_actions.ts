import { APIRequestContext, Page } from "@playwright/test";

export interface CapturedServerAction {
  actionId: string;
  url: string;
}

/** Rewrites the arguments of every Server Action the page sends, like a tampered client would. */
export function rewriteServerActions(
  page: Page,
  rewrite: (args: unknown[]) => unknown[],
) {
  return page.route("**/*", (route) => {
    const request = route.request();
    if (!request.headers()["next-action"]) return route.continue();

    const args = JSON.parse(request.postData() ?? "[]");
    return route.continue({ postData: JSON.stringify(rewrite(args)) });
  });
}

/** Runs `trigger` and returns the id of the Server Action it calls, without letting the call reach the server. */
export async function captureServerAction(
  page: Page,
  trigger: () => Promise<void>,
) {
  const captured = new Promise<CapturedServerAction>((resolve) => {
    page.route("**/*", (route) => {
      const request = route.request();
      const actionId = request.headers()["next-action"];
      if (!actionId) return route.continue();

      resolve({ actionId, url: request.url() });
      return route.abort();
    });
  });

  await trigger();
  return captured;
}

/** Calls a Server Action straight over HTTP, bypassing the app's UI. */
export function callServerAction(
  request: APIRequestContext,
  { actionId, url }: CapturedServerAction,
  args: unknown[],
) {
  return request.post(url, {
    headers: {
      "Next-Action": actionId,
      "Content-Type": "text/plain;charset=UTF-8",
      Origin: new URL(url).origin,
    },
    data: JSON.stringify(args),
  });
}
