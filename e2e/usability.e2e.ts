import { expect, test } from '@playwright/test'

const sampleText = 'Loop yarn through the marker.'
function pdfFixture() {
  const contents = 'BT /F1 18 Tf 30 130 Td (' + sampleText + ') Tj ET'
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources << /Font << /F1 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + contents.length + ' >>\nstream\n' + contents + '\nendstream',
  ]
  let body = '%PDF-1.4\n'
  const offsets = objects.map((object, index) => {
    const offset = body.length
    body += (index + 1) + ' 0 obj\n' + object + '\nendobj\n'
    return offset
  })
  const xref = body.length
  return Buffer.from(body + 'xref\n0 7\n0000000000 65535 f \n' +
    offsets.map(offset => String(offset).padStart(10, '0') + ' 00000 n \n').join('') +
    'trailer\n<< /Root 1 0 R /Size 7 >>\nstartxref\n' + xref + '\n%%EOF\n')
}

test('selects and copies PDF text, retains its source across zoom and pages, and saves an editable project stitch', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/hookmarked/')
  await page.getByRole('button', { name: 'New project', exact: true }).first().click()
  await page.getByLabel('Project name').fill('PDF practice')
  await page.getByLabel('Pattern Size / Variant').fill('Version B')
  await page.getByLabel('Pattern attachment').selectOption('PDF')
  await page.getByLabel('Pattern title').fill('Practice chart')
  await page.getByLabel('Import PDF from Files').setInputFiles({ name: 'practice.pdf', mimeType: 'application/pdf', buffer: pdfFixture() })
  await page.getByRole('button', { name: 'Save changes', exact: true }).click()
  await expect(page.getByText('Version B', { exact: true })).toBeVisible()
  await page.getByRole('navigation', { name: 'Project sections' }).getByRole('button', { name: 'Pattern', exact: true }).click()
  await page.getByRole('button', { name: 'Select Text', exact: true }).click()
  const span = page.locator('.pdf-text-layer span').filter({ hasText: sampleText })
  await expect(span).toBeVisible()
  const position = await span.evaluate(node => {
    const bounds = node.getBoundingClientRect()
    const canvas = node.closest('.pdf-page')!.querySelector('canvas')!.getBoundingClientRect()
    return { x: (bounds.left - canvas.left) / canvas.width, width: bounds.width / canvas.width }
  })
  expect(position.x).toBeCloseTo(0.1)
  expect(position.width).toBeGreaterThan(.5)
  await span.evaluate(node => {
    const range = document.createRange()
    range.selectNodeContents(node)
    const selection = getSelection()!
    selection.removeAllRanges()
    selection.addRange(range)
  })
  const add = page.getByRole('button', { name: 'Add Stitch from Selection', exact: true })
  await expect(add).toBeEnabled()
  await page.getByRole('button', { name: 'Copy Selected Text', exact: true }).click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(sampleText)
  await page.getByRole('button', { name: 'Zoom in' }).click()
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe(sampleText)
  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page.getByText('No selectable text is available on this page.')).toBeVisible()
  await expect(page.getByText('Selection from page 1')).toBeVisible()
  await page.getByRole('button', { name: 'Previous page' }).click()
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe(sampleText)
  await add.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel('Written instructions')).toHaveValue(sampleText)
  await dialog.getByLabel('Stitch name').fill('Fixture marker loop')
  await dialog.getByLabel('US abbreviation').fill('fml')
  await dialog.getByLabel('Written instructions').fill('1. Draw a loop.\nStep 2: Pull through.')
  await dialog.getByRole('button', { name: 'Save and link stitch' }).click()
  await expect(dialog).toBeHidden()
  await page.getByRole('navigation', { name: 'Project sections' }).getByRole('button', { name: 'Stitch Notes' }).click()
  await expect(page.getByRole('heading', { name: 'Fixture marker loop · US fml' })).toBeVisible()
  await expect(page.getByText('Practice chart · Page 1')).toBeVisible()
  await expect(page.locator('main ol li')).toHaveText(['Draw a loop.', 'Pull through.'])
  for (const [width, height] of [[390, 844], [820, 1180], [1440, 950]]) {
    await page.setViewportSize({ width, height })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
})

test('keeps starter projects optional and asks before saving a duplicate stitch', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 950 })
  await page.goto('/hookmarked/#projects')
  await expect(page.getByRole('heading', { name: 'No matching projects' })).toBeVisible()
  await page.getByRole('button', { name: 'Load sample projects' }).click()
  await expect(page.getByRole('heading', { name: 'Sunday Morning Blanket' })).toBeVisible()
  await page.goto('/hookmarked/#stitches')
  await page.getByRole('button', { name: 'Add stitch', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Stitch name').fill('  Single   Crochet ')
  await dialog.getByLabel('Written instructions').fill('Work the loops in a different way.')
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog.getByRole('region', { name: 'Possible duplicate stitches' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Use existing Single crochet' }).click()
  await expect(page.getByRole('heading', { name: 'Single crochet', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Delete stitch' })).toHaveCount(0)
})

test('shows component yarn usage and adjusts fractional stock without changing purchased quantity', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 950 })
  await page.goto('/hookmarked/#materials')
  await page.getByRole('button', { name: 'Add yarn' }).click()
  let dialog = page.getByRole('dialog')
  await dialog.getByLabel('Product or line').fill('Fixture worsted')
  await dialog.getByLabel('Remaining skeins').fill('3.25')
  await dialog.getByLabel('Originally purchased skeins').fill('5')
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Unassigned')).toBeVisible()
  await page.goto('/hookmarked/#projects')
  await page.getByRole('button', { name: 'New project' }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByLabel('Project name').fill('Sizing practice')
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await page.getByRole('button', { name: 'Component', exact: true }).click()
  await dialog.getByLabel('Component name').fill('Yoke')
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByLabel('Working on')).not.toHaveValue('')
  await page.getByRole('navigation', { name: 'Project sections' }).getByRole('button', { name: 'Yarn & Hooks' }).click()
  await page.getByRole('button', { name: 'Edit current hook and yarn' }).click()
  await dialog.getByLabel('Yarn inventory').selectOption({ label: 'Fixture worsted' })
  await dialog.getByRole('button', { name: 'Save current materials' }).click()
  await expect(dialog).toBeHidden()
  await page.goto('/hookmarked/#materials')
  await expect(page.locator('.yarn-usage')).toContainText('3.25 skeins remaining · Purchased 5')
  await expect(page.getByRole('button', { name: 'Sizing practice', exact: true })).toBeVisible()
  await expect(page.locator('.yarn-usage')).toContainText('Yoke')
  await page.getByRole('button', { name: '−½ skein' }).click()
  await expect(page.locator('.yarn-usage')).toContainText('2.75 skeins remaining · Purchased 5')
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(page.locator('.yarn-usage')).toContainText('3.25 skeins remaining · Purchased 5')
  await page.getByRole('button', { name: 'Sizing practice', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Sizing practice', exact: true })).toBeVisible()
})

test('requires confirmation before deleting a custom stitch and its project note', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 950 })
  await page.goto('/hookmarked/#projects')
  await page.getByRole('button', { name: 'New project' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Project name').fill('Deletion practice')
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  const project = page.getByRole('navigation', { name: 'Project sections' })
  await project.getByRole('button', { name: 'Stitch Notes' }).click()
  const notesUrl = page.url()
  await page.getByRole('button', { name: 'Add Stitch', exact: true }).click()
  await dialog.getByRole('button', { name: 'Create a new stitch' }).click()
  await dialog.getByLabel('Stitch name').fill('Deletable fixture')
  await dialog.getByLabel('Written instructions').fill('Practice with scrap yarn.')
  await dialog.getByRole('button', { name: 'Save and link stitch' }).click()
  await page.getByRole('button', { name: 'Add project note' }).click()
  await dialog.getByLabel('Project note').fill('Use this for the corner.')
  await dialog.getByRole('button', { name: 'Save project note' }).click()
  await expect(page.getByText('Use this for the corner.', { exact: true })).toBeVisible()
  await page.goto('/hookmarked/#stitches')
  await page.getByRole('button', { name: 'Deletable fixture', exact: true }).click()
  await page.getByRole('button', { name: 'Edit stitch' }).click()
  page.once('dialog', prompt => prompt.dismiss())
  await dialog.getByRole('button', { name: 'Delete stitch' }).click()
  await expect(dialog).toBeVisible()
  page.once('dialog', async prompt => {
    expect(prompt.message()).toContain('links and stitch-specific notes from 1 project')
    await prompt.accept()
  })
  await dialog.getByRole('button', { name: 'Delete stitch' }).click()
  await expect(dialog).toBeHidden()
  await page.goto(notesUrl)
  await expect(page.getByText('Use this for the corner.', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Deletion practice', exact: true })).toBeVisible()
})
