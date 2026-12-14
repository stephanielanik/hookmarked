import { useEffect, useRef, useState } from 'react'
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { ArrowLeft, ArrowRight, Minus, Plus } from 'lucide-react'
import { base } from './ui'
import type { Repository } from './repository'

GlobalWorkerOptions.workerSrc = worker

export default function PdfReader({ id, page, change, repository }: {
  id: string; page: number; change: (page: number) => void; repository: Repository
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const reader = useRef<HTMLDivElement>(null)
  const [document, setDocument] = useState<PDFDocumentProxy>()
  const [error, setError] = useState('')
  const [width, setWidth] = useState(320)
  const [zoom, setZoom] = useState(1)
  useEffect(() => {
    let active = true
    let loading: ReturnType<typeof getDocument> | undefined
    void repository.asset(id).then(async asset => {
      if (!asset) throw new Error('The stored PDF is missing.')
      const data = await asset.data.arrayBuffer()
      if (!active) return
      loading = getDocument({
        data, iccUrl: base + "pdf/iccs/", cMapUrl: base + 'pdf/cmaps/', cMapPacked: true,
        standardFontDataUrl: base + 'pdf/standard_fonts/', wasmUrl: base + 'pdf/wasm/',
      })
      const loaded = await loading.promise
      if (active) setDocument(loaded)
    }).catch(error => { if (active) setError(error instanceof Error ? error.message : 'Could not open the PDF.') })
    return () => { active = false; void loading?.destroy().catch(() => {}) }
  }, [id, repository])
  useEffect(() => {
    if (!reader.current) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(100, entry.contentRect.width)))
    observer.observe(reader.current)
    return () => observer.disconnect()
  }, [])
  const current = Math.min(Math.max(1, page), document?.numPages ?? 1)
  useEffect(() => {
    if (!document) return
    let active = true
    let render: ReturnType<Awaited<ReturnType<PDFDocumentProxy['getPage']>>['render']> | undefined
    void document.getPage(current).then(source => {
      if (!active || !canvas.current) return
      const scale = width / source.getViewport({ scale: 1 }).width * zoom
      const viewport = source.getViewport({ scale })
      const density = Math.min(devicePixelRatio || 1, 2, 4096 / Math.max(viewport.width, viewport.height))
      const element = canvas.current
      element.width = Math.ceil(viewport.width * density)
      element.height = Math.ceil(viewport.height * density)
      element.style.width = viewport.width + 'px'
      element.style.height = viewport.height + 'px'
      render = source.render({ canvas: element, viewport, transform: [density, 0, 0, density, 0, 0] })
      return render.promise
    }).catch(error => { if (active) setError(error instanceof Error ? error.message : 'Could not render the page.') })
    return () => { active = false; render?.cancel() }
  }, [document, current, width, zoom])
  return <div className="pdf-reader" ref={reader}>
    {error ? <p role="alert" className="notice error">{error}</p> : <>
      {!document && <p role="status">Opening PDF…</p>}
      {document && <div className="pdf-toolbar">
        <button className="icon-button" aria-label="Previous page" disabled={current <= 1} onClick={() => change(current - 1)}><ArrowLeft size={18}/></button>
        <form key={current} onSubmit={event => { event.preventDefault(); const value = Number(new FormData(event.currentTarget).get('page')); if (value >= 1 && value <= document.numPages) change(value) }}>
          <input aria-label="PDF page number" name="page" type="number" min="1" max={document.numPages} defaultValue={current}/> / {document.numPages}
        </form>
        <button className="icon-button" aria-label="Next page" disabled={current >= document.numPages} onClick={() => change(current + 1)}><ArrowRight size={18}/></button>
        <button className="icon-button" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => setZoom(zoom - .25)}><Minus size={17}/></button>
        <button className="icon-button" aria-label="Zoom in" disabled={zoom >= 2.5} onClick={() => setZoom(zoom + .25)}><Plus size={17}/></button>
      </div>}
      <div className="pdf-scroll"><canvas ref={canvas} aria-label={'Pattern page ' + current}/></div>
    </>}
  </div>
}
