type StitchDestination = { id: string; name: string }
export type StitchHistory = { id: string; parent?: StitchDestination; scrollY: number }

export function readStitchHistory(state: { hookmarkedStitch?: StitchHistory } | null, id?: string) {
  return state?.hookmarkedStitch?.id === id ? state?.hookmarkedStitch : undefined
}

export function followRelatedStitch(history: History, origin: StitchDestination, target: StitchDestination, scrollY: number) {
  const current = readStitchHistory(history.state, origin.id)
  history.replaceState({
    ...history.state, hookmarkedStitch: { id: origin.id, parent: current?.parent, scrollY },
  }, '')
  history.pushState({
    hookmarkedStitch: { id: target.id, parent: { id: origin.id, name: origin.name }, scrollY: 0 },
  }, '', '#stitches/' + target.id)
}
