import { lazy, Suspense, useState, type ReactNode } from 'react'
import { ArrowLeft, Bookmark, BookOpen, Check, ExternalLink, Hash, Minus, Pencil, Plus, RotateCcw } from 'lucide-react'
import { CheckpointEditor, ComponentEditor, CounterEditor, CurrentMaterialsEditor, MarkerEditor, materialLabel, MaterialLinks, ProjectStitchNoteEditor, ProjectStitchPicker, StitchEditor } from './editors'
import { newStitch, safeUrl, type Asset, type Component, type Counter, type CurrentMaterials, type Pattern, type Project, type Snapshot } from './model'
import type { Repository } from './repository'
import { instructionSummary } from './stitch-input'
import type { PdfSelection } from './pdf-selection'
import { dateLabel, Photos, ProjectImage, Select, Status, Upload } from './ui'

const PdfReader = lazy(() => import('./pdf'))
export type ShowModal = (title: string, content: ReactNode) => void

export function PatternView({ pattern, repository, save, show, aside, addFromSelection }: {
  pattern: Pattern; repository: Repository; save: (pattern: Pattern) => Promise<void>; show: ShowModal; aside?: ReactNode; addFromSelection?: (selection: PdfSelection) => void
}) {
  const [page, setPage] = useState(pattern.page || 1)
  const [selected, setSelected] = useState<PdfSelection>()
  const [copyStatus, setCopyStatus] = useState('')
  const selectionActions = pattern.type === 'PDF' && <section className="panel pdf-selection-actions">
    <h2>Pattern text</h2>
    {selected ? <p>Selection from page {selected.page}</p> : <p className="muted">Use Select Text in the reader, then highlight the instructions you want.</p>}
    <div className="button-row">
      {addFromSelection && <button className="secondary" disabled={!selected} onClick={() => selected && addFromSelection(selected)}>Add Stitch from Selection</button>}
      <button className="text-button" disabled={!selected} onClick={() => {
        if (!selected) return
        if (!navigator.clipboard) { setCopyStatus('Use the browser’s Copy command on the text selection.'); return }
        void navigator.clipboard.writeText(selected.text).then(() => setCopyStatus('Copied selected text.'))
          .catch(() => setCopyStatus('Use the browser’s Copy command on the text selection.'))
      }}>Copy Selected Text</button>
    </div>
    {copyStatus && <p role="status">{copyStatus}</p>}
  </section>
  const [error, setError] = useState('')
  const changePage = (next: number) => {
    setPage(next)
    void save({ ...pattern, page: next }).catch(() => setError('The last-viewed page could not be saved.'))
  }
  const markerForm = (marker?: Pattern['markers'][number]) => show(marker ? 'Edit bookmark' : 'Add bookmark or page note',
    <MarkerEditor marker={marker} page={pattern.type === 'PDF' ? String(page) : ''} save={value => save({
      ...pattern, page, markers: marker ? pattern.markers.map(item => item.id === value.id ? value : item) : [...pattern.markers, value],
    })}/>)
  return <div className={aside ? 'reader-layout' : ''}><div>
    <section className="panel"><div className="section-head"><div><h2>{pattern.name}</h2><p className="muted">{[pattern.type, pattern.designer, pattern.publication].filter(Boolean).join(' · ')}</p></div>
      {pattern.type === 'Website' && safeUrl(pattern.url) && <a href={safeUrl(pattern.url)} target="_blank" rel="noreferrer" className="secondary">Open website <ExternalLink size={16}/></a>}</div>
      {pattern.notes && <p className="preserve">{pattern.notes}</p>}
      {pattern.type === 'PDF' && pattern.fileId && <Suspense fallback={<p>Loading reader…</p>}><PdfReader key={pattern.fileId} repository={repository} id={pattern.fileId} page={page} change={changePage} onSelection={setSelected}/></Suspense>}
      {error && <p role="alert" className="notice error">{error}</p>}
      {pattern.type === 'Printed' && <Photos ids={pattern.photos} repository={repository}/>}
    </section>
    {!aside && selectionActions}
    <section className="panel"><div className="section-head"><h2>Bookmarks & page notes</h2><button className="secondary" onClick={() => markerForm()}><Plus size={17}/> Add bookmark</button></div>
      {pattern.markers.length === 0 && <p className="muted">Save a page or section you want to return to.</p>}
      {pattern.markers.map(marker => <div className="list-row" key={marker.id}><div><strong>{marker.section || (marker.page ? 'Page ' + marker.page : 'Pattern note')}</strong>{marker.section && marker.page && <p className="muted">Page {marker.page}</p>}{marker.note && <p className="preserve">{marker.note}</p>}</div><div className="button-row">
        {pattern.type === 'PDF' && Number.isInteger(Number(marker.page)) && Number(marker.page) > 0 && <button className="secondary" onClick={() => changePage(Number(marker.page))}>Go to page</button>}
        <button className="icon-button" aria-label="Edit bookmark" onClick={() => markerForm(marker)}><Pencil size={17}/></button>
        <button className="text-button danger" onClick={() => {
          if (confirm('Remove this bookmark and its notes?')) void save({ ...pattern, page, markers: pattern.markers.filter(item => item.id !== marker.id) }).catch(() => setError('The bookmark could not be removed.'))
        }}>Remove</button>
      </div></div>)}
    </section>
  </div>{aside && <aside>{aside}{selectionActions}</aside>}</div>
}

export const tabs = ['Overview', 'Pattern', 'Counters', 'Stitch Notes', 'Yarn & Hooks', 'Photos'] as const
export type Tab = typeof tabs[number]
type Workspace = Project | Component

export function ProjectView({ project, tab, snapshot, repository, setTab, save, saveMaterials, savePattern, count, edit, remove, back, show, associatePattern, finishEdit }: {
  project: Project; tab: Tab; snapshot: Snapshot; repository: Repository; setTab: (tab: Tab) => void;
  save: (project: Project, assets?: Asset[]) => Promise<void>; savePattern: (pattern: Pattern) => Promise<void>;
  saveMaterials: (componentId: string, materials: CurrentMaterials) => Promise<void>;
  count: (componentId: string, counterId: string, action: '+' | '-' | 'undo') => void;
  edit: () => void; remove: () => void; back: () => void; show: ShowModal; associatePattern: () => void; finishEdit: () => Promise<void>
}) {
  const [componentId, setComponentId] = useState(project.activeComponentId ?? '')
  const [error, setError] = useState('')
  const component = project.components.find(item => item.id === componentId)
  const workspace = component ?? project
  const pattern = snapshot.patterns.find(item => item.id === project.patternId)
  const checkpoint = workspace.checkpoint
  const materials = snapshot.materials.filter(item => workspace.materials.includes(item.id))
  const libraryStitches = snapshot.stitches.filter(stitch => stitch.terminology === 'US')
  const stitches = libraryStitches.filter(item => project.stitches.includes(item.id))
  const linkStitch = async (id: string) => { await repository.linkStitch(project.id, id); await finishEdit() }
  const createStitch = (selection?: PdfSelection) => show(selection ? 'Add Stitch from Selection' : 'Create a library stitch',
    <StitchEditor stitch={{
      ...newStitch(), instructions: selection?.text ?? '',
      patternReference: pattern && selection ? { patternId: pattern.id, name: pattern.name, page: selection.page } : undefined,
    }} button="Save and link stitch" library={libraryStitches} onMatch={existing => linkStitch(existing.id)}
      save={async (stitch, assets) => { await repository.linkStitch(project.id, stitch, assets); await finishEdit() }}/>)
  const updateWorkspace = (changes: Partial<Pick<Workspace, 'checkpoint' | 'counters' | 'materials'>>) =>
    save(component ? { ...project, ...(changes.checkpoint ? { activeComponentId: component.id } : {}), components: project.components.map(item => item.id === component.id ? { ...item, ...changes } : item) } : { ...project, ...(changes.checkpoint ? { activeComponentId: undefined } : {}), ...changes })
  const checkpointForm = (quick: boolean) => show(quick ? 'Put this project away' : 'Edit resumption checkpoint', <CheckpointEditor quick={quick} checkpoint={checkpoint} save={value => updateWorkspace({ checkpoint: value })}/>)
  const counterForm = (counter?: Counter) => show(counter ? 'Edit counter' : 'Add counter',
    <CounterEditor counter={counter} save={value => updateWorkspace({ counters: counter ? workspace.counters.map(item => item.id === value.id ? value : item) : [...workspace.counters, value] })}/>)
  const componentForm = (item?: Component) => show(item ? 'Edit component' : 'Add component', <ComponentEditor component={item} save={async value => {
    await save({ ...project, components: item ? project.components.map(previous => previous.id === item.id ? value : previous) : [...project.components, value] })
    setComponentId(value.id)
  }}/>)
  const trySave = (operation: Promise<void>) => { void operation.catch(error => setError(error instanceof Error ? error.message : 'The change could not be saved.')) }
  const counters = <section className="panel counters-panel"><div className="section-head"><h2>Counters</h2><button className="secondary" onClick={() => counterForm()}><Plus size={18}/> Add counter</button></div>
    {!workspace.counters.length && <p className="muted">Add a counter for rows, rounds, stitches, or repeats.</p>}
    {workspace.counters.map(counter => <article className="counter" key={counter.id}><div className="section-head"><div><h3>{counter.name}</h3><p className="muted">{counter.type}{counter.target !== null ? ' · Target ' + counter.target : ''}</p></div><button className="icon-button" aria-label={'Edit ' + counter.name} onClick={() => counterForm(counter)}><Pencil size={18}/></button></div>
      <div className="counter-controls"><button aria-label={'Decrease ' + counter.name} disabled={counter.value === 0} onClick={() => count(component?.id ?? '', counter.id, '-')}><Minus/></button><output aria-live="polite">{counter.value}</output><button className="plus" aria-label={'Increase ' + counter.name} onClick={() => count(component?.id ?? '', counter.id, '+')}><Plus/></button></div>
      {counter.notes && <p className="preserve">{counter.notes}</p>}
      <div className="section-head"><button className="text-button" disabled={counter.previous === null} onClick={() => count(component?.id ?? '', counter.id, 'undo')}><RotateCcw size={15}/> Undo</button>
      {counter.target !== null && counter.value >= counter.target && <span className="target"><Check size={16}/> Target reached</span>}
      <button className="text-button danger" onClick={() => { if (confirm('Remove this counter?')) trySave(updateWorkspace({ counters: workspace.counters.filter(item => item.id !== counter.id) })) }}>Remove</button></div>
    </article>)}
  </section>
  const detail = [
    ['Pattern section', checkpoint.section], ['Page', checkpoint.page], [checkpoint.rowKind, checkpoint.row ? (checkpoint.rowUnit ?? 'Row') + ' ' + checkpoint.row : ''],
    ['Repeat', [checkpoint.repeat, checkpoint.position].filter(Boolean).join(' · ')], ['Hook', checkpoint.hook],
    ['Yarn', checkpoint.yarn], ['Last worked', checkpoint.worked && dateLabel(checkpoint.worked)],
  ]
  return <>
    <button className="text-button back" onClick={back}><ArrowLeft size={17}/> My Projects</button>
    <header className="page-head"><div><Status status={project.status}/><h1>{project.name}</h1>{project.description && <p className="preserve">{project.description}</p>}</div><button className="secondary" onClick={edit}><Pencil size={17}/> Edit project</button></header>
    <nav className="tabs" aria-label="Project sections">{tabs.map(item => <button key={item} aria-current={item === tab ? 'page' : undefined} onClick={() => setTab(item)}>{item === 'Counters' && <Hash size={16}/>} {item}</button>)}</nav>
    <div className="component-bar"><Select label="Working on" value={component?.id ?? ''} values={[{ value: '', label: 'Whole project' }, ...project.components.map(item => ({ value: item.id, label: item.name }))]} change={setComponentId}/>
      <button className="secondary" onClick={() => componentForm()}><Plus size={17}/> Component</button>{component && <button className="icon-button" aria-label="Rename component" onClick={() => componentForm(component)}><Pencil size={17}/></button>}</div>
    {error && <p role="alert" className="notice error">{error}</p>}
    {tab === 'Overview' && <>
      <section className="panel checkpoint">
        <div className="section-head"><h2><Bookmark size={23}/> Where I left off</h2><button className="icon-button" aria-label="Edit checkpoint" onClick={() => checkpointForm(false)}><Pencil size={18}/></button></div>
        <dl className="details">{detail.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl>
        {([['Just finished', checkpoint.finished], ['Special instructions', checkpoint.instructions], ['Next steps', checkpoint.next]]).map(([label, value]) => value && <div className="checkpoint-note" key={label}><strong>{label}</strong><p className="preserve">{value}</p></div>)}
        <div className="button-row"><button className="primary" onClick={() => checkpointForm(true)}><Bookmark size={18}/> Put this project away</button><button className="secondary" onClick={() => setTab('Counters')}><Hash size={18}/> Counters</button></div>
      </section>
      <section className="panel"><h2>Project details</h2><dl className="details">
        {[['Project type', project.type], ['Started', project.start && dateLabel(project.start)], ['Completed', project.completed && dateLabel(project.completed)], ['Pattern Size / Variant', project.patternSize], ['Measurements', project.measurements], ['Pattern', pattern?.name]].map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        {project.modifications && <div className="checkpoint-note"><strong>Modifications</strong><p className="preserve">{project.modifications}</p></div>}
        {project.notes && <div className="checkpoint-note"><strong>Personal notes</strong><p className="preserve">{project.notes}</p></div>}<button className="text-button danger" onClick={remove}>Delete project</button></section>
    </>}
    {tab === 'Counters' && counters}
    {tab === 'Pattern' && <><div className="section-head pattern-link"><span>{checkpoint.page ? 'Checkpoint page ' + checkpoint.page : ''}</span><button className="secondary" onClick={associatePattern}><BookOpen size={17}/> {pattern ? 'Change pattern' : 'Link a pattern'}</button></div>
      {pattern ? <PatternView key={pattern.id + pattern.fileId} pattern={pattern} repository={repository} save={savePattern} show={show} aside={pattern.type === 'PDF' ? counters : undefined} addFromSelection={createStitch}/> : <section className="empty"><BookOpen/><h2>No pattern linked</h2><p>Choose a saved PDF, website, or printed pattern from your library.</p></section>}
    </>}
    {tab === 'Stitch Notes' && <section className="panel">
      <div className="section-head"><h2>Stitch notes</h2><button className="secondary" onClick={() => show('Add Stitch',
        <ProjectStitchPicker stitches={libraryStitches.filter(stitch => !project.stitches.includes(stitch.id))}
          link={linkStitch} create={() => createStitch()}/>)}>
        <Plus size={18}/> Add Stitch
      </button></div>
      {snapshot.stitches.some(stitch => stitch.terminology !== 'US' && project.stitches.includes(stitch.id)) &&
        <p className="muted">Older linked definitions are preserved in backups. This view shows US definitions.</p>}
      {!stitches.length && <p className="muted">Add a stitch to keep its instructions and project notes here.</p>}
      {stitches.map(stitch => {
        const note = project.stitchNotes?.find(item => item.stitchId === stitch.id)?.note ?? ''
        const tutorial = safeUrl(stitch.tutorial)
        return <article key={stitch.id} className="list-row"><div>
          <h3>{stitch.name}{stitch.abbreviation ? ' · US ' + stitch.abbreviation : ''}</h3>
          {instructionSummary(stitch) && <p className="preserve">{instructionSummary(stitch)}</p>}
          {stitch.steps?.length ? <ol>{stitch.steps.map((step, index) => <li key={index}>{step}</li>)}</ol> : null}
          {stitch.patternReference && <p className="muted">{stitch.patternReference.name} · Page {stitch.patternReference.page}</p>}
          {stitch.notes && <p className="preserve">{stitch.notes}</p>}
          {tutorial && <a href={tutorial} target="_blank" rel="noreferrer">Tutorial <ExternalLink size={14}/></a>}
          <Photos ids={stitch.photos} repository={repository}/>
          {note && <div className="checkpoint-note"><strong>Project note</strong><p className="preserve">{note}</p></div>}
          <div className="button-row">
            <button className="text-button" onClick={() => show('Edit project stitch note', <ProjectStitchNoteEditor note={note} save={async value => {
              await repository.setProjectStitchNote(project.id, stitch.id, value)
              await finishEdit()
            }}/>) }>{note ? 'Edit project note' : 'Add project note'}</button>
            <button className="text-button danger" onClick={() => {
              if (confirm(note ? 'Unlink this stitch and remove its project note?' : 'Unlink this stitch from the project?')) {
                trySave(repository.setProjectStitchNote(project.id, stitch.id, null).then(finishEdit))
              }
            }}>Unlink stitch</button>
          </div>
        </div></article>
      })}
    </section>}
    {tab === 'Yarn & Hooks' && <section className="panel"><div className="section-head"><h2>Yarn & hooks</h2>{snapshot.materials.length > 0 && <button className="secondary" onClick={() => show('Link inventory items', <MaterialLinks materials={snapshot.materials} selected={workspace.materials} save={materials => updateWorkspace({ materials })}/>)}>Link inventory</button>}</div>
      <dl className="details"><div><dt>Current hook</dt><dd>{checkpoint.hook || '—'}</dd></div><div><dt>Current yarn</dt><dd>{checkpoint.yarn || '—'}</dd></div></dl>
      {materials.map(item => <div className="list-row" key={item.id}><strong>{materialLabel(item)}</strong><span>{item.kind}</span></div>)}
      <button className="text-button" onClick={() => show('Edit current hook and yarn', <CurrentMaterialsEditor checkpoint={checkpoint} inventory={snapshot.materials} save={materials => saveMaterials(component?.id ?? '', materials)}/>)}><Pencil size={16}/> Edit current hook and yarn</button>
    </section>}
    {tab === 'Photos' && <section className="panel"><h2>Project photos</h2><Upload label="Add progress or finished photos" accept="image/*" multiple change={assets => {
      if (assets.length) trySave(save({ ...project, photos: [...project.photos, ...assets.map(asset => asset.id)] }, assets))
    }}/>
      {!project.photos.length && project.illustration && <ProjectImage project={project} repository={repository} className="example-image"/>}
      <Photos ids={project.photos} repository={repository}/>
      {project.photos.map((id, index) => <div className="list-row" key={id}><strong>Photo {index + 1}{!index && ' · Cover'}</strong><div className="button-row">{index > 0 && <button className="text-button" onClick={() => trySave(save({ ...project, photos: [id, ...project.photos.filter(photo => photo !== id)] }))}>Make cover</button>}<button className="text-button danger" onClick={() => { if (confirm('Remove this photo from the project?')) trySave(save({ ...project, photos: project.photos.filter(photo => photo !== id) })) }}>Remove</button></div></div>)}
    </section>}
  </>
}
