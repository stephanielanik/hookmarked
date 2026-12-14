import { useEffect, useState } from 'react'
import { ArrowRight, DatabaseBackup, Download, HardDrive, Shuffle } from 'lucide-react'
import { makeBackup, readBackup, restoreBackup } from './backup'
import { type Project } from './model'
import type { Repository } from './repository'
import { ProjectImage, Select, Status } from './ui'

const filters = ['In progress only', 'Include hibernating projects', 'Quick projects', 'Low-effort projects', 'Nearly finished', 'Any project'] as const
export function Randomizer({ projects, repository, history, resume }: {
  projects: Project[]; repository: Repository; history: Set<string>; resume: (project: Project) => void
}) {
  const [filter, setFilter] = useState<string>(filters[1])
  const [result, setResult] = useState<Project>()
  const [last, setLast] = useState(() => [...history].at(-1) ?? '')
  const eligible = projects.filter(project => {
    if (filter === filters[5]) return true
    if (filter === filters[0]) return project.status === 'In Progress'
    if (filter === filters[1]) return ['In Progress', 'Hibernating'].includes(project.status)
    if (!['Planned', 'In Progress', 'Hibernating'].includes(project.status)) return false
    if (filter === filters[2]) return project.quick
    if (filter === filters[3]) return project.easy
    return project.nearly
  })
  function pick() {
    let available = eligible.filter(project => !history.has(project.id))
    if (!available.length) {
      eligible.forEach(project => history.delete(project.id))
      available = eligible.length > 1 ? eligible.filter(project => project.id !== last) : eligible
    }
    const project = available[Math.floor(Math.random() * available.length)]
    if (!project) return
    history.add(project.id)
    setLast(project.id)
    setResult(project)
  }
  return <div className="form-body">
    <Select label="What are you in the mood for?" values={filters} value={filter} change={value => { setFilter(value); setResult(undefined) }}/>
    <button className="primary" disabled={!eligible.length} onClick={pick}><Shuffle size={18}/> {result ? 'Pick again' : 'Pick my project'}</button>
    {!eligible.length && <p className="muted">No projects match this filter.</p>}
    {result && <article className="random-result" aria-live="polite"><ProjectImage project={result} repository={repository}/><div><Status status={result.status}/><h2>{result.name}</h2><p>{[result.effort, result.time].filter(Boolean).join(' · ')}</p><button className="primary" onClick={() => resume(result)}>Resume project <ArrowRight size={17}/></button></div></article>}
  </div>
}

const megabytes = (bytes: number) => (bytes / 1024 ** 2).toLocaleString(undefined, { maximumFractionDigits: 1 }) + ' MB'
export function BackupPanel({ repository, reload }: { repository: Repository; reload: () => Promise<void> }) {
  const [storage, setStorage] = useState<{ files: number; usage?: number; quota?: number }>()
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<Awaited<ReturnType<typeof readBackup>>>()
  useEffect(() => {
    void Promise.all([repository.storageBytes(), navigator.storage?.estimate?.().catch(() => undefined)]).then(([files, estimate]) => {
      setStorage({ files, usage: estimate?.usage, quota: estimate?.quota })
    }).catch(() => {})
  }, [repository, status])
  const ratio = storage?.quota && storage.usage !== undefined ? storage.usage / storage.quota : 0
  async function run(operation: () => Promise<void>) {
    setBusy(true); setError(''); setStatus('')
    try { await operation() }
    catch (error) { setError(error instanceof Error ? error.message : 'The operation failed.') }
    finally { setBusy(false) }
  }
  return <div className="form-body">
    <p>Your projects and files are stored in this browser on this device. Hookmarked does not automatically sync between devices. Use a ZIP backup to move your journal or keep a separate copy.</p>
    <section className="notice"><strong><HardDrive size={18}/> Device storage</strong>
      <p>{storage ? megabytes(storage.files) + ' in stored PDFs and photos.' : 'Checking storage…'}</p>
      {storage?.quota && storage.usage !== undefined && <><progress aria-label="Estimated browser storage used" max={1} value={ratio}/><p>{megabytes(storage.usage)} of {megabytes(storage.quota)} estimated browser storage used.</p></>}
      {ratio >= .8 && <p role="alert">Browser storage is approaching capacity. Export a backup before importing more files.</p>}
    </section>
    <button className="primary" disabled={busy} onClick={() => void run(async () => {
      const file = await makeBackup(repository)
      const url = URL.createObjectURL(file)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'hookmarked-' + new Date().toISOString().slice(0, 10) + '.zip'
      document.body.append(anchor); anchor.click(); anchor.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
      setStatus('Backup downloaded.')
    })}><Download size={18}/> Export all data</button>
    <label className="field file-input">Choose a ZIP backup to restore<input type="file" accept=".zip,application/zip" disabled={busy} onChange={event => {
      const file = event.currentTarget.files?.[0]
      event.currentTarget.value = ''
      setPending(undefined)
      if (file) void run(async () => { setPending(await readBackup(file)) })
    }}/></label>
    {pending && <section className="notice"><p>{Object.values(pending.snapshot).reduce((sum, records) => sum + records.length, 0)} records and {pending.assets.length} files are ready to import. Existing records with matching IDs will be kept.</p><button className="primary" disabled={busy} onClick={() => void run(async () => {
      const result = await restoreBackup(repository, pending)
      await reload()
      setPending(undefined)
      setStatus(`Imported ${result.added}. Skipped ${result.duplicates} duplicates and ${result.conflicts} conflicting records.`)
    })}><DatabaseBackup size={18}/> Confirm restore</button></section>}
    {busy && <p role="status">Working…</p>}
    {status && <p role="status">{status}</p>}
    {error && <p role="alert" className="notice error">{error}</p>}
  </div>
}
