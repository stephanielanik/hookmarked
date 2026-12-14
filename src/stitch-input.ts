import type { Stitch } from './model'

export function normalizeInstructions(value: string) {
  return value.split(/\r?\n/).map(line => line.trim()
    .replace(/^(?:step\s+\d+\s*[:.)-]\s*|\d+\s*[.)](?:\s+|(?=[A-Za-z])))/i, '').trim()).filter(Boolean)
}

const stitchKey = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ')

export function duplicateStitches(candidate: Stitch, library: Stitch[]) {
  const keys = (stitch: Stitch) => [stitch.name, stitch.abbreviation, ...(stitch.aliases ?? [])].map(stitchKey).filter(Boolean)
  const requested = new Set(keys(candidate))
  return library.filter(stitch => stitch.id !== candidate.id && stitch.terminology === candidate.terminology &&
    keys(stitch).some(key => requested.has(key)))
}

export function instructionSummary(stitch: Stitch) {
  if (!stitch.steps?.length) return stitch.instructions
  return stitch.steps.join('\n') === stitch.instructions ? '' : stitch.instructions
}
