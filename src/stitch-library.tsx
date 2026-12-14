import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Plus, Search, Star } from 'lucide-react'
import { safeUrl, stitchCategories, stitchDifficulties, stitchTypes, type Stitch } from './model'
import type { Repository } from './repository'
import { instructionSummary } from './stitch-input'
import { matchesStitch } from './stitch-reference'
import type { StitchHistory } from './stitch-history'
import { Photos, Select } from './ui'

function RelatedTechniques({ entry, stitches, open }: {
  entry: Stitch; stitches: Stitch[]; open: (origin: Stitch, target: Stitch) => void
}) {
  const related = [...new Set(entry.relatedStitchIds)].flatMap(id => {
    const item = stitches.find(stitch => stitch.id === id && stitch.id !== entry.id && matchesStitch(stitch))
    return item ? [item] : []
  })
  if (!related.length) return null
  return <section className="panel stitch-detail" aria-label="Related Techniques">
    <h2>Related Techniques</h2>
    {related.map(item => <button className="list-row quick-project" key={item.id} onClick={() => open(entry, item)}>
      <span><strong>{item.name}</strong>{item.abbreviation && <small>{item.abbreviation}</small>}</span><ArrowRight size={16}/>
    </button>)}
  </section>
}

export function StitchLibrary({ stitches, selectedId, repository, open, openRelated, historyEntry, back, edit, add, reload }: {
  stitches: Stitch[]; selectedId?: string; repository: Repository; open: (id?: string) => void
  openRelated: (origin: Stitch, target: Stitch) => void; historyEntry?: StitchHistory; back: () => void
  edit: (stitch: Stitch) => void; add: () => void; reload: () => Promise<void>
}) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const [entryType, setEntryType] = useState('')
  const [mode, setMode] = useState('Browse')
  const [error, setError] = useState('')
  const selected = stitches.find(stitch => stitch.id === selectedId && matchesStitch(stitch))
  const id = selected?.id
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    if (!id || !historyEntry) return
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, historyEntry.scrollY)
    // Reapply after browser Back has finished restoring native history state.
    const frame = window.requestAnimationFrame(() => window.scrollTo(0, historyEntry.scrollY))
    return () => window.cancelAnimationFrame(frame)
  }, [id, historyEntry])
  useEffect(() => {
    if (id) void repository.updateStitchActivity(id, { viewedAt: new Date().toISOString() }).then(reload)
      .catch(() => setError('Recent stitch activity could not be saved.'))
  }, [id, repository, reload])
  function favorite(stitch: Stitch) {
    setError('')
    void repository.updateStitchActivity(stitch.id, { favorite: !stitch.favorite }).then(reload)
      .catch(() => setError('The favorite could not be saved.'))
  }
  function star(stitch: Stitch) {
    return <button className="icon-button" aria-label={'Favorite ' + stitch.name} aria-pressed={Boolean(stitch.favorite)} onClick={() => favorite(stitch)}>
      <Star size={20} fill={stitch.favorite ? 'currentColor' : 'none'}/>
    </button>
  }
  const notice = error && <p className="notice error" role="alert">{error}</p>
  if (selectedId && !selected) {
    return <><button className="text-button back" onClick={historyEntry?.parent ? back : () => open()}>
      <ArrowLeft size={17}/> {historyEntry?.parent?.name ?? 'Stitch Library'}
    </button><section className="empty"><h2>Stitch unavailable</h2></section></>
  }
  if (selected) {
    const source = safeUrl(selected.source ?? '')
    const tutorial = safeUrl(selected.tutorial)
    return <>
      <button className="text-button back" onClick={historyEntry?.parent ? back : () => open()}><ArrowLeft size={17}/> {historyEntry?.parent?.name ?? 'Stitch Library'}</button>
      <header className="page-head"><div><h1 ref={heading} tabIndex={-1}>{selected.name}</h1>
        <p>{[selected.abbreviation ? 'US · ' + selected.abbreviation : 'US terminology', selected.entryType, selected.difficulty].filter(Boolean).join(' · ')}</p>
      </div><div className="button-row">{star(selected)}<button className="secondary" onClick={() => edit(selected)}>Edit stitch</button></div></header>
      {notice}
      {selected.needsResearch && <p className="notice"><strong>Needs research</strong> Construction overview. A verified start-to-finish pattern is still pending.</p>}
      <article className="panel stitch-detail">
        <h2>{selected.entryType === 'Stitch Pattern' ? 'How the pattern works' : 'How to work the stitch'}</h2>{instructionSummary(selected) && <p className="preserve">{instructionSummary(selected)}</p>}
        {selected.steps?.length ? <ol>{selected.steps.map((step, index) => <li key={index}>{step}</li>)}</ol> : null}
        {([['Stitch multiple', selected.multiple], ['Row or round repeat', selected.repeat], ['Turning chain', selected.turningChain],
          ['Tips and common mistakes', selected.tips], ['Personal notes', selected.notes], ['Also known as', selected.aliases?.join(', ')]]).map(([label, value]) =>
          value && <div className="checkpoint-note" key={label}><h3>{label}</h3><p className="preserve">{value}</p></div>)}
        {selected.patternReference && <p className="muted">{selected.patternReference.name} · Page {selected.patternReference.page}</p>}
        <Photos ids={selected.photos} repository={repository}/>
        {(tutorial || source) && <div className="button-row stitch-links">{tutorial && <a href={tutorial} target="_blank" rel="noreferrer">Tutorial <ArrowRight size={15}/></a>}
          {source && <a href={source} target="_blank" rel="noreferrer">Reference <ArrowRight size={15}/></a>}</div>}
      </article>
      <RelatedTechniques entry={selected} stitches={stitches} open={openRelated}/>
    </>
  }
  const results = stitches.filter(stitch => matchesStitch(stitch, { query, category, difficulty, entryType, favorite: mode === 'Favorites', recent: mode === 'Recently viewed' }))
    .sort((a, b) => (mode === 'Recently viewed' ? (b.viewedAt ?? '').localeCompare(a.viewedAt ?? '') : 0) || a.name.localeCompare(b.name))
  return <>
    <header className="page-head"><div><h1>Stitch Library</h1><p>Crochet stitches and patterns in US terminology.</p></div>
      <button className="primary" onClick={add}><Plus size={18}/> Add stitch</button></header>
    {notice}
    <nav className="tabs" aria-label="Library views">{['Browse', 'Favorites', 'Recently viewed'].map(view =>
      <button key={view} aria-current={mode === view ? 'page' : undefined} onClick={() => setMode(view)}>{view}</button>)}</nav>
    <div className="stitch-filters">
      <label className="search"><Search size={18}/><input aria-label="Search stitches" placeholder="Name, abbreviation or alias" value={query} onChange={event => setQuery(event.target.value)}/></label>
      <Select label="Category" value={category} values={[{ value: '', label: 'All categories' }, ...stitchCategories]} change={setCategory}/>
      <Select label="Difficulty" value={difficulty} values={[{ value: '', label: 'Any difficulty' }, ...stitchDifficulties]} change={setDifficulty}/>
      <Select label="Entry type" value={entryType} values={[{ value: '', label: 'All types' }, ...stitchTypes]} change={setEntryType}/>
    </div>
    <p className="muted stitch-count" role="status">{results.length} {results.length === 1 ? 'entry' : 'entries'}</p>
    {results.length ? <div className="library-grid">{results.map(stitch => <article className="panel stitch-card" key={stitch.id}>
      <div className="section-head"><button className="stitch-card-title" onClick={() => open(stitch.id)}><h2>{stitch.name}</h2></button>{star(stitch)}</div>
      <p className="muted">{[stitch.abbreviation, stitch.entryType, stitch.difficulty].filter(Boolean).join(' · ') || 'Individual Stitch'}</p>
      {stitch.needsResearch && <p className="muted">Needs research</p>}
      <p className="stitch-card-category">{stitch.category ?? stitchCategories[0]}</p>
      <button className="text-button" onClick={() => open(stitch.id)}>View instructions <ArrowRight size={16}/></button>
    </article>)}</div> : <section className="empty"><BookOpen/><h2>No matching stitches</h2></section>}
  </>
}
