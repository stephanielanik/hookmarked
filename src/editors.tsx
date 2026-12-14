import { useState, type ReactNode } from 'react'
import { counterTypes, emptyCheckpoint, newPattern, newWorkspace, safeUrl, statuses, stitchCategories, stitchDifficulties, stitchTypes, today, uid, type Asset, type Checkpoint, type Component, type Counter, type CurrentMaterials, type Material, type Pattern, type Project, type Snapshot, type Stitch } from './model'
import { duplicateStitches, normalizeInstructions } from './stitch-input'
import { remainingSkeins } from './yarn'
import { matchesStitch } from './stitch-reference'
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
export function ProjectEditor({ project, snapshot, save }: { project: Project; snapshot: Snapshot; save: (project: Project, assets: Asset[], attachment?: { pattern: Pattern; assets: Asset[] }) => Promise<void> }) {
  const [draft, set] = useState(project)
  const [assets, setAssets] = useState<Asset[]>([])
  const [mode, setMode] = useState('Existing pattern')
  const [pattern, setPattern] = useState(newPattern)
  const [patternAssets, setPatternAssets] = useState<Asset[]>([])
  const field = (key: 'name' | 'type' | 'description' | 'start' | 'completed' | 'patternSize' | 'measurements' | 'notes' | 'modifications' | 'effort' | 'time', label: string, type?: string) =>
    <Field label={label} type={type} required={key === 'name'} value={draft[key] ?? ''} change={value => set({ ...draft, [key]: value })}/>
  return <Form save={async () => {
    const attachment = mode === 'Existing pattern' ? undefined : await preparePattern(pattern, patternAssets)
    await save({ ...draft, name: draft.name.trim(), photos: [...assets.map(asset => asset.id), ...draft.photos] }, assets, attachment)
  }}>
    {field('name', 'Project name')}
    <div className="form-grid"><Select label="Status" value={draft.status} values={statuses} change={status => set({ ...draft, status: status as Project['status'], completed: status === 'Finished' ? draft.completed || today() : draft.completed })}/>{field('type', 'Project type')}</div>
    {field('description', 'Description', 'textarea')}
    {!project.name && <Select label="Pattern attachment" value={mode} values={[
      'Existing pattern', { value: 'PDF', label: 'Import a new PDF' },
      { value: 'Website', label: 'Add a website pattern' }, { value: 'Printed', label: 'Add a printed pattern' },
    ]} change={value => {
      setMode(value)
      setPatternAssets([])
      if (value !== 'Existing pattern') setPattern({ ...pattern, type: value as Pattern['type'] })
    }}/>}
    {mode === 'Existing pattern' ? <Select label="Pattern" value={draft.patternId} values={[{ value: '', label: 'No pattern selected' }, ...snapshot.patterns.map(pattern => ({ value: pattern.id, label: pattern.name }))]} change={patternId => set({ ...draft, patternId })}/>
      : <PatternFields key={mode} pattern={pattern} change={setPattern} assets={patternAssets} setAssets={setPatternAssets}/>}
    <div className="form-grid">{field('start', 'Start date', 'date')}{field('completed', 'Completion date', 'date')}</div>
    {field('patternSize', 'Pattern Size / Variant')}
    {field('measurements', 'Finished measurements')}{field('modifications', 'Modifications', 'textarea')}{field('notes', 'Personal notes', 'textarea')}
    <div className="form-grid">{field('effort', 'Effort label')}{field('time', 'Estimated time label')}</div>
    <div className="checkboxes">{(['quick', 'easy', 'nearly'] as const).map((key, index) => <label key={key}><input type="checkbox" checked={draft[key]} onChange={event => set({ ...draft, [key]: event.target.checked })}/>{['Quick project', 'Low effort', 'Nearly finished'][index]}</label>)}</div>
    <Upload label={assets[0]?.name ?? 'Main photograph'} accept="image/*" change={setAssets}/>
  </Form>
}
export function CheckpointEditor({ checkpoint, quick, save }: { checkpoint?: Checkpoint; quick: boolean; save: (value: Checkpoint) => Promise<void> }) {
  const [draft, set] = useState(checkpoint ?? emptyCheckpoint())
  const field = (key: Exclude<keyof Checkpoint, 'rowKind' | 'rowUnit' | 'currentMaterials'>, label: string, type?: string) =>
    <Field label={label} type={type} value={draft[key]} change={value => {
      const current = draft.currentMaterials
      const currentMaterials = current && (key === 'hook'
        ? { ...current, hookSize: value, hookBrand: '', hookId: '' }
        : key === 'yarn' ? { ...current, yarnProduct: value, yarnBrand: '', yarnColor: '', yarnDyeLot: '', yarnId: '' } : current)
      set({ ...draft, [key]: value, currentMaterials })
    }}/>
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
async function preparePattern(draft: Pattern, files: Asset[]) {
  const name = draft.name.trim()
  if (!name) throw new Error('Enter a pattern title.')
  const assets = draft.type === 'Website' ? [] : files
  const pdf = draft.type === 'PDF' ? assets[0] : undefined
  if (draft.type === 'PDF' && !pdf && !draft.fileId) throw new Error('Choose a PDF file.')
  if (pdf && !(await pdf.data.slice(0, 1024).text()).includes('%PDF-')) throw new Error('The selected file is not a readable PDF.')
  if (draft.type === 'Website' && !safeUrl(draft.url)) throw new Error('Enter an HTTP or HTTPS pattern URL.')
  const pattern = {
    ...draft, name, page: pdf ? 1 : draft.page, fileId: pdf?.id ?? draft.fileId,
    fingerprint: pdf ? undefined : draft.fingerprint,
    photos: draft.type === 'Printed' ? [...draft.photos, ...assets.map(asset => asset.id)] : draft.photos,
  }
  return { pattern, assets }
}
function PatternFields({ pattern, change, assets, setAssets }: {
  pattern: Pattern; change: (pattern: Pattern) => void; assets: Asset[]; setAssets: (assets: Asset[]) => void
}) {
  const field = (key: 'name' | 'designer' | 'url' | 'publication' | 'notes', label: string, type?: string) =>
    <Field label={label} type={type} required={key === 'name' || key === 'url'} value={pattern[key]} change={value => change({ ...pattern, [key]: value })}/>
  return <>
    {field('name', 'Pattern title')}{field('designer', 'Designer')}
    {pattern.type === 'PDF' && <Upload label={assets[0]?.name ?? (pattern.fileId ? 'Replace PDF' : 'Import PDF from Files')} accept="application/pdf,.pdf" change={setAssets}/>}
    {pattern.type === 'Website' && field('url', 'Original pattern URL', 'url')}
    {pattern.type === 'Printed' && <>{field('publication', 'Publication')}<Upload label={assets.length ? assets.length + ' photos selected' : 'Photograph pattern pages'} accept="image/*" multiple change={setAssets}/></>}
    {field('notes', 'Pattern notes', 'textarea')}
  </>
}
export function PatternEditor({ pattern, save }: { pattern: Pattern; save: (pattern: Pattern, assets: Asset[]) => Promise<void> }) {
  const [draft, set] = useState(pattern)
  const [assets, setAssets] = useState<Asset[]>([])
  return <Form save={async () => {
    const prepared = await preparePattern(draft, assets)
    await save(prepared.pattern, prepared.assets)
  }}>
    <Select label="Pattern type" value={draft.type} values={['PDF', 'Website', 'Printed']} change={type => {
      setAssets([])
      set({ ...draft, type: type as Pattern['type'] })
    }}/>
    <PatternFields key={draft.type} pattern={draft} change={set} assets={assets} setAssets={setAssets}/>
  </Form>
}

export function CurrentMaterialsEditor({ checkpoint, inventory, save }: {
  checkpoint: Checkpoint; inventory: Material[]; save: (materials: CurrentMaterials) => Promise<void>
}) {
  const [draft, set] = useState<CurrentMaterials>(checkpoint.currentMaterials ?? {
    hookSize: checkpoint.hook, hookBrand: '', yarnProduct: checkpoint.yarn,
    yarnBrand: '', yarnColor: '', yarnDyeLot: '', hookId: '', yarnId: '',
  })
  const field = (key: keyof CurrentMaterials, label: string) =>
    <Field label={label} value={draft[key]} change={value => set({ ...draft, [key]: value })}/>
  const pick = (kind: Material['kind'], id: string) => {
    const item = inventory.find(material => material.id === id && material.kind === kind)
    if (kind === 'Hook') set({ ...draft, hookId: id, ...(item && { hookSize: item.size + ' mm', hookBrand: item.brand }) })
    else set({ ...draft, yarnId: id, ...(item && { yarnBrand: item.brand, yarnProduct: item.name, yarnColor: item.color, yarnDyeLot: item.dyeLot }) })
  }
  const select = (kind: Material['kind'], id: string) => {
    const items = inventory.filter(item => item.kind === kind)
    return items.length > 0 && <Select label={kind + ' inventory'} value={id} values={[
      { value: '', label: 'Enter details manually' }, ...items.map(item => ({ value: item.id, label: materialLabel(item) })),
    ]} change={value => pick(kind, value)}/>
  }
  return <Form button="Save current materials" save={() => save(draft)}>
    {select('Hook', draft.hookId)}
    <div className="form-grid">{field('hookSize', 'Current hook size')}{field('hookBrand', 'Hook brand')}</div>
    {select('Yarn', draft.yarnId)}
    <div className="form-grid">{field('yarnBrand', 'Yarn brand')}{field('yarnProduct', 'Yarn product')}{field('yarnColor', 'Yarn color')}{field('yarnDyeLot', 'Yarn dye lot')}</div>
  </Form>
}
export function MarkerEditor({ marker, page, save }: { marker?: Pattern['markers'][number]; page: string; save: (marker: Pattern['markers'][number]) => Promise<void> }) {
  const [draft, set] = useState(marker ?? { id: uid(), page, section: '', note: '' })
  return <Form save={() => save(draft)}><Field label="Page" value={draft.page} change={page => set({ ...draft, page })}/><Field label="Section or bookmark name" value={draft.section} change={section => set({ ...draft, section })}/><Field label="Page notes" value={draft.note} type="textarea" change={note => set({ ...draft, note })}/></Form>
}
export function StitchEditor({ stitch, save, button, library = [], onMatch, onDelete, linkedProjects = 0 }: {
  stitch: Stitch; save: (stitch: Stitch, assets: Asset[]) => Promise<void>; button?: string
  library?: Stitch[]; onMatch?: (stitch: Stitch) => void | Promise<void>
  onDelete?: () => Promise<void>; linkedProjects?: number
}) {
  const [draft, set] = useState(stitch)
  const [assets, setAssets] = useState<Asset[]>([])
  const [reviewed, setReviewed] = useState('')
  const [actionError, setActionError] = useState('')
  const [acting, setActing] = useState(false)
  const matches = stitch.name ? [] : duplicateStitches(draft, library)
  const identity = JSON.stringify([draft.name, draft.abbreviation, draft.aliases])
  const review = matches.length > 0 && reviewed === identity
  const handle = async (action: () => void | Promise<void>) => {
    setActing(true)
    setActionError('')
    try { await action() } catch (error) {
      setActionError(error instanceof Error ? error.message : 'The stitch action could not be completed.')
    } finally { setActing(false) }
  }
  const field = (key: 'name' | 'abbreviation' | 'instructions' | 'tutorial' | 'notes', label: string, type?: string) =>
    <Field label={label} type={type} required={key === 'name' || key === 'instructions'} value={draft[key]} change={value => set({ ...draft, [key]: value })}/>
  return <Form button={review ? 'Save as a distinct variation' : button} save={async () => {
    const name = draft.name.trim()
    const instructions = normalizeInstructions(draft.instructions)
    if (!name || !instructions.length) throw new Error('Enter a stitch name and instructions.')
    if (matches.length && !review) {
      setReviewed(identity)
      throw new Error('Review the matches before choosing an existing stitch or saving a distinct variation.')
    }
    const autoSteps = !stitch.id.startsWith('reference-') &&
      (!draft.steps?.length || draft.steps.join('\n') === stitch.instructions)
    await save({ ...draft, name, instructions: instructions.join('\n'),
      aliases: draft.aliases?.map(alias => alias.trim()).filter(Boolean),
      steps: autoSteps ? instructions : draft.steps && normalizeInstructions(draft.steps.join('\n')),
      photos: [...draft.photos, ...assets.map(asset => asset.id)] }, assets)
  }}>
    {field('name', 'Stitch name')}{field('abbreviation', 'US abbreviation')}
    <p className="muted">Enter one instruction per line. Do not number the steps; Hookmarked adds the numbering automatically.</p>
    {field('instructions', 'Written instructions', 'textarea')}
    {draft.patternReference && <p className="muted">From {draft.patternReference.name}, page {draft.patternReference.page}. Review the extracted text before saving.</p>}
    {review && <section className="notice" aria-label="Possible duplicate stitches">
      <strong>Possible duplicate stitches</strong>
      {matches.map(match => <p key={match.id}>{match.name}{match.abbreviation && ' · ' + match.abbreviation}
        {onMatch && <button type="button" className="text-button" disabled={acting} onClick={() => void handle(() => onMatch(match))}>Use existing {match.name}</button>}
      </p>)}
      <p>Close this editor to cancel, or save your distinct variation below.</p>
    </section>}
    {actionError && <p role="alert" className="notice error">{actionError}</p>}
    <details className="stitch-editor-details"><summary>Reference details</summary>
      <div className="form-grid">
        <Select label="Primary category" value={draft.category ?? stitchCategories[0]} values={stitchCategories} change={category =>
          set({ ...draft, category: category as Stitch['category'], additionalCategories: draft.additionalCategories?.filter(item => item !== category) })}/>
        <Select label="Entry type" value={draft.entryType ?? stitchTypes[0]} values={stitchTypes} change={entryType => set({ ...draft, entryType: entryType as Stitch['entryType'] })}/>
        <Select label="Difficulty" value={draft.difficulty ?? 'Easy'} values={stitchDifficulties} change={difficulty => set({ ...draft, difficulty: difficulty as Stitch['difficulty'] })}/>
        <Field label="Alternate names (comma separated)" value={draft.aliases?.join(',') ?? ''} change={value => set({ ...draft, aliases: value.split(',') })}/>
      </div>
      <Checks label="Additional categories" options={stitchCategories.filter(category => category !== (draft.category ?? stitchCategories[0])).map(category => ({ id: category, name: category }))}
        values={draft.additionalCategories ?? []} change={categories => set({ ...draft, additionalCategories: categories as Stitch['additionalCategories'] })}/>
      <Field label="Steps (one per line)" type="textarea" value={draft.steps?.join('\n') ?? ''} change={value => set({ ...draft, steps: value.split('\n') })}/>
      {(['multiple', 'repeat', 'turningChain', 'tips', 'source'] as const).map((key, index) =>
        <Field key={key} label={['Stitch multiple', 'Row or round repeat', 'Turning chain', 'Tips and common mistakes', 'Reference URL'][index]}
          type={key === 'source' ? 'url' : key === 'tips' || key === 'repeat' ? 'textarea' : 'text'} value={draft[key] ?? ''}
          change={value => set({ ...draft, [key]: value })}/>)}
    </details>
    {field('tutorial', 'Tutorial URL', 'url')}{field('notes', 'Personal notes', 'textarea')}
    <Upload label={assets.length ? assets.length + ' photos selected' : 'Add stitch photographs'} accept="image/*" multiple change={setAssets}/>
    {onDelete && <button type="button" className="text-button danger" disabled={acting} onClick={() => {
      const impact = linkedProjects ? ` This removes the links and stitch-specific notes from ${linkedProjects} ${linkedProjects === 1 ? 'project' : 'projects'}.` : ''
      if (window.confirm('Delete “' + stitch.name + '”?' + impact + ' Photos used by other records will be kept.')) void handle(onDelete)
    }}>Delete stitch</button>}
  </Form>
}
export function ProjectStitchPicker({ stitches, link, create }: {
  stitches: Stitch[]; link: (id: string) => Promise<void>; create: () => void
}) {
  const [id, setId] = useState('')
  const [query, setQuery] = useState('')
  const options = stitches.filter(stitch => matchesStitch(stitch, { query }))
    .sort((a, b) => a.name.localeCompare(b.name))
  return <>
    {stitches.length > 0 && <Form button="Link stitch" save={async () => {
      if (!id) throw new Error('Choose a stitch from the library.')
      await link(id)
    }}>
      <Field label="Search available stitches" value={query} change={value => { setQuery(value); setId('') }}/>
      <Select label="Existing stitch" value={id} change={setId} values={[
        { value: '', label: 'Choose a stitch' },
        ...options.map(stitch => ({ value: stitch.id, label: [stitch.name, stitch.abbreviation].filter(Boolean).join(' · ') })),
      ]}/>
    </Form>}
    <div className="form-body"><button className="secondary" onClick={create}>Create a new stitch</button></div>
  </>
}
export function ProjectStitchNoteEditor({ note, save }: { note: string; save: (note: string) => Promise<void> }) {
  const [draft, setDraft] = useState(note)
  return <Form button="Save project note" save={() => save(draft)}>
    <Field label="Project note" type="textarea" value={draft} change={setDraft}/>
  </Form>
}
export function MaterialEditor({ material, save }: { material: Material; save: (material: Material, assets: Asset[]) => Promise<void> }) {
  const [draft, set] = useState(material)
  const [assets, setAssets] = useState<Asset[]>([])
  const field = (key: Exclude<keyof Material, 'photos' | 'id' | 'kind' | 'remainingSkeins' | 'purchasedSkeins' | 'previousSkeins'>, label: string, type?: string, required = false) =>
    <Field label={label} required={required} type={type} value={draft[key]} change={value => set({ ...draft, [key]: value })}/>
  return <Form save={() => save({ ...draft, photos: [...draft.photos, ...assets.map(asset => asset.id)] }, assets)}>
    {field('brand', 'Brand')}
    {draft.kind === 'Yarn' ? <>
      {field('name', 'Product or line', 'text', true)}{field('fiber', 'Fiber content')}{field('weight', 'Weight category')}
      <div className="form-grid">{field('color', 'Color name')}{field('colorNumber', 'Color number')}{field('dyeLot', 'Dye lot')}<Field label="Remaining skeins" type="number" step="any" value={String(remainingSkeins(draft))} change={value => set({ ...draft, remainingSkeins: Number(value), previousSkeins: undefined })}/>
      <Field label="Originally purchased skeins" type="number" step="any" value={draft.purchasedSkeins?.toString() ?? ''} change={value => set({ ...draft, purchasedSkeins: value ? Number(value) : undefined })}/></div>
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
