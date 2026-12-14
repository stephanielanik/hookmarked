import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { assetIds, recordSchemas, safeUrl, updateCounter, withCurrentMaterials, type CurrentMaterials, type Pattern, type Project, type Asset, type Collection, type Snapshot, type Stitch } from './model'
import { exampleProjects } from './seed'
import { remainingSkeins } from './yarn'
import { enrichLegacyStitch, normalizeStitchText, pristineReference, referenceStitches, reviseReferenceStitch } from './stitch-reference'

interface HookmarkedDB extends DBSchema {
  projects: { key: string; value: Snapshot['projects'][number] }
  patterns: { key: string; value: Snapshot['patterns'][number] }
  stitches: { key: string; value: Snapshot['stitches'][number] }
  materials: { key: string; value: Snapshot['materials'][number] }
  assets: { key: string; value: Asset }
}
export const collections = ['projects', 'patterns', 'stitches', 'materials'] as const
const stores = [...collections, 'assets'] as const

export interface Repository {
  read(): Promise<Snapshot>
  asset(id: string): Promise<Asset | undefined>
  save<K extends Collection>(collection: K, record: Snapshot[K][number], assets?: Asset[]): Promise<void>
  createProjectWithPattern(project: Project, pattern: Pattern, projectAssets: Asset[], patternAssets: Asset[]): Promise<void>
  loadSampleProjects(): Promise<void>
  adjustYarn(id: string, amount: number | 'undo'): Promise<void>
  deleteCustomStitch(id: string): Promise<void>
  updateStitchActivity(id: string, activity: { favorite: boolean } | { viewedAt: string }): Promise<void>
  linkStitch(projectId: string, stitch: string | Stitch, assets?: Asset[]): Promise<void>
  setProjectStitchNote(projectId: string, stitchId: string, note: string | null): Promise<void>
  setCurrentMaterials(projectId: string, componentId: string, materials: CurrentMaterials): Promise<void>
  remove(collection: Collection, id: string): Promise<void>
  count(project: string, component: string, counter: string, action: '+' | '-' | 'undo'): Promise<void>
  exportData(): Promise<{ snapshot: Snapshot; assets: Asset[] }>
  restore(snapshot: Snapshot, assets: Asset[]): Promise<{ added: number; duplicates: number; conflicts: number }>
  storageBytes(): Promise<number>
}

export function openRepository(name = 'hookmarked', seed = true) {
  return openDB<HookmarkedDB>(name, 5, {
    upgrade(db, oldVersion, _newVersion, tx) {
      if (oldVersion < 1) {
        for (const store of stores) db.createObjectStore(store, { keyPath: 'id' })
      }
      void (async () => {
        try {
          if (oldVersion === 1) {
            const store = tx.objectStore('projects')
            for await (const cursor of store) {
              const project = cursor.value
              await cursor.update({ ...project, quick: project.quick ?? false, easy: project.easy ?? false, nearly: project.nearly ?? false })
            }
          }
          if (seed && oldVersion < 5) {
            const library = tx.objectStore('stitches')
            const stored = await library.getAll()
            const ids = new Set(stored.map(stitch => stitch.id))
            const names = new Set(stored.filter(stitch => stitch.terminology === 'US').map(stitch => normalizeStitchText(stitch.name)))
            for (const stitch of stored) {
              const enriched = reviseReferenceStitch(enrichLegacyStitch(stitch))
              if (enriched !== stitch) await library.put(enriched)
            }
            for (const stitch of oldVersion < 3 ? referenceStitches : []) {
              const name = normalizeStitchText(stitch.name)
              if (!ids.has(stitch.id) && !names.has(name)) {
                await library.add(stitch)
                names.add(name)
              }
            }
          }
        } catch { tx.abort() }
      })()
    },
    blocking(_current, _blocked, event) { (event.target as IDBDatabase).close() },
  })
}

async function pdfFingerprint(file: Blob) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()))
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}
function patternIdentity(pattern: Pattern) {
  if (pattern.type === 'PDF') return pattern.fingerprint
  if (pattern.type === 'Website') return safeUrl(pattern.url)
  return JSON.stringify([pattern.name, pattern.designer, pattern.publication].map(value => value.trim().toLowerCase()))
}

export function createRepository(database: Promise<IDBPDatabase<HookmarkedDB>>): Repository {
  async function exportData() {
    const tx = (await database).transaction(stores, 'readonly')
    const [projects, patterns, stitches, materials, allAssets] = await Promise.all([
      tx.objectStore('projects').getAll(), tx.objectStore('patterns').getAll(),
      tx.objectStore('stitches').getAll(), tx.objectStore('materials').getAll(), tx.objectStore('assets').getAll(),
    ])
    await tx.done
    const snapshot = { projects, patterns, stitches, materials }
    const referenced = assetIds(snapshot)
    return { snapshot, assets: allAssets.filter(asset => referenced.has(asset.id)) }
  }
  return {
    async read() {
      const tx = (await database).transaction(collections)
      const [projects, patterns, stitches, materials] = await Promise.all(collections.map(store => tx.objectStore(store).getAll()) as [
        Promise<Snapshot['projects']>, Promise<Snapshot['patterns']>, Promise<Snapshot['stitches']>, Promise<Snapshot['materials']>,
      ])
      await tx.done
      return { projects, patterns, stitches, materials }
    },
    async asset(id) { return (await database).get('assets', id) },
    async save(collection, record, assets = []) {
      const validated = recordSchemas[collection].parse(record)
      const tx = (await database).transaction([collection, 'assets'], 'readwrite')
      await Promise.all([...assets.map(asset => tx.objectStore('assets').add(asset)), tx.objectStore(collection).put(validated), tx.done])
    },
    async createProjectWithPattern(project, pattern, projectAssets, patternAssets) {
      const db = await database
      const validated = recordSchemas.patterns.parse(pattern)
      const legacyFingerprints = new Map<string, string>()
      if (validated.type === 'PDF') {
        const file = patternAssets.find(asset => asset.id === validated.fileId)
        if (!file) throw new Error('Choose a PDF file.')
        validated.fingerprint = await pdfFingerprint(file.data)
        // Compute hashes for PDFs saved by older versions before entering the write transaction.
        for (const existing of await db.getAll('patterns')) {
          if (existing.type !== 'PDF' || existing.fingerprint || !existing.fileId) continue
          const asset = await db.get('assets', existing.fileId)
          if (asset) legacyFingerprints.set(existing.fileId, await pdfFingerprint(asset.data))
        }
      }
      const identity = patternIdentity(validated)
      const tx = db.transaction(['projects', 'patterns', 'assets'], 'readwrite')
      try {
        const patterns = tx.objectStore('patterns')
        const existing = (await patterns.getAll()).find(item => item.type === validated.type &&
          (item.id === validated.id || (identity && identity === (patternIdentity(item) ?? legacyFingerprints.get(item.fileId)))))
        const linked = recordSchemas.projects.parse({ ...project, patternId: existing?.id ?? validated.id })
        const assets = tx.objectStore('assets')
        await Promise.all([
          tx.objectStore('projects').add(linked),
          ...(existing ? [] : [patterns.add(validated), ...patternAssets.map(asset => assets.add(asset))]),
          ...projectAssets.map(asset => assets.add(asset)), tx.done,
        ])
      } catch (error) {
        try { tx.abort() } catch { /* transaction already closed */ }
        await tx.done.catch(() => {})
        throw error
      }
    },
    async loadSampleProjects() {
      const tx = (await database).transaction('projects', 'readwrite')
      for (const project of exampleProjects()) {
        if (!await tx.store.getKey(project.id)) await tx.store.add(project)
      }
      await tx.done
    },
    async adjustYarn(id, amount) {
      if (amount !== 'undo' && (!Number.isFinite(amount) || amount === 0)) throw new Error('Enter a valid skein adjustment.')
      const tx = (await database).transaction('materials', 'readwrite')
      const yarn = await tx.store.get(id)
      if (!yarn || yarn.kind !== 'Yarn') { await tx.done; throw new Error('This yarn is no longer available.') }
      const before = remainingSkeins(yarn)
      const next = amount === 'undo' ? yarn.previousSkeins : Number(Math.max(0, before + amount).toFixed(6))
      if (next !== undefined && Number.isFinite(next) && next !== before) {
        await tx.store.put({ ...yarn, remainingSkeins: next, previousSkeins: amount === 'undo' ? undefined : before })
      }
      await tx.done
    },
    async deleteCustomStitch(id) {
      if (id.startsWith('reference-')) throw new Error('Built-in references cannot be deleted.')
      const tx = (await database).transaction(stores, 'readwrite')
      const library = tx.objectStore('stitches')
      const target = await library.get(id)
      if (!target) { await tx.done; return }
      const [projects, patterns, stitches, materials] = await Promise.all([
        tx.objectStore('projects').getAll(), tx.objectStore('patterns').getAll(), library.getAll(), tx.objectStore('materials').getAll(),
      ])
      const remaining = stitches.filter(stitch => stitch.id !== id)
      const used = assetIds({ projects, patterns, stitches: remaining, materials })
      const changedProjects = projects.filter(project => project.stitches.includes(id) || project.stitchNotes?.some(note => note.stitchId === id))
      await Promise.all([
        library.delete(id),
        ...remaining.filter(stitch => stitch.relatedStitchIds?.includes(id)).map(stitch =>
          library.put({ ...stitch, relatedStitchIds: stitch.relatedStitchIds?.filter(link => link !== id) })),
        ...changedProjects.map(project => tx.objectStore('projects').put({
          ...project, stitches: project.stitches.filter(stitchId => stitchId !== id),
          stitchNotes: project.stitchNotes?.filter(note => note.stitchId !== id),
        })),
        ...target.photos.filter(photo => !used.has(photo)).map(photo => tx.objectStore('assets').delete(photo)),
        tx.done,
      ])
    },
    async updateStitchActivity(id, activity) {
      const tx = (await database).transaction('stitches', 'readwrite')
      const stitch = await tx.store.get(id)
      if (stitch) await tx.store.put({ ...stitch, ...activity })
      await tx.done
    },
    async linkStitch(projectId, stitch, assets = []) {
      const definition = typeof stitch === 'string' ? undefined : recordSchemas.stitches.parse(stitch)
      const stitchId = typeof stitch === 'string' ? stitch : stitch.id
      const tx = (await database).transaction(['projects', 'stitches', 'assets'], 'readwrite')
      const projects = tx.objectStore('projects')
      const library = tx.objectStore('stitches')
      const project = await projects.get(projectId)
      if (!project) { await tx.done; throw new Error('This project no longer exists.') }
      if (project.stitches.includes(stitchId)) { await tx.done; return }
      if (!definition && !await library.getKey(stitchId)) {
        await tx.done
        throw new Error('This stitch is no longer in the library.')
      }
      const writes = definition
        ? [library.add(definition), ...assets.map(asset => tx.objectStore('assets').add(asset))]
        : []
      await Promise.all([...writes, projects.put({ ...project, stitches: [...project.stitches, stitchId] }), tx.done])
    },
    async setProjectStitchNote(projectId, stitchId, note) {
      const tx = (await database).transaction('projects', 'readwrite')
      const project = await tx.store.get(projectId)
      if (!project?.stitches.includes(stitchId)) { await tx.done; throw new Error('This stitch is no longer linked.') }
      const stitchNotes = (project.stitchNotes ?? []).filter(item => item.stitchId !== stitchId)
      if (note?.trim()) stitchNotes.push({ stitchId, note })
      await tx.store.put({
        ...project, stitchNotes,
        stitches: note === null ? project.stitches.filter(id => id !== stitchId) : project.stitches,
      })
      await tx.done
    },
    async setCurrentMaterials(projectId, componentId, materials) {
      const tx = (await database).transaction('projects', 'readwrite')
      const project = await tx.store.get(projectId)
      const workspace = componentId ? project?.components.find(item => item.id === componentId) : project
      if (project && workspace) {
        workspace.checkpoint = withCurrentMaterials(workspace.checkpoint, materials)
        await tx.store.put(recordSchemas.projects.parse(project))
      }
      await tx.done
      if (!workspace) throw new Error('This project or component no longer exists.')
    },
    async remove(collection, id) {
      if (collection === 'stitches') throw new Error('Use deleteCustomStitch for stitch records.')
      const tx = (await database).transaction(stores, 'readwrite')
      await tx.objectStore(collection).delete(id)
      const [projects, patterns, stitches, materials, keys] = await Promise.all([
        tx.objectStore('projects').getAll(), tx.objectStore('patterns').getAll(),
        tx.objectStore('stitches').getAll(), tx.objectStore('materials').getAll(), tx.objectStore('assets').getAllKeys(),
      ])
      const used = assetIds({ projects, patterns, stitches, materials })
      await Promise.all([...keys.filter(key => !used.has(key)).map(key => tx.objectStore('assets').delete(key)), tx.done])
    },
    async count(projectId, componentId, counterId, action) {
      const tx = (await database).transaction('projects', 'readwrite')
      const project = await tx.store.get(projectId)
      const workspace = componentId ? project?.components.find(component => component.id === componentId) : project
      if (project && workspace) {
        workspace.counters = workspace.counters.map(counter => counter.id === counterId ? updateCounter(counter, action) : counter)
        await tx.store.put(project)
      }
      await tx.done
    },
    exportData,
    async restore(snapshot, assets) {
      const tx = (await database).transaction(stores, 'readwrite')
      const result = { added: 0, duplicates: 0, conflicts: 0 }
      try {
        for (const asset of assets) {
          if (!await tx.objectStore('assets').getKey(asset.id)) await tx.objectStore('assets').add(asset)
        }
        for (const collection of collections) {
          const store = tx.objectStore(collection)
          for (const incoming of snapshot[collection]) {
            const record = collection === 'stitches' ? reviseReferenceStitch(enrichLegacyStitch(recordSchemas.stitches.parse(incoming))) : incoming
            const existing = await store.get(record.id)
            if (!existing) { await store.add(record); result.added++ }
            else if (JSON.stringify(recordSchemas[collection].parse(record)) === JSON.stringify(recordSchemas[collection].parse(existing))) result.duplicates++
            else if (collection === 'stitches' && pristineReference(recordSchemas.stitches.parse(existing))) {
              const local = recordSchemas.stitches.parse(existing)
              const imported = recordSchemas.stitches.parse(record)
              await store.put({ ...imported, viewedAt: imported.viewedAt ?? local.viewedAt })
              result.added++
            } else result.conflicts++
          }
        }
        await tx.done
        return result
      } catch (error) { try { tx.abort() } catch { /* transaction already closed */ } await tx.done.catch(() => {}); throw error }
    },
    async storageBytes() {
      const assets = await (await database).getAll('assets')
      return assets.reduce((total, asset) => total + asset.data.size, 0)
    },
  }
}
