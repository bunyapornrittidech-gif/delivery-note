import type { ProjectMaster, Project } from "@/types"

const MASTER_KEY = "dn_app_master_data"
const PROJECTS_KEY = "dn_app_projects"

export function saveMasterData(items: ProjectMaster[]): void {
  try {
    localStorage.setItem(MASTER_KEY, JSON.stringify(items))
  } catch {
    console.error("Failed to save master data to localStorage")
  }
}

export function loadMasterData(): ProjectMaster[] {
  try {
    const raw = localStorage.getItem(MASTER_KEY)
    if (!raw) return []
    const items = JSON.parse(raw) as (ProjectMaster & { project_id?: string })[]
    return items.map((item) => ({
      ...item,
      job_no: item.job_no ?? item.project_id ?? "",
    }))
  } catch {
    return []
  }
}

export function loadMasterDataByJob(jobNo: string): ProjectMaster[] {
  return loadMasterData().filter(
    (item) => (item.job_no ?? "").toLowerCase() === jobNo.toLowerCase(),
  )
}

export function lookupPieceMark(
  pieceMark: string,
  jobNo?: string,
): ProjectMaster | null {
  const items = loadMasterData()
  return (
    items.find((item) => {
      const pmMatch =
        item.piece_mark.toLowerCase() === pieceMark.trim().toLowerCase()
      if (!pmMatch) return false
      if (jobNo) {
        return (item.job_no ?? "").toLowerCase() === jobNo.toLowerCase()
      }
      return true
    }) ?? null
  )
}

export function clearMasterData(): void {
  localStorage.removeItem(MASTER_KEY)
}

export function saveProjects(projects: Project[]): void {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects))
  } catch {
    console.error("Failed to save projects to localStorage")
  }
}

export function loadProjects(): Project[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY)
    if (!raw) return []
    return JSON.parse(raw) as Project[]
  } catch {
    return []
  }
}

export function addProject(project: Project): void {
  const projects = loadProjects()
  const exists = projects.some(
    (p) => p.job_no.toLowerCase() === project.job_no.toLowerCase(),
  )
  if (!exists) {
    projects.push(project)
    saveProjects(projects)
  }
}

export function deleteProject(jobNo: string): void {
  const projects = loadProjects().filter(
    (p) => p.job_no.toLowerCase() !== jobNo.toLowerCase(),
  )
  saveProjects(projects)

  const items = loadMasterData().filter(
    (item) => (item.job_no ?? "").toLowerCase() !== jobNo.toLowerCase(),
  )
  saveMasterData(items)
}
