import JSZip from 'jszip'
import { z } from 'zod'
import { assetIds, snapshotSchema, type Asset } from './model'
import type { Repository } from './repository'

const fileSchema = z.object({
  id: z.string().regex(/^[\w-]+$/), name: z.string(), type: z.string(),
  size: z.number().int().nonnegative(), hash: z.string().regex(/^[a-f0-9]{64}$/),
})
const manifestSchema = z.object({
  format: z.literal('hookmarked'), version: z.literal(1), snapshot: snapshotSchema, files: z.array(fileSchema),
})
async function hash(bytes: ArrayBuffer) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), byte => byte.toString(16).padStart(2, '0')).join('')
}
export async function makeBackup(repository: Repository) {
  const { snapshot, assets } = await repository.exportData()
  if (assetIds(snapshot).size !== assets.length) throw new Error('A referenced file is missing. The backup was canceled.')
  const zip = new JSZip()
  const files = []
  for (const { id, name, type, data } of assets) {
    const bytes = await data.arrayBuffer()
    files.push({ id, name, type, size: bytes.byteLength, hash: await hash(bytes) })
    zip.file('files/' + id, bytes)
  }
  zip.file('hookmarked.json', JSON.stringify({ format: 'hookmarked', version: 1, snapshot, files }))
  return zip.generateAsync({ type: 'blob', mimeType: 'application/zip', compression: 'STORE' })
}
export async function readBackup(file: Blob) {
  const zip = await JSZip.loadAsync(await file.arrayBuffer())
  const entry = zip.file('hookmarked.json')
  if (!entry) throw new Error('This ZIP does not contain a Hookmarked manifest.')
  const parsed = manifestSchema.safeParse(JSON.parse(await entry.async('string')))
  if (!parsed.success) throw new Error('This backup has an unsupported version or invalid records.')
  const { snapshot, files } = parsed.data
  const distinct = (records: { id: string }[]) => new Set(records.map(record => record.id)).size === records.length
  const referenced = assetIds(snapshot)
  if (!Object.values(snapshot).every(distinct) || !distinct(files) ||
      files.length !== referenced.size || files.some(file => !referenced.has(file.id))) {
    throw new Error('The backup contains duplicate records or inconsistent file references.')
  }
  const assets: Asset[] = []
  for (const { id, name, type, size, hash: expected } of files) {
    const item = zip.file('files/' + id)
    if (!item) throw new Error('Missing backup file: ' + name)
    const bytes = await item.async('arraybuffer')
    if (bytes.byteLength !== size || await hash(bytes) !== expected) throw new Error('Corrupt backup file: ' + name)
    assets.push({ id, name, type, data: new Blob([bytes], { type }) })
  }
  return { snapshot, assets }
}
export async function restoreBackup(repository: Repository, backup: Awaited<ReturnType<typeof readBackup>>) {
  for (const asset of backup.assets) {
    const existing = await repository.asset(asset.id)
    if (existing && await hash(await existing.data.arrayBuffer()) !== await hash(await asset.data.arrayBuffer())) {
      throw new Error('An imported file conflicts with an existing file: ' + asset.name)
    }
  }
  return repository.restore(backup.snapshot, backup.assets)
}
