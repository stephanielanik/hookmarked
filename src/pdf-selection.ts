export type PdfSelection = { text: string; page: number; start: number; end: number }

export function capturePdfSelection(layer: HTMLElement, selection: Selection | null, page: number): PdfSelection | undefined {
  if (!selection || selection.isCollapsed || !selection.rangeCount) return
  const range = selection.getRangeAt(0)
  if (!layer.contains(range.startContainer) || !layer.contains(range.endContainer)) return
  const text = selection.toString().trim()
  if (!text) return
  const prefix = range.cloneRange()
  prefix.selectNodeContents(layer)
  prefix.setEnd(range.startContainer, range.startOffset)
  const start = prefix.toString().length
  prefix.setEnd(range.endContainer, range.endOffset)
  return { text, page, start, end: prefix.toString().length }
}

export function restorePdfSelection(layer: HTMLElement, saved: PdfSelection) {
  const document = layer.ownerDocument
  const walker = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  let offset = 0
  let foundStart = false
  while (walker.nextNode()) {
    const node = walker.currentNode
    const end = offset + (node.textContent?.length ?? 0)
    if (!foundStart && saved.start <= end) {
      range.setStart(node, saved.start - offset)
      foundStart = true
    }
    if (foundStart && saved.end <= end) {
      range.setEnd(node, saved.end - offset)
      const selection = document.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
      return
    }
    offset = end
  }
}
