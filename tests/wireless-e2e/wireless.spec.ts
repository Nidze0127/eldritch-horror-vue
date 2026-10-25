import { test, expect } from '@playwright/test'
for (const decline of [false, true]) test(`Wireless ${decline ? 'skip' : 'two Clues'} survives owner reload`, async ({ browser }) => {
  const a = await browser.newContext(), b = await browser.newContext()
  try {
    const host = await a.newPage(), guest = await b.newPage()
    await host.goto('/'); await host.waitForLoadState('networkidle')
    await host.getByLabel('Display name').fill('Wireless owner'); await host.getByRole('button', { name: 'Create game' }).click()
    await expect(host.getByText('Investigator roster')).toBeVisible()
    await guest.goto(host.url()); await expect(guest.getByText('Investigator roster')).toBeVisible()
    await host.getByRole('button', { name: /Mark Harrigan/i }).click()
    await expect(guest.locator('.roster article').filter({ hasText: 'Mark Harrigan' })).toBeVisible()
    await guest.getByRole('button', { name: /Jim Culver/i }).click()
    await expect(host.locator('.roster article').filter({ hasText: 'Jim Culver' })).toBeVisible()
    await host.getByRole('button', { name: /Azathoth.*Doom 15/i }).click(); await host.getByRole('button', { name: 'Start game' }).click()
    await expect(host.getByText('Choose another investigator for Wireless Report, or skip transfer.')).toBeVisible()
    await expect(guest.getByRole('button', { name: 'Skip transfer', exact: true })).toHaveCount(0)
    await host.reload()
    if (decline) await host.getByRole('button', { name: 'Skip transfer', exact: true }).click()
    else {
      await host.locator('.encounter-choice').getByRole('button', { name: 'jim_culver', exact: true }).click()
      await host.reload()
      await expect(host.getByText('Choose how many Clues to give with Wireless Report.')).toBeVisible()
      await expect(guest.getByRole('button', { name: 'Give 2 Clues', exact: true })).toHaveCount(0)
      await host.getByRole('button', { name: 'Give 2 Clues', exact: true }).click()
    }
    await expect(host.locator('.encounter-choice')).toHaveCount(0)
    await expect(host.getByText('Your action · 1 remaining', { exact: true })).toBeVisible()
    await host.reload(); await expect(host.getByText('Your action · 1 remaining', { exact: true })).toBeVisible()
    await expect(host.getByRole('button', { name: 'Skip transfer', exact: true })).toHaveCount(0)
  } finally { await a.close(); await b.close() }
})
