import type { Material, Project } from './model'

export function remainingSkeins(yarn: Material) {
  if (yarn.remainingSkeins !== undefined) return yarn.remainingSkeins
  const quantity = Number(yarn.quantity)
  return Number.isFinite(quantity) && quantity > 0 ? quantity : 0
}

export function yarnAssignments(projects: Project[], yarnId: string) {
  return projects.flatMap(project => {
    const assigned = (work: Project | Project['components'][number]) =>
      work.materials.includes(yarnId) || work.checkpoint.currentMaterials?.yarnId === yarnId
    const locations = [...(assigned(project) ? ['Whole project'] : []),
      ...project.components.filter(assigned).map(component => component.name)]
    return locations.length ? [{ project, locations }] : []
  })
}
