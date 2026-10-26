import { test, expect } from "@playwright/test";

test("Ongoing source survives initial sync/reload, forbids Rest, disappears at next Reckoning", async ({ browser }) => {
  const a = await browser.newContext(), b = await browser.newContext();
  try {
    const host = await a.newPage(), guest = await b.newPage();
    await host.goto("/"); await host.waitForLoadState("networkidle");
    await host.getByLabel("Display name").fill("Sightings");
    await host.getByRole("button", { name: "Create game" }).click();
    await expect(host.getByText("Investigator roster")).toBeVisible();
    await guest.goto(host.url()); await expect(guest.getByText("Investigator roster")).toBeVisible();
    await host.getByRole("button", { name: /Trish Scarborough/i }).click();
    await expect(guest.locator(".roster article").filter({ hasText: "Trish Scarborough" })).toBeVisible();
    await guest.getByRole("button", { name: /Mark Harrigan/i }).click();
    await expect(host.locator(".roster article").filter({ hasText: "Mark Harrigan" })).toBeVisible();
    await host.getByRole("button", { name: /Azathoth.*Doom 15/i }).click();
    await host.getByRole("button", { name: "Start game" }).click();
    await expect(host.getByRole("region", { name: "Ongoing Mythos", exact: true })).toHaveCount(0);
    await host.getByRole("button", { name: "Resolve card text" }).click();
    for (const page of [host, guest]) await expect(page.getByAltText("Ongoing Mythos card: Strange Sightings")).toBeVisible();
    await guest.reload();
    await expect(guest.getByText("Investigators cannot perform Rest actions. Discard at Reckoning.")).toBeVisible();
    await host.getByRole("button", { name: "Begin next round" }).click();
    await host.getByRole("button", { name: "Rest", exact: true }).click();
    await expect(host.locator(".game-error").filter({ hasText: "Strange Sightings prevents Rest actions." })).toBeVisible();
    await expect(host.getByText("Your action · 2 remaining", { exact: true })).toBeVisible();
    await host.getByRole("button", { name: "End actions" }).click();
    await host.getByRole("button", { name: "Resolve next printed icon" }).click();
    for (const page of [host, guest]) {
      await expect(page.getByAltText("Ongoing Mythos card: Strange Sightings")).toHaveCount(0);
      await expect(page.getByText(/2\/3 icons resolved/)).toBeVisible();
      expect(await page.locator("body").innerHTML()).not.toMatch(/mythos_green_02|deckOrderById|tokenPoolById/);
    }
    await guest.reload(); await expect(guest.getByAltText("Ongoing Mythos card: Strange Sightings")).toHaveCount(0);
  } finally { await Promise.allSettled([a.close(), b.close()]); }
});
