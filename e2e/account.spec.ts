import { test, expect, someProduct } from "./fixtures";

// Signed-out visitors: account pages send them to sign in (and back), and nothing personal is shown.
for (const path of ["/account", "/account/orders", "/account/reviews", "/account/notifications", "/checkout"]) {
  test(`${path} asks a visitor to sign in`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`/signin\\?next=${encodeURIComponent(path)}$`));
  });
}

test("sign-in page shows the email form (no code is sent)", async ({ page }) => {
  await page.goto("/signin");
  await expect(page.getByRole("heading", { name: "Sign in to DoorKart" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: /email/i })).toBeVisible();
  await expect(page.getByRole("button", { name: "Email me a code" })).toBeVisible();
});

test("a product page invites a visitor to sign in to review", async ({ page }) => {
  const item = await someProduct(page);
  await page.goto(`/products/${item.slug}`);
  await expect(page.getByRole("link", { name: "Sign in to write a review" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Notifications" })).toHaveCount(0);
});

test("account API routes refuse visitors", async ({ request }) => {
  for (const path of ["/api/account/orders", "/api/account/reviews", "/api/account/notifications", "/api/account/notifications/unread-count"]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(401);
  }
});
