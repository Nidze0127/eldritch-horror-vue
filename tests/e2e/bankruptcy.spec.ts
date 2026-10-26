import { test, expect } from "@playwright/test";

test("Bankruptcy activation and Lead Reckoning order survive reload on two peers", async ({ browser }) => {
  const a = await browser.newContext(), b = await browser.newContext();
  try {
    const host = await a.newPage(), guest = await b.newPage();
    await host.goto("/"); await host.waitForLoadState("networkidle");
    await host.getByLabel("Display name").fill("Bankruptcy");
    await host.getByRole("button", { name: "Create game" }).click();
    await expect(host.getByText("Investigator roster")).toBeVisible();
    await guest.goto(host.url()); await expect(guest.getByText("Investigator roster")).toBeVisible();
    await host.getByRole("button", { name: /Trish Scarborough/i }).click();
    await expect(guest.locator(".roster article").filter({ hasText: "Trish Scarborough" })).toBeVisible();
    await guest.getByRole("button", { name: /Mark Harrigan/i }).click();
    await expect(host.locator(".roster article").filter({ hasText: "Mark Harrigan" })).toBeVisible();
    await host.getByRole("button", { name: /Azathoth.*Doom 15/i }).click();
    await host.getByRole("button", { name: "Start game" }).click();
    await host.getByRole("button", { name: "Resolve card text" }).click();
    for (const page of [host, guest]) await expect(page.getByAltText("Ongoing Mythos card: Driven to Bankruptcy")).toBeVisible();
    await guest.reload();
    await expect(guest.getByText(/Cards cannot be placed in the Reserve/)).toBeVisible();
    await expect(guest.locator(".reserve-card")).toHaveCount(0);
    await host.getByRole("button", { name: "Begin next round" }).click();
    await host.getByRole("button", { name: "End actions" }).click();
    await host.getByRole("button", { name: "Resolve next printed icon" }).click();
    await expect(host.getByRole("dialog", { name: "Ongoing Mythos Reckoning order" })).toBeVisible();
    await host.reload();
    await host.getByRole("dialog", { name: "Ongoing Mythos Reckoning order" }).getByRole("button", { name: "Driven to Bankruptcy" }).click();
    for (const page of [host, guest]) {
      await expect(page.getByAltText("Ongoing Mythos card: Driven to Bankruptcy")).toHaveCount(0);
      await expect(page.getByAltText("Ongoing Mythos card: Strange Sightings")).toHaveCount(0);
      await expect(page.getByText(/2\/3 icons resolved/)).toBeVisible();
      expect(await page.locator("body").innerHTML()).not.toMatch(/mythos_green_02|deckOrderById|tokenPoolById/);
    }
    await expect(guest.locator(".reserve-card")).toHaveCount(4);
  } finally { await Promise.allSettled([a.close(), b.close()]); }
});
