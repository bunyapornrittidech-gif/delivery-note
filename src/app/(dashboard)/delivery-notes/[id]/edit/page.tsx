"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { useRouter, useParams } from "next/navigation"
import { Shell } from "@/components/layout/shell"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import {
  loadDeliveryNote,
  saveDeliveryNote as localSave,
} from "@/lib/delivery-note-store"
import {
  lookupPieceMark as localLookup,
  loadProjects,
} from "@/lib/master-data-store"
import { BarcodeScanner } from "@/components/scanner/barcode-scanner"
import type { DeliveryNote, DeliveryItem, DeliveryItemInput, ProjectMaster, Project } from "@/types"

export default function EditDeliveryNotePage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [projects, setProjects] = useState<Project[]>([])
  const [selectedJobNo, setSelectedJobNo] = useState("")

  const [header, setHeader] = useState({
    dn_number: "",
    delivery_date: "",
    vehicle_reg: "",
    driver_name: "",
    ref_no: "",
    job_no: "",
    project_name: "",
    customer_name: "",
    contract_no: "",
    remarks: "",
    sender_name: "",
    sender_dept: "",
    prepared_by: "",
    checked_by: "",
    approved_by: "",
  })

  const [items, setItems] = useState<DeliveryItemInput[]>([])
  const [pieceMarkInput, setPieceMarkInput] = useState("")
  const [qtyInput, setQtyInput] = useState("")
  const [lookupResult, setLookupResult] = useState<ProjectMaster | null>(null)
  const [lookupError, setLookupError] = useState("")
  const [scanning, setScanning] = useState(false)
  const [existingNote, setExistingNote] = useState<DeliveryNote | null>(null)
  const itemsTableRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setProjects(loadProjects())
    const data = loadDeliveryNote(id)
    if (!data) {
      toast.error("Delivery note not found")
      router.push("/delivery-notes")
      return
    }
    if (data.note.status !== "Draft") {
      toast.error("Only Draft delivery notes can be edited")
      router.push(`/delivery-notes/${id}`)
      return
    }

    const { note, items: loadedItems } = data
    setExistingNote(note)
    setHeader({
      dn_number: note.dn_number,
      delivery_date: note.delivery_date,
      vehicle_reg: note.vehicle_reg || "",
      driver_name: note.driver_name || "",
      ref_no: note.ref_no || "",
      job_no: note.job_no || "",
      project_name: note.project_name || "",
      customer_name: note.customer_name || "",
      contract_no: note.contract_no || "",
      remarks: note.remarks || "",
      sender_name: note.sender_name || "",
      sender_dept: note.sender_dept || "",
      prepared_by: note.prepared_by || "",
      checked_by: note.checked_by || "",
      approved_by: note.approved_by || "",
    })
    setSelectedJobNo(note.job_no || "")
    setItems(
      loadedItems.map((i: DeliveryItem) => ({
        piece_mark: i.piece_mark,
        description: i.description,
        quantity: i.quantity,
        unit: i.unit,
        weight_at_time: i.weight_at_time,
      })),
    )
    setLoading(false)
  }, [id, router])

  function updateHeader(field: string, value: string) {
    setHeader((prev) => ({ ...prev, [field]: value }))
  }

  function handleJobNoChange(jobNo: string) {
    setSelectedJobNo(jobNo)
    setPieceMarkInput("")
    setQtyInput("")
    setLookupResult(null)
    setLookupError("")

    const project = projects.find(
      (p) => p.job_no.toLowerCase() === jobNo.toLowerCase(),
    )

    setHeader((prev) => ({
      ...prev,
      job_no: jobNo,
      project_name: project?.project_name ?? "",
      customer_name: project?.customer_name ?? "",
      contract_no: project?.contract_no ?? "",
    }))
  }

  const lookupPieceMark = useCallback(
    async (pm: string) => {
      if (!pm.trim()) {
        setLookupResult(null)
        setLookupError("")
        return
      }

      if (selectedJobNo) {
        try {
          const { createClient } = await import("@/lib/supabase/client")
          const supabase = createClient()
          const { data, error } = await supabase
            .from("projects_master")
            .select("*")
            .eq("piece_mark", pm.trim())
            .eq("job_no", selectedJobNo)
            .single()

          if (!error && data) {
            setLookupResult(data)
            setLookupError("")
            return
          }
        } catch {
          // Supabase unavailable
        }
      }

      const local = localLookup(pm, selectedJobNo || undefined)
      if (local) {
        setLookupResult(local)
        setLookupError("")
      } else {
        setLookupResult(null)
        setLookupError(
          selectedJobNo
            ? `Piece Mark "${pm}" not found in Job ${selectedJobNo}`
            : `Piece Mark "${pm}" not found. Select a Job No. first.`,
        )
      }
    },
    [selectedJobNo],
  )

  function handlePieceMarkChange(value: string) {
    setPieceMarkInput(value)
    const timeout = setTimeout(() => lookupPieceMark(value), 300)
    return () => clearTimeout(timeout)
  }

  function handleAddItem() {
    if (!pieceMarkInput.trim()) {
      toast.error("Please enter a Piece Mark")
      return
    }
    if (!lookupResult) {
      toast.error("Piece Mark not found in master data")
      return
    }
    const qty = parseFloat(qtyInput)
    if (!qty || qty <= 0) {
      toast.error("Please enter a valid quantity")
      return
    }

    const newItem: DeliveryItemInput = {
      piece_mark: lookupResult.piece_mark,
      description: lookupResult.description,
      quantity: qty,
      unit: lookupResult.unit,
      weight_at_time: lookupResult.net_weight,
    }

    setItems((prev) => [...prev, newItem])
    setPieceMarkInput("")
    setQtyInput("")
    setLookupResult(null)
    setLookupError("")
    toast.success(`Added ${lookupResult.piece_mark}`)
  }

  function handleRemoveItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index))
  }

  const totalQty = items.reduce((sum, i) => sum + i.quantity, 0)
  const totalWeight = items.reduce(
    (sum, i) => sum + i.weight_at_time * i.quantity,
    0,
  )

  async function handleSave() {
    if (!header.dn_number || !header.delivery_date || !header.project_name || !header.customer_name) {
      toast.error("Please fill in required fields (DN Number, Date, Project Name, Customer Name)")
      return
    }
    if (items.length === 0) {
      toast.error("Please add at least one item")
      return
    }

    setSaving(true)

    const updatedNote: DeliveryNote = {
      ...(existingNote || {}),
      ...header,
      id,
      status: "Draft",
    }

    localSave(
      updatedNote,
      items.map((item, idx) => ({
        ...item,
        id: `item-${id}-${idx}`,
        dn_id: id,
      })),
    )

    try {
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()

      await supabase.from("delivery_notes").update(header).eq("id", id)
      await supabase.from("delivery_items").delete().eq("dn_id", id)
      await supabase.from("delivery_items").insert(
        items.map((item) => ({
          ...item,
          dn_id: id,
        })),
      )
    } catch {
      // Supabase unavailable
    }

    toast.success("Delivery note updated")
    router.push(`/delivery-notes/${id}`)
    setSaving(false)
  }

  if (loading) {
    return (
      <Shell>
        <div className="py-12 text-center text-gray-500">Loading...</div>
      </Shell>
    )
  }

  return (
    <Shell>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Edit Delivery Note
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {header.dn_number}
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => router.push(`/delivery-notes/${id}`)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Select Project (Job No.)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-w-md">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Job No. *
              </label>
              <select
                value={selectedJobNo}
                onChange={(e) => handleJobNoChange(e.target.value)}
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">-- Select Job No. --</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.job_no}>
                    {p.job_no} — {p.project_name}
                  </option>
                ))}
              </select>
              {selectedJobNo && (
                <p className="mt-2 text-sm text-gray-500">
                  Project:{" "}
                  <strong>
                    {projects.find((p) => p.job_no === selectedJobNo)?.project_name}
                  </strong>
                  {" | "}Customer:{" "}
                  <strong>
                    {projects.find((p) => p.job_no === selectedJobNo)?.customer_name || "-"}
                  </strong>
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Delivery Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Input
                label="Delivery Note No."
                value={header.dn_number}
                onChange={(e) => updateHeader("dn_number", e.target.value)}
              />
              <Input
                label="Delivery Date"
                type="date"
                value={header.delivery_date}
                onChange={(e) => updateHeader("delivery_date", e.target.value)}
              />
              <Input
                label="Vehicle Reg."
                value={header.vehicle_reg}
                onChange={(e) => updateHeader("vehicle_reg", e.target.value)}
                placeholder="ABC-1234"
              />
              <Input
                label="Driver Name"
                value={header.driver_name}
                onChange={(e) => updateHeader("driver_name", e.target.value)}
              />
              <Input
                label="Ref No."
                value={header.ref_no}
                onChange={(e) => updateHeader("ref_no", e.target.value)}
              />
              <Input
                label="JOB No."
                value={header.job_no}
                onChange={(e) => {
                  updateHeader("job_no", e.target.value)
                }}
                readOnly={!!selectedJobNo}
              />
              <Input
                label="Project Name *"
                value={header.project_name}
                onChange={(e) => updateHeader("project_name", e.target.value)}
                readOnly={!!selectedJobNo}
              />
              <Input
                label="Customer Name *"
                value={header.customer_name}
                onChange={(e) =>
                  updateHeader("customer_name", e.target.value)
                }
                readOnly={!!selectedJobNo}
              />
              <Input
                label="Contract No."
                value={header.contract_no}
                onChange={(e) => updateHeader("contract_no", e.target.value)}
                readOnly={!!selectedJobNo}
              />
              <Input
                label="Sender Name"
                value={header.sender_name}
                onChange={(e) => updateHeader("sender_name", e.target.value)}
              />
              <Input
                label="Department"
                value={header.sender_dept}
                onChange={(e) => updateHeader("sender_dept", e.target.value)}
              />
              <Textarea
                label="Remarks"
                value={header.remarks}
                onChange={(e) => updateHeader("remarks", e.target.value)}
                className="sm:col-span-2 lg:col-span-3"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Approval</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Prepared By"
                value={header.prepared_by}
                onChange={(e) => updateHeader("prepared_by", e.target.value)}
              />
              <Input
                label="Reviewed By"
                value={header.checked_by}
                onChange={(e) => updateHeader("checked_by", e.target.value)}
              />
              <Input
                label="Approved By"
                value={header.approved_by}
                onChange={(e) => updateHeader("approved_by", e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Items{items.length > 0 && ` (${items.length})`}</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setScanning(!scanning)}
              >
                {scanning ? "Close Scanner" : "Scan Barcode"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {scanning && (
              <div className="mb-4">
                <BarcodeScanner
                  onScan={(value) => {
                    const result = localLookup(value, selectedJobNo || undefined)
                    console.log("[Scanner] Decoded:", value, "Lookup:", result ? "FOUND" : "NOT FOUND")
                    if (result) {
                      setItems((prev) => {
                        const next = [
                          ...prev,
                          {
                            piece_mark: result.piece_mark,
                            description: result.description,
                            quantity: 1,
                            unit: result.unit,
                            weight_at_time: result.net_weight,
                          },
                        ]
                        console.log("[Scanner] Items count:", next.length)
                        return next
                      })
                      toast.success(`Scanned: ${result.piece_mark}`)
                      setTimeout(() => itemsTableRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 100)
                    } else {
                      toast.error(`Piece Mark "${value}" not found`)
                    }
                  }}
                  onClose={() => setScanning(false)}
                />
              </div>
            )}
            {!selectedJobNo && (
              <div className="mb-4 rounded-md bg-amber-50 p-3 text-sm text-amber-700">
                Select a Job No. above to enable Piece Mark lookup.
              </div>
            )}
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Input
                  label="Piece Mark No."
                  value={pieceMarkInput}
                  onChange={(e) => handlePieceMarkChange(e.target.value)}
                  placeholder="Type or scan piece mark"
                  readOnly={!selectedJobNo}
                />
                {lookupError && (
                  <p className="mt-1 text-xs text-red-600">{lookupError}</p>
                )}
                {lookupResult && (
                  <p className="mt-1 text-xs text-green-600">
                    Found: {lookupResult.description} |{" "}
                    {lookupResult.net_weight} kg | {lookupResult.unit}
                  </p>
                )}
              </div>
              <div className="w-32">
                <Input
                  label="Quantity"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={qtyInput}
                  onChange={(e) => setQtyInput(e.target.value)}
                  readOnly={!selectedJobNo}
                />
              </div>
              <Button
                onClick={handleAddItem}
                variant="secondary"
                disabled={!selectedJobNo}
              >
                Add Item
              </Button>
            </div>

            {items.length === 0 ? (
              <div className="py-8 text-center text-sm text-gray-500">
                No items added yet. Enter a Piece Mark and quantity above.
              </div>
            ) : (
              <div ref={itemsTableRef} className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-gray-200 bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left font-medium text-gray-600">
                        No.
                      </th>
                      <th className="px-4 py-2 text-left font-medium text-gray-600">
                        Piece Mark
                      </th>
                      <th className="px-4 py-2 text-left font-medium text-gray-600">
                        Description
                      </th>
                      <th className="px-4 py-2 text-right font-medium text-gray-600">
                        Qty
                      </th>
                      <th className="px-4 py-2 text-left font-medium text-gray-600">
                        Unit
                      </th>
                      <th className="px-4 py-2 text-right font-medium text-gray-600">
                        Net Weight (kg)
                      </th>
                      <th className="px-4 py-2"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="px-4 py-2 text-gray-600">{idx + 1}</td>
                        <td className="px-4 py-2 font-medium text-gray-900">
                          {item.piece_mark}
                        </td>
                        <td className="px-4 py-2 text-gray-600">
                          {item.description}
                        </td>
                        <td className="px-4 py-2 text-right text-gray-600">
                          {item.quantity}
                        </td>
                        <td className="px-4 py-2 text-gray-600">
                          {item.unit}
                        </td>
                        <td className="px-4 py-2 text-right text-gray-600">
                          {(item.weight_at_time * item.quantity).toFixed(2)}
                        </td>
                        <td className="px-4 py-2">
                          <button
                            onClick={() => handleRemoveItem(idx)}
                            className="text-red-500 hover:text-red-700"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
                      <td colSpan={3} className="px-4 py-2 text-right">
                        Total
                      </td>
                      <td className="px-4 py-2 text-right">{totalQty}</td>
                      <td></td>
                      <td className="px-4 py-2 text-right">
                        {totalWeight.toFixed(2)}
                      </td>
                      <td></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Shell>
  )
}
