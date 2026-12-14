import { expect, test, type Locator, type Page } from '@playwright/test'

async function followFromCurrentPosition(page: Page, link: Locator) {
  await link.scrollIntoViewIfNeeded()
  const y = await page.evaluate(() => window.scrollY)
  expect(y).toBeGreaterThan(0)
  await link.click()
  return y
}

test('related entries retain each parent name and scroll position', async ({ page }) => {
  await page.goto('/hookmarked/#stitches/reference-sunburst-granny')
  await expect(page.getByRole('heading', { name: 'Sunburst granny square' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Stitch Library', exact: true }).last()).toBeVisible()
  const sunburst = await followFromCurrentPosition(page, page.getByRole('button', { name: 'Magic ring', exact: true }))
  await expect(page.getByRole('heading', { name: 'Magic ring', exact: true })).toBeVisible()

  const ring = await followFromCurrentPosition(page, page.getByRole('button', { name: 'Chain ch', exact: true }))
  await expect(page.getByRole('heading', { name: 'Chain', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Magic ring', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Magic ring', exact: true })).toBeVisible()
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(Math.round(ring))

  await page.getByRole('button', { name: 'Sunburst granny square', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Sunburst granny square', exact: true })).toBeVisible()
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(Math.round(sunburst))
  await page.getByRole('button', { name: 'Stitch Library', exact: true }).last().click()
  await expect(page.getByRole('heading', { name: 'Stitch Library', exact: true })).toBeVisible()
})

test('uses library navigation for a direct entry and skips a missing related definition', async ({ page }) => {
  await page.goto('/hookmarked/#stitches/reference-magic-ring')
  await expect(page.getByRole('heading', { name: 'Magic ring', exact: true })).toBeVisible()
  await page.evaluate(async () => {
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('hookmarked')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const database = open.result
        const tx = database.transaction('stitches', 'readwrite')
        tx.objectStore('stitches').delete('reference-0')
        tx.oncomplete = () => { database.close(); resolve() }
        tx.onerror = () => { database.close(); reject(tx.error) }
      }
    })
  })
  await page.reload()
  await expect(page.getByRole('button', { name: 'Chain ch', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Single crochet sc', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Stitch Library', exact: true }).last().click()
  await expect(page.getByRole('heading', { name: 'Stitch Library', exact: true })).toBeVisible()
})
