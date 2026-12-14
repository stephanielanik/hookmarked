import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { ArrowLeft, ArrowRight, BookOpen, Bookmark, DatabaseBackup, FolderOpen, GalleryHorizontal, Hash, Home, LibraryBig, Menu, Plus, Search, Shuffle, X } from 'lucide-react'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/fraunces'
import './style.css'
import { Dashboard, ProjectCard, sortRecent } from './dashboard'
import { materialLabel, MaterialEditor, PatternEditor, ProjectEditor, StitchEditor } from './editors'
import { BackupPanel, Randomizer } from './extras'
import { newMaterial, newPattern, newProject, newStitch, statuses, type Asset, type Pattern, type Project, type Snapshot } from './model'
import { PatternView, ProjectView, tabs, type Tab } from './project'
import { createRepository, openRepository } from './repository'
import { StitchLibrary } from './stitch-library'
import { followRelatedStitch, readStitchHistory } from './stitch-history'
import { remainingSkeins, yarnAssignments } from './yarn'
import { base, Modal, Photos, Select } from './ui'

const repository = createRepository(openRepository())
const nav = [
  { key: 'home', name: 'Home', icon: Home }, { key: 'projects', name: 'My Projects', icon: FolderOpen },
  { key: 'patterns', name: 'Patterns', icon: BookOpen }, { key: 'stitches', name: 'Stitch Library', icon: LibraryBig },
  { key: 'materials', name: 'Yarn & Hooks', icon: Bookmark }, { key: 'finished', name: 'Finished Gallery', icon: GalleryHorizontal },
] as const
type Page = typeof nav[number]['key']
type Location = { page: Page; id?: string; tab?: Tab; stitchHistory?: ReturnType<typeof readStitchHistory> }
function getLocation(): Location {
  const [key, id, tab] = window.location.hash.slice(1).split('/')
  return { page: nav.find(item => item.key === key)?.key ?? 'home', id, stitchHistory: key === 'stitches' ? readStitchHistory(window.history.state, id) : undefined, tab: tabs.find(item => encodeURIComponent(item) === tab) }
}

function App() {
  const [snapshot, setSnapshot] = useState<Snapshot>()
  const [location, setLocation] = useState(getLocation)
  const [modal, setModal] = useState<{ title: string; content: ReactNode }>()
  const [menu, setMenu] = useState(false)
  const [error, setError] = useState('')
  const [nearQuota, setNearQuota] = useState(false)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('All statuses')
  const randomHistory = useRef(new Set<string>())
  const { needRefresh: [needsUpdate], offlineReady: [offlineReady], updateServiceWorker } = useRegisterSW()
  const reload = useCallback(async () => {
    setSnapshot(await repository.read())
    const estimate = await navigator.storage?.estimate?.().catch(() => undefined)
    setNearQuota(Boolean(estimate?.quota && (estimate.usage ?? 0) / estimate.quota >= .8))
  }, [])
  useEffect(() => { void reload().catch(error => setError('Could not open project storage. ' + error.message)) }, [reload])
  useEffect(() => {
    const changed = () => { setLocation(getLocation()); setQuery(''); setMenu(false) }
    window.addEventListener('hashchange', changed)
    window.addEventListener('popstate', changed)
    return () => {
      window.removeEventListener('hashchange', changed)
      window.removeEventListener('popstate', changed)
    }
  }, [])
  function go(page: Page, id?: string, tab?: Tab) {
    if (page !== location.page || id !== location.id) window.scrollTo(0, 0)
    setMenu(false)
    setModal(undefined)
    window.location.hash = [page, id, tab && encodeURIComponent(tab)].filter(Boolean).join('/')
  }
  function show(title: string, content: ReactNode) { setMenu(false); setModal({ title, content }) }
  const close = () => setModal(undefined)
  async function saveProject(project: Project, assets?: Asset[]) { await repository.save('projects', project, assets); await reload(); close() }
  async function savePattern(pattern: Pattern, assets?: Asset[]) { await repository.save('patterns', pattern, assets); await reload(); close() }
  function editProject(project = newProject()) {
    if (!snapshot) return
    show(project.name ? 'Edit project' : 'New project', <ProjectEditor project={project} snapshot={snapshot} save={async (value, assets, attachment) => {
      if (!value.name) throw new Error('Enter a project name.')
      if (attachment) {
        await repository.createProjectWithPattern(value, attachment.pattern, assets, attachment.assets)
        await reload()
        close()
      } else await saveProject(value, assets)
      if (!project.name) go('projects', value.id)
    }}/>)
  }
  function editPattern(pattern = newPattern()) {
    show(pattern.name ? 'Edit pattern' : 'Add pattern', <PatternEditor pattern={pattern} save={async (value, assets) => {
      await savePattern(value, assets)
      go('patterns', value.id)
    }}/>)
  }
  const resume = (project: Project) => go('projects', project.id)
  const showPick = () => snapshot && show('Pick my project', <Randomizer projects={snapshot.projects} repository={repository} history={randomHistory.current} resume={resume}/>)
  function showCounters() {
    if (!snapshot) return
    const projects = sortRecent(snapshot.projects).filter(project => project.status !== 'Frogged / Abandoned')
    show('Quick counters', <div className="form-body">
      {!projects.length && <p>Add a project to start counting.</p>}
      {projects.map(project => <button className="list-row quick-project" key={project.id} onClick={() => go('projects', project.id, 'Counters')}><span><strong>{project.name}</strong><small>{project.counters.length + project.components.reduce((sum, item) => sum + item.counters.length, 0)} counters</small></span><ArrowRight size={17}/></button>)}
    </div>)
  }
  const showBackup = () => show('Backup & storage', <BackupPanel repository={repository} reload={reload}/>)
  const project = snapshot?.projects.find(item => item.id === location.id)
  const pattern = snapshot?.patterns.find(item => item.id === location.id)
  const matches = (...values: string[]) => values.some(value => value.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
  const search = (placeholder: string) => <label className="search"><Search size={18}/><input aria-label={placeholder} placeholder={placeholder} value={query} onChange={event => setQuery(event.target.value)}/></label>
  function editStitch(stitch = newStitch()) {
    show(stitch.name ? 'Edit stitch' : 'Add stitch', <StitchEditor stitch={stitch} library={snapshot?.stitches}
      linkedProjects={snapshot?.projects.filter(project => project.stitches.includes(stitch.id)).length}
      onMatch={existing => go('stitches', existing.id)}
      onDelete={stitch.name && !stitch.id.startsWith('reference-') ? async () => {
        await repository.deleteCustomStitch(stitch.id); await reload(); go('stitches')
      } : undefined} save={async (value, assets) => { await repository.save('stitches', value, assets); await reload(); close() }}/>)
  }
  function editMaterial(material: ReturnType<typeof newMaterial>) {
    show('Save ' + material.kind.toLowerCase(), <MaterialEditor material={material} save={async (value, assets) => { await repository.save('materials', value, assets); await reload(); close() }}/>)
  }
  function pageHead(title: string, description: string, action?: ReactNode) {
    return <header className="page-head"><div><h1>{title}</h1><p>{description}</p></div>{action}</header>
  }
  let content: ReactNode
  if (!snapshot) content = <p role="status">Opening your crochet journal…</p>
  else if (location.page === 'home') content = <Dashboard projects={snapshot.projects} repository={repository} resume={resume} counters={showCounters} pick={showPick} add={() => editProject()} all={() => go('projects')} finished={() => go('finished')}/>
  else if (location.page === 'projects' && project) content = <ProjectView key={project.id} project={project} tab={location.tab ?? 'Overview'} snapshot={snapshot} repository={repository} setTab={tab => go('projects', project.id, tab)} save={saveProject} saveMaterials={async (component, materials) => { await repository.setCurrentMaterials(project.id, component, materials); await reload(); close() }} savePattern={savePattern} show={show} finishEdit={async () => { await reload(); close() }}
    count={(component, counter, action) => { void repository.count(project.id, component, counter, action).then(reload).catch(error => setError(error.message)) }}
    edit={() => editProject(project)} remove={() => {
      if (confirm('Delete “' + project.name + '” and its checkpoints, counters, and photos?')) {
        void repository.remove('projects', project.id).then(reload).then(() => go('projects')).catch(error => setError(error.message))
      }
    }} back={() => go('projects')} associatePattern={() => show('Link a pattern', <div className="form-body">
      {snapshot.patterns.map(pattern => <button className="list-row quick-project" key={pattern.id} onClick={() => void saveProject({ ...project, patternId: pattern.id }).catch(error => setError(error.message))}>{pattern.name}<ArrowRight size={17}/></button>)}
      {project.patternId && <button className="secondary" onClick={() => void saveProject({ ...project, patternId: '' }).catch(error => setError(error.message))}>Unlink pattern</button>}
      {!snapshot.patterns.length && <p>Add a pattern to your library before linking it.</p>}
      <button className="text-button" onClick={() => go('patterns')}>Open pattern library <ArrowRight size={17}/></button>
    </div>)}/>
  else if (location.page === 'projects' || location.page === 'finished') {
    const finished = location.page === 'finished'
    const projects = sortRecent(snapshot.projects).filter(project =>
      (finished ? project.status === 'Finished' : status === 'All statuses' || project.status === status)
      && matches(project.name, project.type, project.description))
    content = <>{pageHead(finished ? 'Finished Gallery' : 'My Projects', finished ? 'A gallery of the things you’ve made.' : 'Every project, from first chain to final stitch.', !finished && <button className="primary" onClick={() => editProject()}><Plus size={18}/> New project</button>)}
      <div className="filters">{search('Search projects')}{!finished && <Select label="Status" value={status} values={['All statuses', ...statuses]} change={setStatus}/>}</div>
      {projects.length ? <div className="project-grid">{projects.map(project => <ProjectCard key={project.id} project={project} repository={repository} open={() => resume(project)}/>)}</div> : <section className="empty"><FolderOpen/><h2>No matching projects</h2>{!finished && !snapshot.projects.length && <button className="secondary" onClick={() => {
        void repository.loadSampleProjects().then(reload).catch(failure => setError(String(failure)))
      }}>Load sample projects</button>}</section>}
    </>
  } else if (location.page === 'patterns') {
    content = pattern ? <>
      <button className="text-button back" onClick={() => go('patterns')}><ArrowLeft size={17}/> Pattern library</button>
      {pageHead('Pattern reader', 'Your saved pattern and reading notes.', <button className="secondary" onClick={() => editPattern(pattern)}>Edit pattern</button>)}
      <PatternView key={pattern.id + pattern.fileId} pattern={pattern} repository={repository} save={savePattern} show={show}/>
    </> : <>{pageHead('Patterns', 'Your PDFs, saved websites, and printed patterns.', <button className="primary" onClick={() => editPattern()}><Plus size={18}/> Add pattern</button>)}
      <div className="filters">{search('Search patterns')}</div><section className="panel">
      {!snapshot.patterns.length && <p className="muted">Add a pattern to keep its pages, bookmarks, and notes together.</p>}
      {snapshot.patterns.filter(item => matches(item.name, item.designer, item.type)).map(item => <button className="list-row quick-project" key={item.id} onClick={() => go('patterns', item.id)}><span><strong>{item.name}</strong><small>{item.type}{item.designer && ' · ' + item.designer}</small></span><ArrowRight size={18}/></button>)}</section>
    </>
  } else if (location.page === 'stitches') {
    content = <StitchLibrary stitches={snapshot.stitches} selectedId={location.id} repository={repository}
      open={id => go('stitches', id)} historyEntry={location.stitchHistory}
      openRelated={(origin, target) => {
        followRelatedStitch(window.history, origin, target, window.scrollY)
        setLocation(getLocation())
      }} back={() => window.history.back()} edit={editStitch} add={() => editStitch()} reload={reload}/>
  } else {
    content = <>{pageHead('Yarn & Hooks', 'Keep track of the materials you have and use.', <div className="button-row"><button className="primary" onClick={() => editMaterial(newMaterial('Yarn'))}><Plus size={18}/> Add yarn</button><button className="secondary" onClick={() => editMaterial(newMaterial('Hook'))}><Plus size={18}/> Add hook</button></div>)}
      <div className="filters">{search('Search inventory')}</div>
      <div className="library-grid">{(['Yarn', 'Hook'] as const).map(kind => <section className="panel" key={kind}><h2>{kind === 'Hook' ? 'Hooks' : 'Yarn'}</h2>
        {snapshot.materials.filter(item => item.kind === kind && matches(materialLabel(item), item.fiber, item.letter)).map(item => <article className="list-row inventory-row" key={item.id}><div><h3>{materialLabel(item)}</h3><p>{(kind === 'Yarn' ? [item.fiber, item.weight, item.colorNumber && 'Color ' + item.colorNumber, item.dyeLot && 'Lot ' + item.dyeLot, item.length] : [item.letter, item.material]).filter(Boolean).join(' · ')}</p>{item.notes && <p className="preserve">{item.notes}</p>}{kind === 'Yarn' && <YarnUsage yarn={item} projects={snapshot.projects} open={resume} adjust={async amount => {
          try { await repository.adjustYarn(item.id, amount); await reload() }
          catch (failure) { setError(failure instanceof Error ? failure.message : 'Unable to update skeins.') }
        }}/>}<Photos ids={item.photos} repository={repository}/></div><button className="text-button" onClick={() => editMaterial(item)}>Edit</button></article>)}
        {!snapshot.materials.some(item => item.kind === kind) && <p className="muted">No {kind === 'Hook' ? 'hooks' : 'yarn'} saved yet.</p>}</section>)}</div>
    </>
  }
  return <div className="app-shell">
    <header className="mobile-header"><button className="brand" onClick={() => go('home')}><img src={base + 'icon.svg'} alt=""/>hookmarked<span>.</span></button><button className="icon-button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Navigation menu">{menu ? <X/> : <Menu/>}</button></header>
    {menu && <button className="nav-scrim" onClick={() => setMenu(false)} aria-label="Close navigation"/>}
    <aside className={'sidebar ' + (menu ? 'visible' : '')}>
      <button className="brand desktop-brand" onClick={() => go('home')}><img src={base + 'icon.svg'} alt=""/><span><strong>hookmarked<span>.</span></strong><small>Right where you left off.</small></span></button>
      <nav aria-label="Main navigation">{nav.map(({ key, name, icon: Icon }) => <button key={key} aria-current={location.page === key ? 'page' : undefined} onClick={() => go(key)}><Icon size={19}/>{name}</button>)}</nav>
      <div className="sidebar-actions"><button onClick={showPick}><Shuffle size={18}/> Pick my project</button><button onClick={showCounters}><Hash size={18}/> Quick counters</button></div>
      <div className="sidebar-footer"><button onClick={showBackup}><DatabaseBackup size={19}/> Backup & storage</button><p><span/>{offlineReady ? 'Ready offline' : 'Stored on this device'}</p></div>
    </aside>
    <main id="main"><div className="main-inner">{error && <div className="notice error" role="alert">{error} <button className="text-button" onClick={() => setError('')}>Dismiss</button></div>}{nearQuota && <div className="notice" role="status">Device storage is approaching capacity. <button className="text-button" onClick={showBackup}>Export a backup</button></div>}{needsUpdate && <div className="notice">A new version is ready. Save your open edits first. <button className="text-button" onClick={() => void updateServiceWorker(true)}>Update app</button></div>}{content}</div></main>
    <nav className="bottom-nav" aria-label="Quick navigation"><button aria-current={location.page === 'home' ? 'page' : undefined} onClick={() => go('home')}><Home size={21}/>Home</button><button aria-current={location.page === 'projects' ? 'page' : undefined} onClick={() => go('projects')}><FolderOpen size={21}/>Projects</button><button onClick={showCounters}><Hash size={22}/>Counters</button><button onClick={showPick}><Shuffle size={21}/>Pick</button></nav>
    {modal && <Modal title={modal.title} close={close}>{modal.content}</Modal>}
  </div>
}
function YarnUsage({ yarn, projects, open, adjust }: {
  yarn: Snapshot['materials'][number]; projects: Project[]; open: (project: Project) => void
  adjust: (amount: number | 'undo') => Promise<void>
}) {
  const assignments = yarnAssignments(projects, yarn.id)
  const quantity = remainingSkeins(yarn)
  return <div className="yarn-usage">
    <p aria-live="polite"><strong>{quantity}</strong> skeins remaining{yarn.purchasedSkeins !== undefined && ' · Purchased ' + yarn.purchasedSkeins}</p>
    <div className="button-row">
      <button className="secondary" disabled={!quantity} onClick={() => void adjust(-1)}>−1 skein</button>
      <button className="secondary" disabled={!quantity} onClick={() => void adjust(-0.5)}>−½ skein</button>
      <button className="secondary" onClick={() => void adjust(1)}>+1 skein</button>
      <button className="text-button" disabled={yarn.previousSkeins === undefined} onClick={() => void adjust('undo')}>Undo</button>
    </div>
    {assignments.length ? <ul>{assignments.map(({ project, locations }) => <li key={project.id}>
      <button className="text-button" onClick={() => open(project)}>{project.name}</button> <small>{locations.join(', ')}</small>
    </li>)}</ul> : <p className="muted">Unassigned</p>}
  </div>
}

createRoot(document.getElementById('root')!).render(<App/>)
