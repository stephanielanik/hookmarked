import { z } from 'zod'

export const statuses = ['Planned', 'In Progress', 'Hibernating', 'Finished', 'Frogged / Abandoned'] as const
export const counterTypes = ['Row', 'Round', 'Stitch', 'Repeat', 'Custom'] as const
const id = z.string().min(1)
const words = z.string()
const ids = z.array(id)
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)
const currentMaterialsSchema = z.object({
  hookSize: words, hookBrand: words, yarnBrand: words, yarnProduct: words,
  yarnColor: words, yarnDyeLot: words, hookId: words, yarnId: words,
})
export type CurrentMaterials = z.infer<typeof currentMaterialsSchema>
export const checkpointSchema = z.object({
  section: words, page: words, row: words, repeat: words, position: words,
  rowUnit: z.enum(['Row', 'Round']).optional(), rowKind: z.enum(['Next to complete', 'Last completed']), hook: words, yarn: words,
  currentMaterials: currentMaterialsSchema.optional(), finished: words, instructions: words, next: words, worked: words,
})
export function withCurrentMaterials(checkpoint: Checkpoint, materials: CurrentMaterials): Checkpoint {
  return {
    ...checkpoint, currentMaterials: materials,
    hook: [materials.hookSize, materials.hookBrand].filter(Boolean).join(' · '),
    yarn: [materials.yarnBrand, materials.yarnProduct, materials.yarnColor,
      materials.yarnDyeLot && 'Lot ' + materials.yarnDyeLot].filter(Boolean).join(' · '),
  }
}
export const counterSchema = z.object({
  id, name: words, type: z.enum(counterTypes), value: count, previous: count.nullable(),
  target: count.nullable(), notes: words,
})
const workspace = z.object({ checkpoint: checkpointSchema, counters: z.array(counterSchema), materials: ids })
export const componentSchema = workspace.extend({ id, name: words })
export const projectSchema = workspace.extend({
  id, name: words, description: words, status: z.enum(statuses), type: words,
  start: words, completed: words, patternSize: words.optional(), measurements: words, notes: words, modifications: words,
  patternId: words, photos: ids, stitches: ids, stitchNotes: z.array(z.object({ stitchId: id, note: words })).optional(), components: z.array(componentSchema),
  activeComponentId: id.optional(), effort: words, time: words, quick: z.boolean(), easy: z.boolean(), nearly: z.boolean(),
  illustration: z.enum(['blanket', 'cardigan', 'cushion', 'tote']).optional(),
})
export const patternSchema = z.object({
  id, name: words, designer: words, type: z.enum(['PDF', 'Website', 'Printed']),
  url: words, publication: words, notes: words, fileId: words, photos: ids,
  fingerprint: words.optional(), page: count, markers: z.array(z.object({ id, page: words, section: words, note: words })),
})
export const stitchCategories = [
  'Basic Stitch Patterns', 'Shell and Fan Patterns', 'Clusters, Popcorns, Bobbles, Puffs, and Nupps',
  'Spike Stitch Patterns', 'Raised Stitch Patterns', 'Mesh and Trellis Patterns',
  'Crossed and Interlocking Stitches, Cables', 'Ripple and Chevron Patterns', 'Edgings and Borders', 'Granny Squares',
] as const
export const stitchTypes = ['Individual Stitch', 'Stitch Pattern'] as const
export const stitchDifficulties = ['Beginner', 'Easy', 'Intermediate', 'Advanced'] as const
export const stitchSchema = z.object({
  id, name: words, abbreviation: words, terminology: z.enum(['US', 'UK']),
  instructions: words, tutorial: words, notes: words, photos: ids,
  aliases: z.array(words).optional(), category: z.enum(stitchCategories).optional(),
  additionalCategories: z.array(z.enum(stitchCategories)).optional(), entryType: z.enum(stitchTypes).optional(),
  difficulty: z.enum(stitchDifficulties).optional(), steps: z.array(words).optional(), relatedStitchIds: ids.optional(), patternReference: z.object({ patternId: id, name: words, page: count }).optional(), needsResearch: z.boolean().optional(),
  multiple: words.optional(), repeat: words.optional(), turningChain: words.optional(),
  tips: words.optional(), source: words.optional(), favorite: z.boolean().optional(), viewedAt: words.optional(),
})
export const materialSchema = z.object({
  id, kind: z.enum(['Yarn', 'Hook']), brand: words, name: words, fiber: words, weight: words,
  color: words, colorNumber: words, dyeLot: words, quantity: words, remainingSkeins: z.number().finite().nonnegative().optional(), purchasedSkeins: z.number().finite().nonnegative().optional(), previousSkeins: z.number().finite().nonnegative().optional(), length: words,
  size: words, letter: words, material: words, notes: words, photos: ids,
})
export const recordSchemas = { projects: projectSchema, patterns: patternSchema, stitches: stitchSchema, materials: materialSchema }
export const snapshotSchema = z.object({
  projects: z.array(projectSchema), patterns: z.array(patternSchema),
  stitches: z.array(stitchSchema), materials: z.array(materialSchema),
})
export type Checkpoint = z.infer<typeof checkpointSchema>
export type Counter = z.infer<typeof counterSchema>
export type Component = z.infer<typeof componentSchema>
export type Project = z.infer<typeof projectSchema>
export type Pattern = z.infer<typeof patternSchema>
export type Stitch = z.infer<typeof stitchSchema>
export type Material = z.infer<typeof materialSchema>
export type Snapshot = z.infer<typeof snapshotSchema>
export type Collection = keyof Snapshot
export type Asset = { id: string; name: string; type: string; data: Blob }
export const uid = () => crypto.randomUUID()
export function today() {
  const date = new Date()
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(value => String(value).padStart(2, '0')).join('-')
}
export function resumeCheckpoint(project: Project) {
  return project.components.find(item => item.id === project.activeComponentId)?.checkpoint ?? project.checkpoint
}
export const emptyCheckpoint = (): Checkpoint => ({
  section: '', page: '', row: '', repeat: '', position: '', rowKind: 'Next to complete',
  hook: '', yarn: '', finished: '', instructions: '', next: '', worked: '',
})
export const newWorkspace = () => ({ checkpoint: emptyCheckpoint(), counters: [], materials: [] })
export const newProject = (): Project => ({
  ...newWorkspace(), id: uid(), name: '', description: '', status: 'Planned', type: '', start: '',
  completed: '', measurements: '', notes: '', modifications: '', patternId: '', photos: [],
  stitches: [], components: [], effort: '', time: '', quick: false, easy: false, nearly: false,
})
export const newPattern = (): Pattern => ({
  id: uid(), name: '', designer: '', type: 'PDF', url: '', publication: '', notes: '',
  fileId: '', photos: [], page: 1, markers: [],
})
export const newStitch = (): Stitch => ({
  id: uid(), name: '', abbreviation: '', terminology: 'US', instructions: '', tutorial: '', notes: '', photos: [],
})
export const newMaterial = (kind: Material['kind']): Material => ({
  id: uid(), kind, name: '', brand: '', fiber: '', weight: '', color: '', colorNumber: '', dyeLot: '',
  quantity: '', length: '', size: '', letter: '', material: '', notes: '', photos: [],
})
export function updateCounter(counter: Counter, action: '+' | '-' | 'undo'): Counter {
  if (action === 'undo') return counter.previous === null ? counter : { ...counter, value: counter.previous, previous: null }
  const value = Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, counter.value + (action === '+' ? 1 : -1)))
  return value === counter.value ? counter : { ...counter, value, previous: counter.value }
}
export function safeUrl(value: string) {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined
  } catch { return undefined }
}
export function assetIds(snapshot: Snapshot) {
  return new Set([
    ...snapshot.projects.flatMap(project => project.photos),
    ...snapshot.patterns.flatMap(pattern => [...pattern.photos, pattern.fileId].filter(Boolean)),
    ...snapshot.stitches.flatMap(stitch => stitch.photos),
    ...snapshot.materials.flatMap(material => material.photos),
  ])
}
