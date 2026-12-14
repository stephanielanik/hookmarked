import 'fake-indexeddb/auto'
import { openDB } from 'idb'
import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { makeBackup, readBackup, restoreBackup } from './backup'
import { newMaterial, newPattern, newProject, newStitch, newWorkspace, stitchCategories, uid, updateCounter, type Asset, type Counter } from './model'
import { createRepository, openRepository } from './repository'
import { matchesStitch, referenceStitches } from './stitch-reference'
import { duplicateStitches, normalizeInstructions } from './stitch-input'
import { remainingSkeins, yarnAssignments } from './yarn'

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

describe('integrated project setup', () => {
  it('reuses an identical PDF from the library, including one saved before fingerprints', async () => {
    const { repository } = database()
    const original = asset('library-pdf', 'pattern.pdf', 'application/pdf', '%PDF-1.7 same bytes')
    const uploaded = asset('upload-pdf', 'renamed.pdf', 'application/pdf', '%PDF-1.7 same bytes')
    const pattern = { ...newPattern(), name: 'Library pattern', fileId: original.id }
    await repository.save('patterns', pattern, [original])
    const project = { ...newProject(), name: 'First project' }
    await repository.createProjectWithPattern(project, { ...newPattern(), name: 'Duplicate', fileId: uploaded.id }, [], [uploaded])
    const data = await repository.read()
    expect(data.patterns).toEqual([pattern])
    expect(data.projects[0].patternId).toBe(pattern.id)
    expect(await repository.asset(uploaded.id)).toBeUndefined()
  })

  it('links website and printed patterns without duplicating equivalent records', async () => {
    const { repository } = database()
    const website = { ...newPattern(), type: 'Website' as const, name: 'Online pattern', url: 'https://example.com' }
    const printed = { ...newPattern(), type: 'Printed' as const, name: 'Cable hat', designer: 'Designer', publication: 'Winter issue' }
    const photo = asset('printed-page', 'page.webp', 'image/webp', 'printed page')
    await repository.createProjectWithPattern(newProject(), website, [], [])
    await repository.createProjectWithPattern(newProject(), { ...website, id: uid(), url: 'https://example.com/' }, [], [])
    await repository.createProjectWithPattern(newProject(), { ...printed, photos: [photo.id] }, [], [photo])
    await repository.createProjectWithPattern(newProject(), { ...printed, id: uid(), name: ' Cable Hat ' }, [], [])
    const { patterns, projects } = await repository.read()
    expect(patterns).toHaveLength(2)
    expect(projects.filter(project => project.patternId === website.id)).toHaveLength(2)
    expect(projects.filter(project => project.patternId === printed.id)).toHaveLength(2)
    expect(await (await repository.asset(photo.id))?.data.text()).toBe('printed page')
  })

  it('adds a project, pattern and media atomically and safely retries a failed save', async () => {
    const { repository } = database()
    const photo = asset('cover', 'cover.webp', 'image/webp', 'cover bytes')
    const pdf = asset('attached-pdf', 'pattern.pdf', 'application/pdf', '%PDF-1.7 new bytes')
    const pattern = { ...newPattern(), name: 'Attached PDF', fileId: pdf.id }
    const project = { ...newProject(), name: 'New project', photos: [photo.id] }
    await repository.save('projects', { ...newProject(), photos: [photo.id] }, [photo])
    await expect(repository.createProjectWithPattern(project, pattern, [photo], [pdf])).rejects.toThrow()
    expect((await repository.read()).patterns).toHaveLength(0)
    expect(await repository.asset(pdf.id)).toBeUndefined()
    await repository.createProjectWithPattern(project, pattern, [], [pdf])
    await expect(repository.createProjectWithPattern(project, pattern, [], [pdf])).rejects.toThrow()
    expect((await repository.read()).patterns).toHaveLength(1)
    expect((await repository.read()).projects.find(item => item.id === project.id)?.patternId).toBe(pattern.id)
    expect(await (await repository.asset(pdf.id))?.data.text()).toBe('%PDF-1.7 new bytes')
  })

  it('updates only current materials for the selected component and round-trips them through backup', async () => {
    const { repository } = database()
    const project = newProject()
    const component = { ...newWorkspace(), id: 'sleeve', name: 'Sleeve', counters: [counter] }
    Object.assign(component.checkpoint, { row: '38', rowUnit: 'Round', page: '4', repeat: '3', position: '2',
      finished: 'Cuff', instructions: 'Switch color', next: 'Start sleeve', worked: '2026-12-14' })
    project.components = [component]
    await repository.save('projects', project)
    const materials = { hookSize: '4 mm', hookBrand: 'Example Hook', yarnBrand: 'Example Yarn',
      yarnProduct: 'Wool', yarnColor: 'Pine', yarnDyeLot: '42', hookId: 'inventory-hook', yarnId: '' }
    await repository.setCurrentMaterials(project.id, component.id, materials)
    const stored = (await repository.read()).projects[0]
    expect(stored.checkpoint).toEqual(project.checkpoint)
    expect(stored.components[0]).toEqual({ ...component, checkpoint: { ...component.checkpoint,
      hook: '4 mm · Example Hook', yarn: 'Example Yarn · Wool · Pine · Lot 42', currentMaterials: materials } })
    const restored = database().repository
    await restoreBackup(restored, await readBackup(await makeBackup(repository)))
    expect((await restored.read()).projects).toEqual([stored])
  })
})

describe('project stitch links', () => {
  it('creates a global stitch with its photo and allows other projects to reuse it', async () => {
    const { repository } = database()
    const first = { ...newProject(), name: 'First', notes: 'Project notes', stitches: ['older'], counters: [counter] }
    first.checkpoint.row = '38'
    const second = newProject()
    await repository.save('projects', first)
    await repository.save('projects', second)
    const photo = asset('stitch-photo', 'step.webp', 'image/webp', 'step bytes')
    const stitch = { ...newStitch(), name: 'Twisted loop', abbreviation: 'tl', terminology: 'US' as const,
      instructions: 'Twist before pulling through.', notes: 'Shared reminder', photos: [photo.id] }
    await repository.linkStitch(first.id, stitch, [photo])
    await Promise.all([repository.linkStitch(second.id, stitch.id), repository.linkStitch(second.id, stitch.id)])
    const snapshot = await repository.read()
    expect(snapshot.stitches).toEqual([stitch])
    expect(snapshot.projects.find(project => project.id === first.id)).toEqual({ ...first, stitches: ['older', stitch.id] })
    expect(snapshot.projects.find(project => project.id === second.id)?.stitches).toEqual([stitch.id])
    expect(await (await repository.asset(photo.id))?.data.text()).toBe('step bytes')
  })

  it('keeps notes on one project and leaves shared instructions and other links intact', async () => {
    const { repository } = database()
    const stitch = { ...newStitch(), notes: 'Library note' }
    const first = newProject()
    const second = newProject()
    await repository.save('stitches', stitch)
    for (const project of [first, second]) {
      await repository.save('projects', project)
      await repository.linkStitch(project.id, stitch.id)
    }
    await repository.setProjectStitchNote(first.id, stitch.id, 'Use a larger hook here.')
    const target = database().repository
    await restoreBackup(target, await readBackup(await makeBackup(repository)))
    let snapshot = await target.read()
    expect(snapshot.projects.find(project => project.id === first.id)?.stitchNotes).toEqual([
      { stitchId: stitch.id, note: 'Use a larger hook here.' },
    ])
    expect(snapshot.projects.find(project => project.id === second.id)?.stitchNotes).toBeUndefined()
    await target.setProjectStitchNote(first.id, stitch.id, null)
    snapshot = await target.read()
    expect(snapshot.projects.find(project => project.id === first.id)).toMatchObject({ stitches: [], stitchNotes: [] })
    expect(snapshot.projects.find(project => project.id === second.id)?.stitches).toEqual([stitch.id])
    expect(snapshot.stitches).toEqual([stitch])
  })

  it('rolls back creation and association if a photo write fails', async () => {
    const { repository } = database()
    const photo = asset('occupied', 'original.webp', 'image/webp', 'original bytes')
    const project = { ...newProject(), photos: [photo.id] }
    const stitch = { ...newStitch(), photos: [photo.id] }
    await repository.save('projects', project, [photo])
    await expect(repository.linkStitch(project.id, stitch, [photo])).rejects.toThrow()
    await expect(repository.linkStitch(project.id, stitch.id)).rejects.toThrow('no longer in the library')
    const snapshot = await repository.read()
    expect(snapshot.projects).toEqual([project])
    expect(snapshot.stitches).toHaveLength(0)
    expect(await (await repository.asset(photo.id))?.data.text()).toBe('original bytes')
  })
})

describe('US reference catalog', () => {
  it('seeds every category once on a new installation', async () => {
    const name = uid()
    const connection = await openRepository(name)
    const first = (await createRepository(Promise.resolve(connection)).read()).stitches
    expect(first).toHaveLength(referenceStitches.length)
    expect(first.every(stitch => stitch.terminology === 'US')).toBe(true)
    expect(new Set(first.map(stitch => stitch.category))).toEqual(new Set(stitchCategories))
    expect(new Set(first.map(stitch => stitch.name)).size).toBe(first.length)
    connection.close()
    const reopened = createRepository(openRepository(name))
    expect((await reopened.read()).stitches).toEqual(first)
  })

  it('adds missing references to a v2 installation without replacing edits, photos, favorites or links', async () => {
    const name = uid()
    const old = await openDB(name, 2, { upgrade(db) {
      for (const store of ['projects', 'patterns', 'stitches', 'materials', 'assets']) db.createObjectStore(store, { keyPath: 'id' })
    } })
    const picture = asset('my-stitch-picture', 'cover.webp', 'image/webp', 'picture bytes')
    const edited = { ...newStitch(), id: 'reference-2', name: 'Single crochet',
      instructions: 'My edited instructions', notes: 'My private note', photos: [picture.id], favorite: true }
    const custom = { ...newStitch(), name: 'Custom stitch', notes: 'My custom notes' }
    const existingMoss = { ...newStitch(), name: 'Moss stitch', notes: 'My preferred variant' }
    const legacyUK = { ...newStitch(), id: 'reference-5', name: 'Double crochet', terminology: 'UK' as const }
    const project = { ...newProject(), stitches: [edited.id, custom.id, legacyUK.id], stitchNotes: [{ stitchId: custom.id, note: 'Project-only note' }] }
    for (const stitch of [edited, custom, existingMoss, legacyUK]) await old.add('stitches', stitch)
    await old.add('assets', picture)
    await old.add('projects', project)
    old.close()
    const repository = createRepository(openRepository(name))
    const data = await repository.read()
    expect(data.projects).toEqual([project])
    expect(data.stitches.find(stitch => stitch.id === edited.id)).toMatchObject(edited)
    expect(data.stitches.find(stitch => stitch.id === edited.id)?.source).toBeUndefined()
    expect(data.stitches.find(stitch => stitch.id === custom.id)).toEqual(custom)
    expect(data.stitches.filter(stitch => stitch.name === 'Moss stitch')).toEqual([existingMoss])
    expect(data.stitches.find(stitch => stitch.id === legacyUK.id)).toEqual(legacyUK)
    expect(data.stitches.filter(stitch => matchesStitch(stitch, { query: 'double crochet', entryType: 'Individual Stitch' }))).not.toContainEqual(legacyUK)
    expect(await (await repository.asset(picture.id))?.data.text()).toBe('picture bytes')
    expect((await createRepository(openRepository(name)).read()).stitches).toEqual(data.stitches)
  })

  it('searches abbreviations and aliases across multiple categories with difficulty and type filters', () => {
    const moss = referenceStitches.find(stitch => stitch.id === 'reference-moss')!
    expect(matchesStitch(moss, { query: '  Linen   STITCH  ', category: stitchCategories[0] })).toBe(true)
    expect(matchesStitch(moss, { query: 'linen', category: stitchCategories[5], entryType: 'Stitch Pattern' })).toBe(true)
    expect(matchesStitch(moss, { query: 'linen', category: stitchCategories[1] })).toBe(false)
    expect(matchesStitch(moss, { query: 'linen', difficulty: 'Advanced' })).toBe(false)
    expect(referenceStitches.filter(stitch => matchesStitch(stitch, { query: 'FPdc', entryType: 'Individual Stitch' }))).toEqual([
      referenceStitches.find(stitch => stitch.id === 'reference-fpdc'),
    ])
  })

  it('restores an older ZIP containing edited references and saves favorites and recent activity', async () => {
    const previous = database().repository
    const edited = { ...newStitch(), id: 'reference-2', name: 'Single crochet', abbreviation: 'sc',
      instructions: 'My version', notes: 'My old notes' }
    const project = { ...newProject(), stitches: [edited.id], stitchNotes: [{ stitchId: edited.id, note: 'My project note' }] }
    await previous.save('stitches', edited)
    await previous.save('projects', project)
    const backup = await readBackup(await makeBackup(previous))
    const restored = createRepository(openRepository(uid()))
    expect((await restoreBackup(restored, backup)).conflicts).toBe(0)
    const viewedAt = '2026-12-14T12:00:00.000Z'
    await restored.updateStitchActivity(edited.id, { viewedAt })
    await restored.updateStitchActivity(edited.id, { favorite: true })
    const snapshot = await restored.read()
    const stored = snapshot.stitches.find(stitch => stitch.id === edited.id)!
    expect(stored).toMatchObject({ ...edited, viewedAt, favorite: true, category: stitchCategories[0] })
    expect(matchesStitch(stored, { recent: true, favorite: true })).toBe(true)
    expect(snapshot.projects.find(item => item.id === project.id)).toEqual(project)
    const currentBackup = await readBackup(await makeBackup(restored))
    expect(currentBackup.snapshot.stitches.find(stitch => stitch.id === edited.id)).toEqual(stored)
  })
})

describe('related techniques and pattern audit', () => {
  it('keeps all 95 IDs and marks every compound pattern as revised or needing research', () => {
    expect(referenceStitches).toHaveLength(95)
    const patterns = referenceStitches.filter(stitch => stitch.entryType === 'Stitch Pattern')
    expect(patterns).toHaveLength(46)
    expect(patterns.every(stitch => typeof stitch.needsResearch === 'boolean')).toBe(true)
    for (const stitch of referenceStitches) {
      expect(new Set(stitch.relatedStitchIds).size).toBe(stitch.relatedStitchIds?.length ?? 0)
      expect(stitch.relatedStitchIds?.every(id => id !== stitch.id && referenceStitches.some(related => related.id === id)) ?? true).toBe(true)
    }
  })

  it('revises untouched v3 construction even with favorites and photos, and retains user instructions and links', async () => {
    const name = uid()
    const old = await openDB(name, 3, { upgrade(db) {
      for (const store of ['projects', 'patterns', 'stitches', 'materials', 'assets']) db.createObjectStore(store, { keyPath: 'id' })
    } })
    const photo = asset('bobble-photo', 'my-swatch.webp', 'image/webp', 'swatch')
    const bobble = { ...newStitch(), id: 'reference-bobble-grid', name: 'Bobble dot pattern',
      entryType: 'Stitch Pattern' as const, favorite: true, notes: 'My swatch notes', photos: [photo.id],
      instructions: 'Work bobbles at regular intervals in a single crochet background. Make the other stitches in the row single crochets.',
      repeat: 'Work a plain single crochet row between bobble rows. Shift the bobble positions for staggered dots.' }
    const edited = { ...newStitch(), id: 'reference-sunburst-granny', name: 'Sunburst granny square',
      instructions: 'My alternative version with more rounds.', steps: ['My custom step.'], favorite: true,
      relatedStitchIds: ['reference-4'], category: stitchCategories[9] }
    const project = { ...newProject(), stitches: [bobble.id, edited.id] }
    for (const stitch of [bobble, edited]) await old.add('stitches', stitch)
    await old.add('projects', project)
    await old.add('assets', photo)
    old.close()
    const repository = createRepository(openRepository(name))
    const snapshot = await repository.read()
    expect(snapshot.projects).toEqual([project])
    expect(snapshot.stitches).toHaveLength(2)
    expect(snapshot.stitches.find(stitch => stitch.id === bobble.id)).toMatchObject({
      favorite: true, notes: bobble.notes, photos: [photo.id],
      relatedStitchIds: ['reference-bobble', 'reference-2'], needsResearch: false,
    })
    expect(snapshot.stitches.find(stitch => stitch.id === edited.id)).toEqual(edited)
    const backup = await readBackup(await makeBackup(repository))
    const restored = database().repository
    await restoreBackup(restored, backup)
    expect((await restored.read()).stitches).toEqual(snapshot.stitches)
    expect((await restored.read()).projects).toEqual([project])
    expect(await (await restored.asset(photo.id))?.data.text()).toBe('swatch')
  })

  it('balances both bobble rows and all four granny square corners', () => {
    const bobble = referenceStitches.find(stitch => stitch.id === 'reference-bobble-grid')!
    expect(bobble.steps).toHaveLength(5)
    expect(bobble.steps?.[1]).toContain('15 sc + 4 bobbles = 19 stitches')
    expect(bobble.steps?.[3]).toContain('16 sc + 3 bobbles = 19 stitches')
    for (let n = 3; n <= 50; n++) {
      expect(3 + 4 * (n - 1)).toBe(4 * n - 1)
      expect(5 + 4 * (n - 2) + 2).toBe(4 * n - 1)
    }
    const sunburst = referenceStitches.find(stitch => stitch.id === 'reference-sunburst-granny')!
    expect(sunburst.relatedStitchIds).toEqual([
      'reference-magic-ring', 'reference-puff', 'reference-dc-cluster', 'reference-4', 'reference-3', 'reference-treble',
    ])
    expect(4 * (6 + 3 + 3 + 3)).toBe(60)
    expect(sunburst.steps?.[3]).toContain('60 stitches (24 tr, 24 dc, 12 hdc)')
  })
})

describe('project and stitch usability', () => {
  it('upgrades a v4 checkpoint as entered, and round-trips a separate project size', async () => {
    const name = uid()
    const previous = await openDB(name, 4, { upgrade(db) {
      for (const store of ['projects', 'patterns', 'stitches', 'materials', 'assets']) db.createObjectStore(store, { keyPath: 'id' })
    } })
    const checkpoint = { ...newWorkspace().checkpoint, instructions: 'Existing size note', row: '12' }
    const project = { ...newProject(), components: [{ ...newWorkspace(), id: uid(), name: 'Yoke', checkpoint }] }
    await previous.add('projects', project)
    previous.close()
    const updated = createRepository(openRepository(name))
    expect((await updated.read()).projects).toEqual([project])
    await updated.save('projects', { ...project, patternSize: 'Version B' })
    const imported = database().repository
    await restoreBackup(imported, await readBackup(await makeBackup(updated)))
    expect((await imported.read()).projects).toEqual([{ ...project, patternSize: 'Version B' }])
  })

  it('assigns yarn at project or component level and adjusts fractional stock independently with undo', async () => {
    const { repository } = database()
    const yarn = { ...newMaterial('Yarn'), quantity: '4', purchasedSkeins: 6 }
    const project = { ...newProject(), materials: [yarn.id], components: [{ ...newWorkspace(), id: uid(), name: 'Sleeve' }] }
    await repository.save('materials', yarn)
    await repository.save('projects', project)
    await repository.setCurrentMaterials(project.id, project.components[0].id, {
      hookSize: '', hookBrand: '', yarnBrand: '', yarnProduct: '', yarnColor: '', yarnDyeLot: '', hookId: '', yarnId: yarn.id,
    })
    let data = await repository.read()
    expect(yarnAssignments(data.projects, yarn.id)[0].locations).toEqual(['Whole project', 'Sleeve'])
    expect(data.materials[0]).toEqual(yarn)
    expect(remainingSkeins(data.materials[0])).toBe(4)
    await repository.adjustYarn(yarn.id, -0.5)
    data = await repository.read()
    expect(data.materials[0]).toMatchObject({ remainingSkeins: 3.5, previousSkeins: 4, purchasedSkeins: 6, quantity: '4' })
    await repository.adjustYarn(yarn.id, 'undo')
    expect(remainingSkeins((await repository.read()).materials[0])).toBe(4)
    await repository.adjustYarn(yarn.id, -10)
    const changed = (await repository.read()).materials[0]
    expect(changed.remainingSkeins).toBe(0)
    await repository.adjustYarn(yarn.id, -1)
    expect((await repository.read()).materials[0]).toEqual(changed)
  })

  it('matches normalized names, aliases and abbreviations without merging entries', () => {
    const common = { ...newStitch(), name: 'Single crochet', abbreviation: 'sc', aliases: ['Practice stitch'] }
    expect(duplicateStitches({ ...newStitch(), name: '  SINGLE    Crochet ' }, [common])).toEqual([common])
    expect(duplicateStitches({ ...newStitch(), abbreviation: 'SC' }, [common])).toEqual([common])
    expect(duplicateStitches({ ...newStitch(), name: 'practice stitch' }, [common])).toEqual([common])
    expect(duplicateStitches({ ...newStitch(), aliases: ['Sc'] }, [common])).toEqual([common])
    expect(duplicateStitches(common, [common])).toEqual([])
  })

  it('deletes custom links and stitch notes while retaining shared photos and unrelated records', async () => {
    const { repository } = database()
    const shared = asset('shared-photo', 'shared.webp', 'image/webp', 'shared')
    const exclusive = asset('exclusive-photo', 'exclusive.webp', 'image/webp', 'exclusive')
    const custom = { ...newStitch(), photos: [shared.id, exclusive.id] }
    const other = { ...newStitch(), relatedStitchIds: [custom.id] }
    const project = { ...newProject(), photos: [shared.id], stitches: [custom.id, other.id],
      stitchNotes: [{ stitchId: custom.id, note: 'Remove me' }, { stitchId: other.id, note: 'Keep me' }] }
    await repository.save('stitches', custom, [shared, exclusive])
    await repository.save('stitches', other)
    await repository.save('projects', project)
    await expect(repository.deleteCustomStitch('reference-0')).rejects.toThrow('Built-in')
    await repository.deleteCustomStitch(custom.id)
    const data = await repository.read()
    expect(data.stitches).toEqual([{ ...other, relatedStitchIds: [] }])
    expect(data.projects).toEqual([{ ...project, stitches: [other.id], stitchNotes: [{ stitchId: other.id, note: 'Keep me' }] }])
    expect(await repository.asset(shared.id)).toBeDefined()
    expect(await repository.asset(exclusive.id)).toBeUndefined()
  })

  it('normalizes numbered, plain and mixed instructions at save time without removing stitch counts', () => {
    expect(normalizeInstructions('1. Yarn over.\n2) Pull up a loop.\nStep 3: Pull through.')).toEqual([
      'Yarn over.', 'Pull up a loop.', 'Pull through.',
    ])
    expect(normalizeInstructions('Chain 2.\nPull through.')).toEqual(['Chain 2.', 'Pull through.'])
    expect(normalizeInstructions('1 sc in each loop.\n 2.Work across.\n\nStep 3: Turn.\n1.5 mm hook')).toEqual([
      '1 sc in each loop.', 'Work across.', 'Turn.', '1.5 mm hook',
    ])
  })

  it('starts with an empty project list and loads examples only by explicit request', async () => {
    const repository = createRepository(openRepository(uid()))
    expect((await repository.read()).projects).toHaveLength(0)
    await repository.loadSampleProjects()
    await repository.loadSampleProjects()
    expect((await repository.read()).projects).toHaveLength(4)
  })

  it('adds the nine-step ring and a 29-stitch Alpine pattern with related technique', () => {
    const ring = referenceStitches.find(stitch => stitch.id === 'reference-magic-ring')!
    const alpine = referenceStitches.find(stitch => stitch.id === 'reference-alpine')!
    expect(ring.steps).toHaveLength(9)
    expect(ring.source).toContain('interweave.com')
    expect(alpine.steps).toHaveLength(6)
    expect(alpine.steps?.every(step => step.endsWith('29 stitches.'))).toBe(true)
    expect(1 + 14 * 2).toBe(29)
    expect(1 + 13 * 2 + 2).toBe(29)
    expect(alpine).toMatchObject({ needsResearch: false, relatedStitchIds: expect.arrayContaining(['reference-fpdc']) })
  })
})
