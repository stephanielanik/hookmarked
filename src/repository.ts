import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { assetIds, recordSchemas, updateCounter, type Asset, type Collection, type Snapshot } from './model'
import { exampleProjects, referenceStitches } from './seed'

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
  remove(collection: Collection, id: string): Promise<void>
  count(project: string, component: string, counter: string, action: '+' | '-' | 'undo'): Promise<void>
  exportData(): Promise<{ snapshot: Snapshot; assets: Asset[] }>
  restore(snapshot: Snapshot, assets: Asset[]): Promise<{ added: number; duplicates: number; conflicts: number }>
  storageBytes(): Promise<number>
}

export function openRepository(name = 'hookmarked', seed = true) {
  return openDB<HookmarkedDB>(name, 2, {
    upgrade(db, oldVersion, _newVersion, tx) {
      if (oldVersion < 1) {
        for (const store of stores) db.createObjectStore(store, { keyPath: 'id' })
        if (seed) {
          for (const project of exampleProjects()) void tx.objectStore('projects').add(project)
          for (const stitch of referenceStitches) void tx.objectStore('stitches').add(stitch)
        }
      }
      if (oldVersion === 1) {
        void (async () => {
          try {
            const store = tx.objectStore('projects')
            for await (const cursor of store) {
              const project = cursor.value
              await cursor.update({ ...project, quick: project.quick ?? false, easy: project.easy ?? false, nearly: project.nearly ?? false })
            }
          } catch { tx.abort() }
        })()
      }
    },
    blocking(_current, _blocked, event) { (event.target as IDBDatabase).close() },
  })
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
    async remove(collection, id) {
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
          for (const record of snapshot[collection]) {
            const existing = await store.get(record.id)
            if (!existing) { await store.add(record); result.added++ }
            else if (JSON.stringify(record) === JSON.stringify(existing)) result.duplicates++
            else result.conflicts++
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
