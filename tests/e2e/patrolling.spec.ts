import { test, expect } from "@playwright/test";

test("Patrolling entry and successive Lead Reckoning order survive reload on two peers", async ({ browser }) => {
  const a = await browser.newContext(), b = await browser.newContext();
  try {
    const host = await a.newPage(), guest = await b.newPage();
    await host.goto("/"); await host.waitForLoadState("networkidle");
    await host.getByLabel("Display name").fill("Patrolling");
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
    await expect(host.getByRole("dialog", { name: "Encounter choice" })).toBeVisible();
    await host.getByRole("dialog", { name: "Encounter choice" }).getByRole("button").first().click();
    for (const page of [host, guest]) await expect(page.getByAltText("Ongoing Mythos card: Patrolling the Border")).toBeVisible();
    await guest.reload();
    await expect(guest.getByText(/Cards cannot be placed in the Reserve/)).toBeVisible();

    await host.getByRole("button", { name: "Begin next round" }).click();
    await host.getByRole("button", { name: "Stand up and end actions" }).click();
    await host.getByRole("button", { name: "Resolve next printed icon" }).click();
    await expect(host.getByRole("dialog", { name: "Ongoing Mythos Reckoning order" })).toBeVisible();
    await host.reload();
    await host.getByRole("dialog", { name: "Ongoing Mythos Reckoning order" }).getByRole("button", { name: "Patrolling the Border" }).click();
    await expect(host.getByRole("dialog", { name: "Ongoing Mythos Reckoning order" })).toBeVisible();
    await expect(host.getByAltText("Ongoing Mythos card: Patrolling the Border")).toHaveCount(0);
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
