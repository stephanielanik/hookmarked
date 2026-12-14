import { useState, type ReactNode } from 'react'
import { counterTypes, emptyCheckpoint, newWorkspace, statuses, today, uid, type Asset, type Checkpoint, type Component, type Counter, type Material, type Pattern, type Project, type Snapshot, type Stitch } from './model'
import { Checks, Field, Select, Upload } from './ui'

function Form({ children, save, button = 'Save changes' }: { children: ReactNode; save: () => Promise<void>; button?: string }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  return <form onSubmit={async event => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try { await save() } catch (error) { setError(error instanceof Error ? error.message : 'The change could not be saved.'); setSaving(false) }
  }}>
    <div className="form-body">{children}</div>
    {error && <p className="notice error" role="alert">{error}</p>}
    <footer className="form-actions"><button className="primary" disabled={saving}>{saving ? 'Saving…' : button}</button></footer>
  </form>
}
export function ProjectEditor({ project, snapshot, save }: { project: Project; snapshot: Snapshot; save: (project: Project, assets: Asset[]) => Promise<void> }) {
  const [draft, set] = useState(project)
  const [assets, setAssets] = useState<Asset[]>([])
  const field = (key: 'name' | 'type' | 'description' | 'start' | 'completed' | 'measurements' | 'notes' | 'modifications' | 'effort' | 'time', label: string, type?: string) =>
    <Field label={label} type={type} required={key === 'name'} value={draft[key]} change={value => set({ ...draft, [key]: value })}/>
  return <Form save={() => save({ ...draft, name: draft.name.trim(), photos: [...assets.map(asset => asset.id), ...draft.photos] }, assets)}>
    {field('name', 'Project name')}
    <div className="form-grid"><Select label="Status" value={draft.status} values={statuses} change={status => set({ ...draft, status: status as Project['status'], completed: status === 'Finished' ? draft.completed || today() : draft.completed })}/>{field('type', 'Project type')}</div>
    {field('description', 'Description', 'textarea')}
    <Select label="Pattern" value={draft.patternId} values={[{ value: '', label: 'No pattern selected' }, ...snapshot.patterns.map(pattern => ({ value: pattern.id, label: pattern.name }))]} change={patternId => set({ ...draft, patternId })}/>
    <div className="form-grid">{field('start', 'Start date', 'date')}{field('completed', 'Completion date', 'date')}</div>
    {field('measurements', 'Finished measurements')}{field('modifications', 'Modifications', 'textarea')}{field('notes', 'Personal notes', 'textarea')}
    <div className="form-grid">{field('effort', 'Effort label')}{field('time', 'Estimated time label')}</div>
    <div className="checkboxes">{(['quick', 'easy', 'nearly'] as const).map((key, index) => <label key={key}><input type="checkbox" checked={draft[key]} onChange={event => set({ ...draft, [key]: event.target.checked })}/>{['Quick project', 'Low effort', 'Nearly finished'][index]}</label>)}</div>
    <Upload label={assets[0]?.name ?? 'Main photograph'} accept="image/*" change={setAssets}/>
  </Form>
}
export function CheckpointEditor({ checkpoint, quick, save }: { checkpoint?: Checkpoint; quick: boolean; save: (value: Checkpoint) => Promise<void> }) {
  const [draft, set] = useState(checkpoint ?? emptyCheckpoint())
  const field = (key: Exclude<keyof Checkpoint, 'rowKind' | 'rowUnit'>, label: string, type?: string) =>
    <Field label={label} type={type} value={draft[key]} change={value => set({ ...draft, [key]: value })}/>
  return <Form button="Save checkpoint" save={() => save({ ...draft, worked: quick ? today() : draft.worked || today() })}>
    {field('finished', 'What did I just finish?', 'textarea')}
    {field('next', 'Where do I start next time?', 'textarea')}
    <div className="form-grid">{field('hook', 'Which hook did I use?')}{field('yarn', 'Current yarn')}</div>
    {field('instructions', 'Anything unusual to remember?', 'textarea')}
    <div className="form-grid">{field('section', 'Pattern section')}{field('page', 'Page number')}</div>
    <div className="form-grid">{field('row', 'Row or round')}<Select label="Counting" value={draft.rowUnit ?? 'Row'} values={['Row', 'Round']} change={rowUnit => set({ ...draft, rowUnit: rowUnit as Checkpoint['rowUnit'] })}/><Select label="Row represents" value={draft.rowKind} values={['Next to complete', 'Last completed']} change={rowKind => set({ ...draft, rowKind: rowKind as Checkpoint['rowKind'] })}/></div>
    <div className="form-grid">{field('repeat', 'Repeat number')}{field('position', 'Position in repeat')}</div>
    {!quick && field('worked', 'Last worked date', 'date')}
  </Form>
}
export function CounterEditor({ counter, save }: { counter?: Counter; save: (counter: Counter) => Promise<void> }) {
  const [draft, set] = useState<Counter>(counter ?? { id: uid(), name: '', type: 'Row', value: 0, target: null, previous: null, notes: '' })
  return <Form save={() => save({ ...draft, previous: counter && counter.value !== draft.value ? counter.value : draft.previous })}>
    <Field label="Counter name" required value={draft.name} change={name => set({ ...draft, name })}/>
    <Select label="Counter type" value={draft.type} values={counterTypes} change={type => set({ ...draft, type: type as Counter['type'] })}/>
    <div className="form-grid"><Field label="Current count" type="number" value={String(draft.value)} change={value => set({ ...draft, value: Number(value) })}/><Field label="Target" type="number" value={draft.target?.toString() ?? ''} change={value => set({ ...draft, target: value ? Number(value) : null })}/></div>
    <Field label="Notes" type="textarea" value={draft.notes} change={notes => set({ ...draft, notes })}/>
  </Form>
}
export function ComponentEditor({ component, save }: { component?: Component; save: (component: Component) => Promise<void> }) {
  const [draft, set] = useState<Component>(component ?? { ...newWorkspace(), id: uid(), name: '' })
  return <Form save={() => save(draft)}><Field label="Component name" required value={draft.name} change={name => set({ ...draft, name })}/></Form>
}
export function PatternEditor({ pattern, save }: { pattern: Pattern; save: (pattern: Pattern, assets: Asset[]) => Promise<void> }) {
  const [draft, set] = useState(pattern)
  const [pdf, setPdf] = useState<Asset>()
  const [photos, setPhotos] = useState<Asset[]>([])
  const field = (key: 'name' | 'designer' | 'url' | 'publication' | 'notes', label: string, type?: string) =>
    <Field label={label} type={type} required={key === 'name' || key === 'url'} value={draft[key]} change={value => set({ ...draft, [key]: value })}/>
  return <Form save={async () => {
    if (draft.type === 'PDF' && !pdf && !draft.fileId) throw new Error('Choose a PDF file.')
    if (pdf && !(await pdf.data.slice(0, 1024).text()).includes('%PDF-')) throw new Error('The selected file is not a readable PDF.')
    if (draft.type === 'Website' && !/^https?:\/\//i.test(draft.url)) throw new Error('Enter an HTTP or HTTPS pattern URL.')
    await save({ ...draft, page: pdf ? 1 : draft.page, fileId: pdf?.id ?? draft.fileId, photos: [...draft.photos, ...photos.map(photo => photo.id)] }, [...(pdf ? [pdf] : []), ...photos])
  }}>
    {field('name', 'Pattern title')}{field('designer', 'Designer')}
    <Select label="Pattern type" value={draft.type} values={['PDF', 'Website', 'Printed']} change={type => set({ ...draft, type: type as Pattern['type'] })}/>
    {draft.type === 'PDF' && <Upload label={pdf?.name ?? (draft.fileId ? 'Replace PDF' : 'Import PDF from Files')} accept="application/pdf,.pdf" change={files => setPdf(files[0])}/>}
    {draft.type === 'Website' && field('url', 'Original pattern URL', 'url')}
    {draft.type === 'Printed' && <>{field('publication', 'Publication')}<Upload label={photos.length ? photos.length + ' photos selected' : 'Photograph pattern pages'} accept="image/*" multiple change={setPhotos}/></>}
    {field('notes', 'Pattern notes', 'textarea')}
  </Form>
}
export function MarkerEditor({ marker, page, save }: { marker?: Pattern['markers'][number]; page: string; save: (marker: Pattern['markers'][number]) => Promise<void> }) {
  const [draft, set] = useState(marker ?? { id: uid(), page, section: '', note: '' })
  return <Form save={() => save(draft)}><Field label="Page" value={draft.page} change={page => set({ ...draft, page })}/><Field label="Section or bookmark name" value={draft.section} change={section => set({ ...draft, section })}/><Field label="Page notes" value={draft.note} type="textarea" change={note => set({ ...draft, note })}/></Form>
}
export function StitchEditor({ stitch, save }: { stitch: Stitch; save: (stitch: Stitch, assets: Asset[]) => Promise<void> }) {
  const [draft, set] = useState(stitch)
  const [assets, setAssets] = useState<Asset[]>([])
  const field = (key: 'name' | 'abbreviation' | 'instructions' | 'tutorial' | 'notes', label: string, type?: string) =>
    <Field label={label} type={type} required={key === 'name' || key === 'instructions'} value={draft[key]} change={value => set({ ...draft, [key]: value })}/>
  return <Form save={() => save({ ...draft, photos: [...draft.photos, ...assets.map(asset => asset.id)] }, assets)}>
    {field('name', 'Stitch name')}<div className="form-grid">{field('abbreviation', 'Abbreviation')}<Select label="Terminology" value={draft.terminology} values={['US', 'UK']} change={terminology => set({ ...draft, terminology: terminology as Stitch['terminology'] })}/></div>
    {field('instructions', 'Written instructions', 'textarea')}{field('tutorial', 'Tutorial URL', 'url')}{field('notes', 'Personal notes', 'textarea')}
    <Upload label={assets.length ? assets.length + ' photos selected' : 'Add stitch photographs'} accept="image/*" multiple change={setAssets}/>
  </Form>
}
export function MaterialEditor({ material, save }: { material: Material; save: (material: Material, assets: Asset[]) => Promise<void> }) {
  const [draft, set] = useState(material)
  const [assets, setAssets] = useState<Asset[]>([])
  const field = (key: Exclude<keyof Material, 'photos' | 'id' | 'kind'>, label: string, type?: string, required = false) =>
    <Field label={label} required={required} type={type} value={draft[key]} change={value => set({ ...draft, [key]: value })}/>
  return <Form save={() => save({ ...draft, photos: [...draft.photos, ...assets.map(asset => asset.id)] }, assets)}>
    {field('brand', 'Brand')}
    {draft.kind === 'Yarn' ? <>
      {field('name', 'Product or line', 'text', true)}{field('fiber', 'Fiber content')}{field('weight', 'Weight category')}
      <div className="form-grid">{field('color', 'Color name')}{field('colorNumber', 'Color number')}{field('dyeLot', 'Dye lot')}{field('quantity', 'Skein quantity', 'number')}</div>
      {field('length', 'Skein weight or yardage')}<Upload label={assets[0]?.name ?? 'Yarn photograph'} accept="image/*" change={setAssets}/>
    </> : <div className="form-grid">{field('size', 'Size in millimeters', 'text', true)}{field('letter', 'Letter designation')}{field('material', 'Material')}</div>}
    {field('notes', 'Personal notes', 'textarea')}
  </Form>
}
export function MaterialLinks({ materials, selected, save }: { materials: Material[]; selected: string[]; save: (ids: string[]) => Promise<void> }) {
  const [values, set] = useState(selected)
  return <Form save={() => save(values)}><Checks label="Inventory items" options={materials.map(material => ({ id: material.id, name: materialLabel(material) }))} values={values} change={set}/></Form>
}
export function materialLabel(material: Material) {
  return [material.kind === 'Hook' ? material.size + ' mm hook' : material.name, material.brand, material.color].filter(Boolean).join(' · ')
}
