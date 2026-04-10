"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import { Shell } from "@/components/layout/shell"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Modal } from "@/components/ui/modal"
import { toast } from "sonner"
import type { ProjectMaster, Project } from "@/types"
import {
  saveMasterData,
  loadMasterData,
  loadProjects,
  addProject,
  deleteProject as removeProject,
} from "@/lib/master-data-store"

export default function MasterDataPage() {
  const [items, setItems] = useState<ProjectMaster[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [selectedJobNo, setSelectedJobNo] = useState("")
  const [uploading, setUploading] = useState(false)
  const [search, setSearch] = useState("")
  const [showAddProject, setShowAddProject] = useState(false)
  const [newProject, setNewProject] = useState({
    job_no: "",
    project_name: "",
    customer_name: "",
    contract_no: "",
  })
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setProjects(loadProjects())
    setItems(loadMasterData())
  }, [])

  const handleAddProject = () => {
    if (!newProject.job_no.trim() || !newProject.project_name.trim()) {
      toast.error("Job No. and Project Name are required")
      return
    }

    const project: Project = {
      id: crypto.randomUUID(),
      job_no: newProject.job_no.trim(),
      project_name: newProject.project_name.trim(),
      customer_name: newProject.customer_name.trim(),
      contract_no: newProject.contract_no.trim(),
    }

    addProject(project)
    setProjects(loadProjects())
    setSelectedJobNo(project.job_no)
    setShowAddProject(false)
    setNewProject({ job_no: "", project_name: "", customer_name: "", contract_no: "" })
    toast.success(`Project "${project.job_no}" created`)
  }

  const handleDeleteProject = () => {
    if (!selectedJobNo) return
    if (!confirm(`Delete project "${selectedJobNo}" and all its master data?`)) return
    removeProject(selectedJobNo)
    setProjects(loadProjects())
    setItems(loadMasterData())
    setSelectedJobNo("")
    toast.success("Project deleted")
  }

  const handleFileUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      if (!selectedJobNo) {
        toast.error("Please select a Job No. before uploading")
        return
      }

      const validTypes = [
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-excel",
      ]
      if (!validTypes.includes(file.type) && !file.name.match(/\.xlsx?$/i)) {
        toast.error("Please upload an Excel file (.xlsx or .xls)")
        return
      }

      setUploading(true)
      try {
        const XLSX = await import("xlsx")
        const arrayBuffer = await file.arrayBuffer()
        const workbook = XLSX.read(arrayBuffer)
        const sheetName = workbook.SheetNames[0]
        const sheet = workbook.Sheets[sheetName]
        const rawRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 })

        if (rawRows.length <= 4) {
          toast.error("The uploaded file has no data rows")
          return
        }

        const dataRows = rawRows.slice(4)

        const parsed: ProjectMaster[] = dataRows
          .filter((row) => row[1])
          .map((row, i) => ({
            id: `temp-${Date.now()}-${i}`,
            piece_mark: String(row[1]).trim(),
            description: String(row[3] ?? "").trim(),
            total_qty: Number(row[4]) || 0,
            unit: "pcs",
            net_weight: Number(row[5]) || 0,
            job_no: selectedJobNo,
          }))
          .filter((item) => item.piece_mark.length > 0)

        if (parsed.length === 0) {
          toast.error("No valid data found. Expected Piece Mark in column B.")
          return
        }

        try {
          const { createClient } = await import("@/lib/supabase/client")
          const supabase = createClient()

          const { error } = await supabase.from("projects_master").upsert(
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            parsed.map(({ id: _, ...item }) => item),
            { onConflict: "piece_mark" },
          )

          if (error) {
            toast.error("Failed to save to database. Data loaded locally.")
            console.error(error)
          } else {
            toast.success(`Loaded ${parsed.length} items for ${selectedJobNo}`)
          }
        } catch {
          toast.success(`Parsed ${parsed.length} items for ${selectedJobNo} (saved locally)`)
        }

        const existing = loadMasterData().filter(
          (item) => (item.job_no ?? "").toLowerCase() !== selectedJobNo.toLowerCase(),
        )
        const allItems = [...existing, ...parsed]
        setItems(allItems)
        saveMasterData(allItems)
      } catch (err) {
        console.error(err)
        toast.error("Failed to parse Excel file")
      } finally {
        setUploading(false)
        e.target.value = ""
      }
    },
    [selectedJobNo],
  )

  const filteredByJob = selectedJobNo
    ? items.filter(
        (item) => (item.job_no ?? "").toLowerCase() === selectedJobNo.toLowerCase(),
      )
    : items

  const filtered = filteredByJob.filter(
    (item) =>
      item.piece_mark.toLowerCase().includes(search.toLowerCase()) ||
      item.description.toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <Shell>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Master Data</h1>
          <p className="mt-1 text-sm text-gray-500">
            Upload and manage project master data by Job No.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowAddProject(true)}>
            Add Project
          </Button>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileUpload}
              className="hidden"
              disabled={uploading || !selectedJobNo}
            />
            <Button
              disabled={uploading || !selectedJobNo}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? "Uploading..." : "Upload Excel"}
            </Button>
          </div>
        </div>
      </div>

      {/* Project Selector */}
      <Card className="mb-6">
        <CardContent>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Select Job No.
              </label>
              <select
                value={selectedJobNo}
                onChange={(e) => setSelectedJobNo(e.target.value)}
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">-- All Projects --</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.job_no}>
                    {p.job_no} — {p.project_name}
                  </option>
                ))}
              </select>
            </div>
            {selectedJobNo && (
              <Button variant="danger" size="sm" onClick={handleDeleteProject}>
                Delete Project
              </Button>
            )}
            {selectedJobNo && (
              <div className="text-sm text-gray-500">
                {(() => {
                  const proj = projects.find(
                    (p) => p.job_no === selectedJobNo,
                  )
                  if (!proj) return null
                  return (
                    <span>
                      <strong>{proj.project_name}</strong>
                      {proj.customer_name ? ` | ${proj.customer_name}` : ""}
                    </span>
                  )
                })()}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Master Data Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>
              {selectedJobNo ? `${selectedJobNo} — Items` : "All Items"} (
              {filtered.length})
            </CardTitle>
            <Input
              placeholder="Search piece mark or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-xs"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-gray-500">
              {projects.length === 0
                ? 'No projects yet. Click "Add Project" to create one.'
                : selectedJobNo
                  ? "No data for this job. Upload an Excel file."
                  : "Select a Job No. or upload data."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    {!selectedJobNo && (
                      <th className="px-6 py-3 text-left font-medium text-gray-600">
                        Job No.
                      </th>
                    )}
                    <th className="px-6 py-3 text-left font-medium text-gray-600">
                      Piece Mark
                    </th>
                    <th className="px-6 py-3 text-left font-medium text-gray-600">
                      Description
                    </th>
                    <th className="px-6 py-3 text-right font-medium text-gray-600">
                      Total Qty
                    </th>
                    <th className="px-6 py-3 text-left font-medium text-gray-600">
                      Unit
                    </th>
                    <th className="px-6 py-3 text-right font-medium text-gray-600">
                      Net Weight (kg)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      {!selectedJobNo && (
                        <td className="px-6 py-3 text-gray-500">
                          {item.job_no}
                        </td>
                      )}
                      <td className="px-6 py-3 font-medium text-gray-900">
                        {item.piece_mark}
                      </td>
                      <td className="px-6 py-3 text-gray-600">
                        {item.description}
                      </td>
                      <td className="px-6 py-3 text-right text-gray-600">
                        {item.total_qty}
                      </td>
                      <td className="px-6 py-3 text-gray-600">{item.unit}</td>
                      <td className="px-6 py-3 text-right text-gray-600">
                        {item.net_weight}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Project Modal */}
      <Modal
        isOpen={showAddProject}
        onClose={() => setShowAddProject(false)}
        title="Add New Project"
      >
        <div className="space-y-4">
          <Input
            label="Job No. *"
            value={newProject.job_no}
            onChange={(e) =>
              setNewProject((p) => ({ ...p, job_no: e.target.value }))
            }
            placeholder="e.g. JOB-2301"
          />
          <Input
            label="Project Name *"
            value={newProject.project_name}
            onChange={(e) =>
              setNewProject((p) => ({ ...p, project_name: e.target.value }))
            }
            placeholder="e.g. PTT Chemical Plant Extension"
          />
          <Input
            label="Customer Name"
            value={newProject.customer_name}
            onChange={(e) =>
              setNewProject((p) => ({ ...p, customer_name: e.target.value }))
            }
          />
          <Input
            label="Contract No."
            value={newProject.contract_no}
            onChange={(e) =>
              setNewProject((p) => ({ ...p, contract_no: e.target.value }))
            }
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setShowAddProject(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleAddProject}>Create Project</Button>
          </div>
        </div>
      </Modal>
    </Shell>
  )
}
