import { ArrowDownRight, ArrowRight, ArrowUpRight, Bookmark, Clock3, Hash, Plus, Shuffle, Sparkles } from 'lucide-react'
import { resumeCheckpoint, type Project } from './model'
import type { Repository } from './repository'
import { dateLabel, ProjectImage, Status } from './ui'

export const sortRecent = (projects: Project[]) => [...projects].sort((a, b) => resumeCheckpoint(b).worked.localeCompare(resumeCheckpoint(a).worked))

export function ProjectCard({ project, repository, open }: { project: Project; repository: Repository; open: () => void }) {
  const { section, row, rowUnit = 'Row', hook, worked } = resumeCheckpoint(project)
  return <button className="project-card" onClick={open}>
    <div className="card-image"><ProjectImage project={project} repository={repository}/><Status status={project.status}/></div>
    <div className="card-body">
      <div className="card-title"><h3>{project.name}</h3><ArrowUpRight size={19}/></div>
      <p>{[section, row && rowUnit + ' ' + row, hook].filter(Boolean).join(' · ') || project.type || 'Open project'}</p>
      <div className="card-date"><Clock3 size={14}/> {dateLabel(project.completed || worked)}</div>
    </div>
  </button>
}

export function Dashboard({ projects, repository, resume, counters, pick, add, all, finished }: {
  projects: Project[]; repository: Repository; resume: (project: Project) => void; counters: () => void;
  pick: () => void; add: () => void; all: () => void; finished: () => void
}) {
  const recent = sortRecent(projects)
  const current = recent.find(project => project.status === 'In Progress') ?? recent.find(project => project.status === 'Hibernating')
  const others = recent.filter(project => project.id !== current?.id && ['In Progress', 'Hibernating', 'Planned'].includes(project.status))
  const completed = recent.filter(project => project.status === 'Finished')
  const checkpoint = current && resumeCheckpoint(current)
  return <>
    <header className="page-head dashboard-head">
      <div><p className="eyebrow"><Sparkles size={15}/> YOUR CROCHET JOURNAL</p><h1>Right where you left off<span className="period">.</span></h1><p>A little progress is still progress. Let’s pick up a stitch.</p></div>
      <button className="primary new-project" onClick={add}><Plus size={19}/> New project</button>
    </header>
    {current && checkpoint ? <section className="resume-feature" aria-label="Pick up where you left off">
      <div className="feature-content">
        <div className="feature-label"><Bookmark size={16}/> PICK UP WHERE YOU LEFT OFF</div>
        <Status status={current.status}/>
        <h2>{current.name}</h2>
        <p className="feature-meta"><span>{checkpoint.section || 'Project overview'}</span>{checkpoint.row && <span>{checkpoint.rowUnit ?? 'Row'} {checkpoint.row}</span>}{checkpoint.hook && <span>{checkpoint.hook} hook</span>}</p>
        <p className="feature-date"><Clock3 size={15}/> {checkpoint.worked ? 'Last worked ' + dateLabel(checkpoint.worked) : 'No work logged yet'}</p>
        <button className="copper" onClick={() => resume(current)}>Resume project <ArrowRight size={18}/></button>
      </div>
      <div className="feature-image"><ProjectImage project={current} repository={repository}/></div>
    </section> : <section className="empty feature-empty"><Bookmark/><h2>Start your crochet journal</h2><p>Add a project to save the stitch you’ll start with next time.</p><button className="primary" onClick={add}><Plus size={18}/> New project</button></section>}
    <div className="quick-grid">
      <button className="quick-card" onClick={pick}><span className="quick-icon peach"><Shuffle size={22}/></span><span><strong>Pick my project</strong><small>Let a little chance choose what’s next</small></span><ArrowUpRight size={19}/></button>
      <button className="quick-card" onClick={counters}><span className="quick-icon sage"><Hash size={24}/></span><span><strong>Quick counters</strong><small>Keep track of rows, rounds, and repeats</small></span><ArrowUpRight size={19}/></button>
    </div>
    <section className="dashboard-section">
      <div className="section-head"><h2>On the hook</h2><button className="text-button" onClick={all}>View all projects <ArrowRight size={17}/></button></div>
      {others.length ? <div className="project-grid home-grid">{others.slice(0, 3).map(project => <ProjectCard key={project.id} project={project} repository={repository} open={() => resume(project)}/>)}</div>
        : <p className="muted">Other active and waiting projects will appear here.</p>}
    </section>
    {completed.length > 0 && <section className="dashboard-section"><div className="section-head"><h2>Recently finished</h2><button className="text-button" onClick={finished}>Finished gallery <ArrowDownRight size={17}/></button></div><div className="project-grid">{completed.slice(0, 3).map(project => <ProjectCard key={project.id} project={project} repository={repository} open={() => resume(project)}/>)}</div></section>}
  </>
}
