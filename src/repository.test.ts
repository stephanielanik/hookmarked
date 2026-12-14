import 'fake-indexeddb/auto'
import { openDB } from 'idb'
import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { makeBackup, readBackup, restoreBackup } from './backup'
import { newPattern, newProject, newWorkspace, uid, updateCounter, type Asset, type Counter } from './model'
import { createRepository, openRepository } from './repository'

function database() {
  const name = uid()
  return { name, repository: createRepository(openRepository(name, false)) }
}
const counter: Counter = { id: 'rows', name: 'Rows', type: 'Row', value: 0, previous: null, target: 10, notes: '' }
const asset = (id: string, name: string, type: string, content: string): Asset =>
  ({ id, name, type, data: new Blob([content], { type }) })

describe('IndexedDB', () => {
  it('persists a checkpoint, media, and independent counters across repository instances', async () => {
    const { name, repository } = database()
    const photo = asset('photo', 'cover.png', 'image/png', 'image bytes')
    const project = { ...newProject(), name: 'Cardigan', photos: [photo.id], counters: [{ ...counter }],
      components: [{ ...newWorkspace(), id: 'sleeve', name: 'Sleeve', counters: [{ ...counter }] }] }
    project.checkpoint.next = 'Start with row 38'
    project.checkpoint.rowKind = 'Last completed'
    await repository.save('projects', project, [photo])
    await Promise.all(Array.from({ length: 10 }, () => repository.count(project.id, 'sleeve', 'rows', '+')))
    const reopened = createRepository(openRepository(name, false))
    const [stored] = (await reopened.read()).projects
    expect(stored.checkpoint).toEqual(project.checkpoint)
    expect(stored.counters[0].value).toBe(0)
    expect(stored.components[0].counters[0].value).toBe(10)
    expect(await (await reopened.asset(photo.id))?.data.text()).toBe('image bytes')
    await reopened.count(project.id, 'sleeve', 'rows', 'undo')
    expect((await reopened.read()).projects[0].components[0].counters[0]).toMatchObject({ value: 9, previous: null })
  })

  it('migrates v1 project flags without changing saved progress or media', async () => {
    const name = uid()
    const legacy = await openDB(name, 1, { upgrade(db) {
      for (const store of ['projects', 'patterns', 'stitches', 'materials', 'assets']) db.createObjectStore(store, { keyPath: 'id' })
    } })
    const { quick, easy, nearly, ...project } = newProject()
    project.checkpoint.row = '38'
    const photo = asset('legacy-photo', 'cover.jpg', 'image/jpeg', 'legacy bytes')
    project.photos = [photo.id]
    await legacy.add('projects', project)
    await legacy.add('assets', photo)
    legacy.close()
    const migrated = createRepository(openRepository(name, false))
    expect((await migrated.read()).projects[0]).toEqual({ ...project, quick, easy, nearly })
    expect(await (await migrated.asset(photo.id))?.data.text()).toBe('legacy bytes')
  })

  it('rolls back a record and all attachments when an asset ID already exists', async () => {
    const { repository } = database()
    const photo = asset('shared', 'cover.png', 'image/png', 'original')
    const extra = asset('extra', 'extra.png', 'image/png', 'extra')
    await repository.save('projects', { ...newProject(), photos: [photo.id] }, [photo])
    await expect(repository.save('projects', { ...newProject(), photos: [extra.id, photo.id] }, [extra, photo])).rejects.toThrow()
    expect((await repository.read()).projects).toHaveLength(1)
    expect(await repository.asset(extra.id)).toBeUndefined()
  })
})

describe('counter actions', () => {
  it('keeps undo after an ineffective decrement and never allows negative values', () => {
    expect(updateCounter(counter, '-')).toEqual(counter)
    const decremented = updateCounter(updateCounter(counter, '+'), '-')
    expect(updateCounter(updateCounter(decremented, '-'), 'undo')).toMatchObject({ value: 1, previous: null })
  })
})

describe('ZIP backups', () => {
  async function fixture() {
    const { repository } = database()
    const pdf = asset('pdf', 'pattern.pdf', 'application/pdf', '%PDF-1.7 test')
    const picture = asset('picture', 'finished.webp', 'image/webp', 'photo bytes')
    const pattern = { ...newPattern(), name: 'Blanket pattern', fileId: pdf.id, page: 5 }
    const project = { ...newProject(), name: 'Blanket', patternId: pattern.id, photos: [picture.id], counters: [counter] }
    await repository.save('patterns', pattern, [pdf])
    await repository.save('projects', project, [picture])
    return { zip: await makeBackup(repository), project, pattern, repository }
  }

  it('restores original PDFs and photos, detects duplicates, and keeps conflicting local records', async () => {
    const { zip, project, pattern } = await fixture()
    const { repository } = database()
    const backup = await readBackup(zip)
    expect(await restoreBackup(repository, backup)).toEqual({ added: 2, duplicates: 0, conflicts: 0 })
    expect((await repository.read()).patterns).toEqual([pattern])
    expect(await (await repository.asset('pdf'))?.data.text()).toBe('%PDF-1.7 test')
    expect(await (await repository.asset('picture'))?.data.text()).toBe('photo bytes')
    expect(await restoreBackup(repository, backup)).toEqual({ added: 0, duplicates: 2, conflicts: 0 })
    await repository.save('projects', { ...project, name: 'My renamed blanket' })
    expect(await restoreBackup(repository, backup)).toEqual({ added: 0, duplicates: 1, conflicts: 1 })
    expect((await repository.read()).projects[0].name).toBe('My renamed blanket')
  })

  it('rejects missing files and tampered file bytes before restore', async () => {
    const { zip } = await fixture()
    const archive = await JSZip.loadAsync(await zip.arrayBuffer())
    archive.file('files/pdf', '%PDF-1.7 evil')
    await expect(readBackup(await archive.generateAsync({ type: 'blob' }))).rejects.toThrow('Corrupt backup file')
    archive.remove('files/pdf')
    await expect(readBackup(await archive.generateAsync({ type: 'blob' }))).rejects.toThrow('Missing backup file')
  })

  it('rejects a conflicting binary ID and leaves the receiving database unchanged', async () => {
    const { zip } = await fixture()
    const { repository } = database()
    const photo = asset('picture', 'other.png', 'image/png', 'other bytes')
    await repository.save('projects', { ...newProject(), photos: [photo.id] }, [photo])
    await expect(restoreBackup(repository, await readBackup(zip))).rejects.toThrow('conflicts')
    expect((await repository.read()).patterns).toHaveLength(0)
    expect(await repository.asset('pdf')).toBeUndefined()
  })
})
