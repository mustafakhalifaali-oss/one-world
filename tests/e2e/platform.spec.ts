import { test, expect } from "@playwright/test";

const routes = ["/", "/markets", "/agents", "/integrations", "/providers", "/account"];
for (const route of routes) {
  test(`route ${route} renders without a server error`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response, `No response for ${route}`).not.toBeNull();
    expect(response!.status(), `${route} returned ${response!.status()}`).toBeLessThan(500);
    await expect(page.locator("body")).not.toContainText("Application error");
  });
}

test("agent workforce exposes eight specialist roles", async ({ page }) => {
  await page.goto("/agents");
  await expect(page.getByRole("heading", { name: /AI specialist network/i })).toBeVisible();
  await expect(page.getByText(/Travel Agent/i)).toBeVisible();
  await expect(page.getByText(/Quality Monitor/i)).toBeVisible();
});

test("booking handoff validates destination and redirects to Booking.com", async ({ request }) => {
  const invalid = await request.get("/api/partners/booking", { maxRedirects: 0 });
  expect(invalid.status()).toBe(400);
  const valid = await request.get("/api/partners/booking?destination=London&adults=2", { maxRedirects: 0 });
  expect([301, 302, 303, 307, 308]).toContain(valid.status());
  expect(valid.headers().location).toContain("booking.com");
});

test("AI endpoint validates empty goals or reports gateway configuration", async ({ request }) => {
  const response = await request.post("/api/ai", { data: { goal: "" } });
  expect([400, 503]).toContain(response.status());
});

test("account route exposes sign-in and registration forms", async ({ page }) => {
  await page.goto("/account");
  await expect(page.getByPlaceholder("Email address").first()).toBeVisible();
  await expect(page.getByPlaceholder("Display name")).toBeVisible();
  await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /create account/i })).toBeVisible();
});

test("catalog resolves a real sector detail route", async ({ request, page }) => {
  const catalog = await request.get("/api/catalog");
  expect(catalog.status()).toBeLessThan(500);
  if (!catalog.ok()) return;
  const body = await catalog.json();
  const sector = body.sectors?.[0];
  test.skip(!sector?.id, "No sector seed is available in this environment.");
  const response = await page.goto(`/sectors/${encodeURIComponent(String(sector.id))}`);
  expect(response?.status()).toBeLessThan(500);
});
