import { test, expect } from "@playwright/test";
test("Silver Key colleague accepts exact group allocation after reload", async ({
  browser,
}) => {
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
    browser.newContext(),
  ]);
  try {
    const pages = await Promise.all(contexts.map((c) => c.newPage())),
      host = pages[0]!;
    await host.goto("/");
    await host.waitForLoadState("networkidle");
    await host.getByLabel("Display name").fill("Group");
    await host.getByRole("button", { name: "Create game" }).click();
    await expect(host.getByText("Investigator roster")).toBeVisible();
    for (const page of pages.slice(1)) {
      await page.goto(host.url());
      await expect(page.getByText("Investigator roster")).toBeVisible();
    }
    const names = [/Trish Scarborough/i, /Mark Harrigan/i, /Norman Withers/i];
    for (let i = 0; i < 3; i++) {
      await pages[i]!.getByRole("button", { name: names[i] }).click();
      for (const page of pages)
        await expect(
          page.locator(".roster article").filter({ hasText: names[i] }),
        ).toBeVisible();
    }
    await expect(
      host.locator(".roster article").filter({ hasText: "Norman Withers" }),
    ).toBeVisible();
    await host.getByRole("button", { name: /Azathoth.*Doom 15/i }).click();
    await host.getByRole("button", { name: "Start game" }).click();
    await host.getByRole("button", { name: "Resolve card text" }).click();
    const panel = host.getByRole("dialog", { name: "Encounter choice" });
    await expect(panel.getByRole("checkbox")).toHaveCount(5);
    await host.reload();
    await expect(panel.getByRole("checkbox")).toHaveCount(5);
    for (const page of pages.slice(1))
      await expect(page.getByRole("checkbox")).toHaveCount(0);
    await panel
      .getByRole("checkbox", { name: /trish scarborough: Clue 1/i })
      .check();
    await panel
      .getByRole("checkbox", { name: /mark harrigan: Silver Key/i })
      .check();
    await panel.getByRole("button", { name: "Confirm group choice" }).click();
    const holder = pages[1]!,
      consent = holder.getByRole("dialog", { name: "Encounter choice" });
    await expect(
      consent.getByRole("button", {
        name: "Accept Silver Key contribution (0 Clues)",
      }),
    ).toBeVisible();
    await expect(consent).toContainText("trish scarborough: Clue 1");
    await expect(
      host.getByRole("button", {
        name: "Accept Silver Key contribution (0 Clues)",
      }),
    ).toHaveCount(0);
    await holder.reload();
    await consent
      .getByRole("button", { name: "Accept Silver Key contribution (0 Clues)" })
      .click();
    await expect(
      host.getByRole("button", { name: "Begin next round" }),
    ).toBeVisible();
    for (const page of pages)
      expect(await page.locator("body").innerHTML()).not.toMatch(
        /allForNothing|held_clues|deckOrderById|clue_arkham/,
      );
  } finally {
    await Promise.allSettled(contexts.map((c) => c.close()));
  }
});
