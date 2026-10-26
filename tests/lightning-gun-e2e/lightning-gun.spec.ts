import { test, expect } from "@playwright/test";
test("Lightning Gun action damages the real target and synchronizes both players", async ({
  browser,
}) => {
  const a = await browser.newContext(),
    b = await browser.newContext();
  try {
    const host = await a.newPage(),
      guest = await b.newPage();
    await host.goto("/");
    await host.waitForLoadState("networkidle");
    await host.getByLabel("Display name").fill("Gun holder");
    await host.getByRole("button", { name: "Create game" }).click();
    await expect(host.getByText("Investigator roster")).toBeVisible();
    await guest.goto(host.url());
    await expect(guest.getByText("Investigator roster")).toBeVisible();
    await host.getByRole("button", { name: /Mark Harrigan/i }).click();
    await expect(
      guest.locator(".roster article").filter({ hasText: "Mark Harrigan" }),
    ).toBeVisible();
    await guest.getByRole("button", { name: /Jim Culver/i }).click();
    await expect(
      host.locator(".roster article").filter({ hasText: "Jim Culver" }),
    ).toBeVisible();
    await host.getByRole("button", { name: /Azathoth.*Doom 15/i }).click();
    await host.getByRole("button", { name: "Start game" }).click();
    await host.getByRole("button", { name: /Artifacts/ }).click();
    const card = host
      .locator(".owned-assets article")
      .filter({ hasText: "Lightning Gun" });
    await expect(
      card.getByText(/Combat passive and action available/),
    ).toBeVisible();
    const before = await host.locator(".dock-vitals .health").innerText();
    await card.getByRole("button", { name: /Use Lightning Gun/ }).click();
    await expect(host.locator(".dock-vitals .health")).not.toHaveText(before);
    await expect(
      card.getByRole("button", { name: /Use Lightning Gun/ }),
    ).toBeDisabled();
    await expect(
      host.getByRole("button", { name: /Deep One · 1 damage/ }),
    ).toHaveCount(0);
    await host.reload();
    await host.getByRole("button", { name: /Artifacts/ }).click();
    await expect(
      host.getByRole("button", { name: /Use Lightning Gun/ }),
    ).toBeDisabled();
  } finally {
    await a.close();
    await b.close();
  }
});
