import { test, expect } from "@playwright/test";
for (const discard of [false, true])
  test(`Burden Item multiselect allows zero or many (${discard})`, async ({
    browser,
  }) => {
    const a = await browser.newContext(),
      b = await browser.newContext();
    try {
      const host = await a.newPage(),
        guest = await b.newPage();
      await host.goto("/");
      await host.waitForLoadState("networkidle");
      await host.getByLabel("Display name").fill("Burden");
      await host.getByRole("button", { name: "Create game" }).click();
      await expect(host.getByText("Investigator roster")).toBeVisible();
      await guest.goto(host.url());
      await expect(guest.getByText("Investigator roster")).toBeVisible();
      await host.getByRole("button", { name: /Trish Scarborough/i }).click();
      await guest.getByRole("button", { name: /Mark Harrigan/i }).click();
      await expect(
        host.locator(".roster article").filter({ hasText: "Mark Harrigan" }),
      ).toBeVisible();
      await host.getByRole("button", { name: /Azathoth.*Doom 15/i }).click();
      await host.getByRole("button", { name: "Start game" }).click();
      await host.getByRole("button", { name: "Resolve card text" }).click();
      const panel = host.getByRole("dialog", { name: "Encounter choice" });
      await expect(panel.getByRole("checkbox")).toHaveCount(3);
      await expect(guest.getByRole("checkbox")).toHaveCount(0);
      await host.reload();
      await expect(panel.getByRole("checkbox")).toHaveCount(3);
      if (discard)
        for (const check of await panel.getByRole("checkbox").all())
          await check.check();
      await panel
        .getByRole("button", { name: "Confirm Item discards" })
        .click();
      if (!discard)
        await panel.getByRole("button", { name: "Decline prevention" }).click();
      await expect(
        host.getByRole("button", { name: "Begin next round" }),
      ).toBeVisible();
      await expect(host.locator(".dock-vitals .health")).toHaveText(
        discard ? "♥ 5" : "♥ 2",
      );
      for (const page of [host, guest])
        expect(await page.locator("body").innerHTML()).not.toMatch(
          /burdenGreed|offeredItems|deckOrderById/,
        );
    } finally {
      await Promise.allSettled([a.close(), b.close()]);
    }
  });
