import { test, expect } from '@playwright/test'
for (const decline of [false, true]) test(`Charter ${decline ? 'skip' : 'two steps'} survives owner reload`, async ({ browser }) => {
  const a = await browser.newContext(), b = await browser.newContext()
  try {
    const host = await a.newPage(), guest = await b.newPage()
    await host.goto('/'); await host.waitForLoadState('networkidle')
    await host.getByLabel('Display name').fill('Charter owner'); await host.getByRole('button', { name: 'Create game' }).click()
    await expect(host.getByText('Investigator roster')).toBeVisible()
    await guest.goto(host.url()); await expect(guest.getByText('Investigator roster')).toBeVisible()
    await host.getByRole('button', { name: /Mark Harrigan/i }).click()
    await expect(guest.locator('.roster article').filter({ hasText: 'Mark Harrigan' })).toBeVisible()
    await guest.getByRole('button', { name: /Jim Culver/i }).click()
    await expect(host.locator('.roster article').filter({ hasText: 'Jim Culver' })).toBeVisible()
    await host.getByRole('button', { name: /Azathoth.*Doom 15/i }).click(); await host.getByRole('button', { name: 'Start game' }).click()
    await expect(host.getByText('Charter Flight: move to an adjacent space (2 remaining), or stop.')).toBeVisible()
    await expect(guest.getByRole('button', { name: 'Stop moving', exact: true })).toHaveCount(0)
    await host.reload()
    if (decline) await host.getByRole('button', { name: 'Stop moving', exact: true }).click()
    else {
      await host.locator('.encounter-choice').getByRole('button', { name: 'london', exact: true }).click()
      await host.reload()
      await expect(host.getByText('Charter Flight: move to an adjacent space (1 remaining), or stop.')).toBeVisible()
      await expect(guest.getByRole('button', { name: 'Stop moving', exact: true })).toHaveCount(0)
      await host.locator('.encounter-choice').getByRole('button', { name: 'rome', exact: true }).click()
    }
    await expect(host.locator('.encounter-choice')).toHaveCount(0)
    await expect(host.getByText('Your action · 1 remaining', { exact: true })).toBeVisible()
    await host.reload(); await expect(host.getByText('Your action · 1 remaining', { exact: true })).toBeVisible()
    await expect(host.getByRole('button', { name: 'Stop moving', exact: true })).toHaveCount(0)
  } finally { await a.close(); await b.close() }
})
