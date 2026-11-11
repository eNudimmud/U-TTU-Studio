import type { Page } from "@playwright/test";

/** Same-origin relay of GET https://api.comfy.org/customers/cloud-subscription-status. */
export const SUBSCRIPTION_PROBE = "**/api/router/customers/cloud-subscription-status";
const KEY = "comfyui-test-key-0001";

/** A Comfy key in this browser, so a signed-in visitor can be asked about. */
export async function linkComfyKey(page: Page) {
  await page.addInitScript(key => {
    localStorage.setItem("u-ttu-rendu", JSON.stringify({ mode: "key", key }));
  }, KEY);
}

/** The subscription read, and a balance read so the credit chip can leave “loading”. */
export async function mockSubscription(page: Page, active: boolean | "down") {
  await page.route(SUBSCRIPTION_PROBE, route => {
    if (route.request().method() !== "GET") return route.abort();
    if (active === "down") return route.abort("failed");
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ is_active: active }),
    });
  });
  await page.route("**/api/router/customers/balance", route => {
    if (route.request().method() !== "GET") return route.fallback();
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ amount_micros: 5, currency: "usd" }),
    });
  });
}

/**
 * Cinema and Anime specs that are not about the gate. Answers the status read
 * as subscribed and does not sign the visitor in, so the connect chip stays.
 */
export async function allowSubscribedUniverse(page: Page) {
  await mockSubscription(page, true);
}
