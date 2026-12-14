import { useEffect, useRef, useState } from 'react'
import { getDocument, GlobalWorkerOptions, TextLayer, type PDFDocumentProxy } from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { ArrowLeft, ArrowRight, Minus, Plus } from 'lucide-react'
import { base } from './ui'
import { capturePdfSelection, restorePdfSelection, type PdfSelection } from './pdf-selection'
import type { Repository } from './repository'

GlobalWorkerOptions.workerSrc = worker

export default function PdfReader({ id, page, change, repository, onSelection }: {
  id: string; page: number; change: (page: number) => void; repository: Repository; onSelection: (selection: PdfSelection) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const selections = useRef(new Map<number, PdfSelection>())
  const renderedPage = useRef<number>(0)
  const [selectText, setSelectText] = useState(false)
  const [textStatus, setTextStatus] = useState<'loading' | 'ready' | 'empty'>('loading')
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
    if (!selectText) return
    const onChange = () => {
      const element = layer.current
      if (!element || renderedPage.current !== current) return
      const saved = capturePdfSelection(element, window.getSelection(), current)
      if (saved) {
        selections.current.set(current, saved)
        onSelection(saved)
      }
    }
    window.document.addEventListener('selectionchange', onChange)
    return () => window.document.removeEventListener('selectionchange', onChange)
  }, [current, selectText, onSelection])
  useEffect(() => {
    if (!document) return
    let active = true
    let textLayer: TextLayer | undefined
    let render: ReturnType<Awaited<ReturnType<PDFDocumentProxy['getPage']>>['render']> | undefined
    renderedPage.current = 0
    setTextStatus('loading')
    layer.current?.replaceChildren()
    void document.getPage(current).then(async source => {
      if (!active || !canvas.current || !layer.current) return
      const scale = width / source.getViewport({ scale: 1 }).width * zoom
      const viewport = source.getViewport({ scale })
      const density = Math.min(devicePixelRatio || 1, 2, 4096 / Math.max(viewport.width, viewport.height))
      const element = canvas.current
      const container = layer.current
      element.width = Math.ceil(viewport.width * density)
      element.height = Math.ceil(viewport.height * density)
      element.style.width = viewport.width + 'px'
      element.style.height = viewport.height + 'px'
      render = source.render({ canvas: element, viewport, transform: [density, 0, 0, density, 0, 0] })
      if (!selectText) return render.promise
      container.style.setProperty('--total-scale-factor', String(viewport.scale * viewport.userUnit))
      textLayer = new TextLayer({ container, viewport, textContentSource: source.streamTextContent() })
      const text = textLayer.render().then(() => {
        if (!active) return
        const selectable = textLayer?.textContentItemsStr.some(item => item.trim())
        setTextStatus(selectable ? 'ready' : 'empty')
        renderedPage.current = current
        const saved = selections.current.get(current)
        if (saved && selectable) restorePdfSelection(container, saved)
      }).catch(() => { if (active) setTextStatus('empty') })
      await Promise.all([text, render.promise])
    }).catch(error => { if (active) setError(error instanceof Error ? error.message : 'Could not render the page.') })
    return () => { active = false; renderedPage.current = 0; render?.cancel(); textLayer?.cancel() }
  }, [document, current, width, zoom, selectText])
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
        <button className="secondary" type="button" aria-pressed={selectText} onClick={() => setSelectText(value => !value)}>Select Text</button>
      </div>}
      {selectText && textStatus === 'empty' && <p className="muted" role="status">No selectable text is available on this page.</p>}
      <div className="pdf-scroll">
        <div className="pdf-page"><canvas ref={canvas} aria-label={'Pattern page ' + current}/>
          <div className="textLayer pdf-text-layer" ref={layer} hidden={!selectText} aria-label={'Selectable text for page ' + current}/>
        </div>
      </div>
    </>}
  </div>
}
