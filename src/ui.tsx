import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { uid, type Asset, type Project } from './model'
import type { Repository } from './repository'

export const base = import.meta.env.BASE_URL
export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => { dialog.current?.showModal() }, [])
  return <dialog ref={dialog} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); close() }}>
    <header className="modal-head"><h2 id={titleId}>{title}</h2><button aria-label="Close" className="icon-button" onClick={close}><X size={20}/></button></header>
    {children}
  </dialog>
}
export function Field({ label, value, change, type = 'text', required = false, step }: {
  label: string; value: string; change: (value: string) => void; type?: string; required?: boolean; step?: string
}) {
  return <label className="field">{label}{type === 'textarea'
    ? <textarea value={value} required={required} onChange={event => change(event.target.value)}/>
    : <input value={value} type={type} min={type === 'number' ? 0 : undefined} step={step} required={required} onChange={event => change(event.target.value)}/>}</label>
}
export function Select({ label, value, values, change }: {
  label: string; value: string; values: readonly (string | { value: string; label: string })[]; change: (value: string) => void
}) {
  return <label className="field">{label}<select aria-label={label} value={value} onChange={event => change(event.target.value)}>
    {values.map(item => typeof item === 'string' ? <option key={item}>{item}</option> : <option key={item.value} value={item.value}>{item.label}</option>)}
  </select></label>
}
export function Checks({ label, options, values, change }: {
  label: string; options: { id: string; name: string }[]; values: string[]; change: (values: string[]) => void
}) {
  if (!options.length) return null
  return <fieldset><legend>{label}</legend><div className="checkboxes">{options.map(option =>
    <label key={option.id}><input type="checkbox" checked={values.includes(option.id)} onChange={event =>
      change(event.target.checked ? [...values, option.id] : values.filter(id => id !== option.id))}/>{option.name}</label>)}</div></fieldset>
}
export function useAsset(repository: Repository, id = '') {
  const [entry, setEntry] = useState<{ id: string; url: string }>()
  useEffect(() => {
    let url = '', active = true
    if (id) void repository.asset(id).then(asset => {
      if (active && asset) { url = URL.createObjectURL(asset.data); setEntry({ id, url }) }
    }).catch(() => {})
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [id, repository])
  return entry?.id === id ? entry.url : undefined
}
export function ProjectImage({ project, repository, className = '' }: { project: Project; repository: Repository; className?: string }) {
  const uploaded = useAsset(repository, project.photos[0])
  const source = uploaded || (project.illustration ? base + project.illustration + '.webp' : '')
  return source ? <img src={source} alt={project.name} className={className}/> : <div className={'photo-placeholder ' + className}><ImagePlus size={26}/></div>
}
export function Photo({ id, repository, alt }: { id: string; repository: Repository; alt: string }) {
  const source = useAsset(repository, id)
  return source ? <img loading="lazy" src={source} alt={alt}/> : <div className="photo-placeholder"><ImagePlus size={24}/></div>
}
export function filesToAssets(files: FileList | null) {
  return Array.from(files ?? [], file => ({ id: uid(), name: file.name, type: file.type, data: file }))
}
export function Upload({ label, accept, multiple, change }: {
  label: string; accept: string; multiple?: boolean; change: (assets: Asset[]) => void
}) {
  return <label className="field file-input">{label}<input type="file" accept={accept} multiple={multiple} onChange={event => {
    change(filesToAssets(event.currentTarget.files))
    event.currentTarget.value = ''
  }}/></label>
}
export function Photos({ ids, repository }: { ids: string[]; repository: Repository }) {
  return ids.length > 0 && <div className="photo-grid">{ids.map((id, index) => <Photo key={id} id={id} repository={repository} alt={'Photo ' + (index + 1)}/>)}</div>
}
export function dateLabel(date: string) {
  if (!date) return 'No work logged'
  const value = new Date(date.length === 10 ? date + 'T12:00:00' : date)
  return Number.isNaN(value.valueOf()) ? date : value.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: value.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })
}
export function Status({ status }: { status: Project['status'] }) {
  return <span className={'status ' + status.toLowerCase().split(' ')[0]}><i/>{status}</span>
}
