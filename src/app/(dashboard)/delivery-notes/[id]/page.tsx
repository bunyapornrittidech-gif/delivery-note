"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { Shell } from "@/components/layout/shell"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { formatDate } from "@/lib/utils"
import { COMPANY_INFO } from "@/lib/constants"
import { generateDnPdf, downloadBlob } from "@/components/delivery-note/dn-pdf-export"
import { generateDnExcel, downloadExcel } from "@/components/delivery-note/dn-excel-export"
import {
  loadDeliveryNote,
  updateDeliveryNoteStatus,
  deleteDeliveryNote as localDelete,
} from "@/lib/delivery-note-store"
import type { DeliveryNote, DeliveryItem } from "@/types"

function statusToBadgeVariant(status: string) {
  switch (status) {
    case "Draft":
      return "draft" as const
    case "Checked":
      return "checked" as const
    case "Approved":
      return "approved" as const
    default:
      return "default" as const
  }
}

export default function DeliveryNoteDetailPage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string
  const [note, setNote] = useState<DeliveryNote | null>(null)
  const [items, setItems] = useState<DeliveryItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      let loaded = false
      try {
        const { createClient } = await import("@/lib/supabase/client")
        const supabase = createClient()

        const { data: dnData } = await supabase
          .from("delivery_notes")
          .select("*")
          .eq("id", id)
          .single()

        if (dnData) {
          setNote(dnData as DeliveryNote)

          const { data: itemsData } = await supabase
            .from("delivery_items")
            .select("*")
            .eq("dn_id", id)

          if (itemsData) {
            setItems(itemsData as DeliveryItem[])
          }
          loaded = true
        }
      } catch {
        // Supabase not configured
      }

      if (!loaded) {
        const local = loadDeliveryNote(id)
        if (local) {
          setNote(local.note)
          setItems(local.items)
        }
      }
      setLoading(false)
    }
    if (id) fetchData()
  }, [id])

  async function handleStatusChange(newStatus: "Checked" | "Approved") {
    if (!note) return
    try {
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()

      const updateData: Record<string, unknown> = { status: newStatus }
      if (newStatus === "Checked") updateData.checked_at = new Date().toISOString()
      if (newStatus === "Approved") updateData.approved_at = new Date().toISOString()

      const { error } = await supabase
        .from("delivery_notes")
        .update(updateData)
        .eq("id", note.id)

      if (!error) {
        updateDeliveryNoteStatus(note.id, newStatus)
        setNote({ ...note, status: newStatus })
        toast.success(`Marked as ${newStatus}`)
        return
      }
    } catch {
      // Supabase unavailable
    }

    const updated = updateDeliveryNoteStatus(note.id, newStatus)
    if (updated) {
      setNote(updated)
      toast.success(`Marked as ${newStatus} (saved locally)`)
    } else {
      toast.error("Failed to update status")
    }
  }

  async function handleDelete() {
    if (!note) return
    if (!confirm(`Delete ${note.dn_number}? This cannot be undone.`)) return

    try {
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()

      await supabase.from("delivery_items").delete().eq("dn_id", note.id)
      await supabase.from("delivery_notes").delete().eq("id", note.id)
    } catch {
      // Supabase unavailable
    }

    localDelete(note.id)
    toast.success("Delivery note deleted")
    router.push("/delivery-notes")
  }

  const totalQty = items.reduce((sum, i) => sum + i.quantity, 0)
  const totalNetWeight = items.reduce(
    (sum, i) => sum + i.weight_at_time,
    0,
  )
  const totalGrossWeight = items.reduce(
    (sum, i) => sum + i.weight_at_time * i.quantity,
    0,
  )

  if (loading) {
    return (
      <Shell>
        <div className="py-12 text-center text-gray-500">Loading...</div>
      </Shell>
    )
  }

  if (!note) {
    return (
      <Shell>
        <div className="py-12 text-center">
          <p className="text-gray-500">Delivery note not found.</p>
          <Button variant="outline" className="mt-4" onClick={() => router.push("/delivery-notes")}>
            Back to List
          </Button>
        </div>
      </Shell>
    )
  }

  return (
    <Shell>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between no-print">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900">{note.dn_number}</h1>
          <Badge variant={statusToBadgeVariant(note.status)}>
            {note.status}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          {note.status === "Draft" && (
            <Button variant="secondary" onClick={() => router.push(`/delivery-notes/${note.id}/edit`)}>
              Edit
            </Button>
          )}
          {note.status === "Draft" && (
            <Button onClick={() => handleStatusChange("Checked")}>
              Mark as Reviewed
            </Button>
          )}
          {note.status === "Checked" && (
            <Button onClick={() => handleStatusChange("Approved")}>
              Mark as Approved
            </Button>
          )}
          {note.status === "Draft" && (
            <Button variant="danger" onClick={handleDelete}>
              Delete
            </Button>
          )}
          <Button variant="outline" onClick={() => window.print()}>
            Print
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              if (!note) return
              try {
                const blob = await generateDnPdf(note, items)
                downloadBlob(blob, `${note.dn_number}.pdf`)
              } catch {
                toast.error("Failed to generate PDF")
              }
            }}
          >
            Export PDF
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              if (!note) return
              try {
                const wb = generateDnExcel(note, items)
                downloadExcel(wb, `${note.dn_number}.xlsx`)
              } catch {
                toast.error("Failed to generate Excel")
              }
            }}
          >
            Export Excel
          </Button>
          <Button variant="outline" onClick={() => router.push("/delivery-notes")}>
            Back
          </Button>
        </div>
      </div>

      {/* ===== Soecon Engineering Delivery Note Format ===== */}
      <div id="print-area">
        <div className="border border-black text-[11px] leading-tight" style={{ maxWidth: "210mm", margin: "0 auto" }}>

          {/* Row 0-5: Company Header + Right Meta */}
          <div className="grid grid-cols-12 border-b border-black">
            {/* Left: Company Info */}
            <div className="col-span-7 border-r border-black px-2 py-1">
              <div className="font-bold text-sm">{COMPANY_INFO.name}</div>
              <div>{COMPANY_INFO.address}</div>
              <div>{COMPANY_INFO.city}</div>
              <div>{COMPANY_INFO.tel}</div>
              <div>{COMPANY_INFO.fax}</div>
            </div>
            {/* Right: Meta */}
            <div className="col-span-5 px-2 py-1">
              <div className="grid grid-cols-2">
                <span className="font-medium">Date :</span>
                <span>{formatDate(note.delivery_date)}</span>
              </div>
              <div className="grid grid-cols-2">
                <span></span>
                <span className="text-right text-[10px] text-gray-500">1 OF 1</span>
              </div>
              <div className="grid grid-cols-2 border-t border-black">
                <span className="font-medium">Register No. :</span>
                <span>{note.vehicle_reg || ""}</span>
              </div>
              <div className="grid grid-cols-2 border-t border-black">
                <span className="font-medium">Driver Name :</span>
                <span>{note.driver_name || ""}</span>
              </div>
              <div className="grid grid-cols-2 border-t border-black">
                <span className="font-medium">Delivery Note No. :</span>
                <span className="font-bold">{note.dn_number}</span>
              </div>
            </div>
          </div>

          {/* Row 7-11: DELIVER TO + Right Ref/JOB */}
          <div className="grid grid-cols-12 border-b border-black">
            <div className="col-span-7 border-r border-black px-2 py-1">
              <div className="grid grid-cols-12 py-0.5">
                <span className="col-span-3 font-medium">DELIVER TO :</span>
                <span className="col-span-9">{note.customer_name}</span>
              </div>
              <div className="grid grid-cols-12 py-0.5">
                <span className="col-span-3 font-medium">CONTRACT NO :</span>
                <span className="col-span-9">{note.contract_no || ""}</span>
              </div>
              <div className="grid grid-cols-12 py-0.5">
                <span className="col-span-3 font-medium">Project Title :</span>
                <span className="col-span-9">{note.project_name}</span>
              </div>
            </div>
            <div className="col-span-5 px-2 py-1">
              <div className="grid grid-cols-2 py-0.5">
                <span className="font-medium">Reference No. :</span>
                <span>{note.ref_no || ""}</span>
              </div>
              <div className="grid grid-cols-2 py-0.5">
                <span className="font-medium">JOB NO. :</span>
                <span className="font-bold">{note.job_no || ""}</span>
              </div>
              {note.remarks && (
                <div className="grid grid-cols-2 py-0.5">
                  <span className="font-medium">Remarks :</span>
                  <span>{note.remarks}</span>
                </div>
              )}
            </div>
          </div>

          {/* Items Table */}
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-black">
                <th className="border-r border-black px-2 py-1 text-center font-medium w-8">Item No.</th>
                <th className="border-r border-black px-2 py-1 text-center font-medium" style={{ width: "18%" }}>Piece Mark No.</th>
                <th className="border-r border-black px-2 py-1 text-center font-medium" style={{ width: "30%" }}>Description</th>
                <th className="border-r border-black px-2 py-1 text-center font-medium w-12">Q&apos;ty</th>
                <th className="border-r border-black px-2 py-1 text-center font-medium w-12">Unit</th>
                <th className="border-r border-black px-2 py-1 text-center font-medium w-16">Packing Style</th>
                <th className="border-r border-black px-2 py-1 text-center font-medium w-16">Net Weight<br /><span className="font-normal text-[9px]">(Kgs.)</span></th>
                <th className="px-2 py-1 text-center font-medium w-16">Gross Weight<br /><span className="font-normal text-[9px]">(Kgs.)</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={item.id} className="border-b border-gray-300">
                  <td className="border-r border-black px-2 py-1 text-center">{idx + 1}</td>
                  <td className="border-r border-black px-2 py-1">{item.piece_mark}</td>
                  <td className="border-r border-black px-2 py-1">{item.description}</td>
                  <td className="border-r border-black px-2 py-1 text-right">{item.quantity}</td>
                  <td className="border-r border-black px-2 py-1 text-center">{item.unit}</td>
                  <td className="border-r border-black px-2 py-1 text-center"></td>
                  <td className="border-r border-black px-2 py-1 text-right">{item.weight_at_time.toFixed(2)}</td>
                  <td className="px-2 py-1 text-right">{(item.weight_at_time * item.quantity).toFixed(2)}</td>
                </tr>
              ))}
              {/* Empty rows to fill space (like the original) */}
              {Array.from({ length: Math.max(0, 18 - items.length) }).map((_, i) => (
                <tr key={`empty-${i}`} className="border-b border-gray-300">
                  <td className="border-r border-black px-2 py-1">&nbsp;</td>
                  <td className="border-r border-black px-2 py-1">&nbsp;</td>
                  <td className="border-r border-black px-2 py-1">&nbsp;</td>
                  <td className="border-r border-black px-2 py-1">&nbsp;</td>
                  <td className="border-r border-black px-2 py-1">&nbsp;</td>
                  <td className="border-r border-black px-2 py-1">&nbsp;</td>
                  <td className="border-r border-black px-2 py-1">&nbsp;</td>
                  <td className="px-2 py-1">&nbsp;</td>
                </tr>
              ))}
              {/* TOTAL row */}
              <tr className="border-t-2 border-black font-bold">
                <td className="border-r border-black px-2 py-1" colSpan={3}>TOTAL</td>
                <td className="border-r border-black px-2 py-1 text-right">{totalQty}</td>
                <td className="border-r border-black px-2 py-1"></td>
                <td className="border-r border-black px-2 py-1"></td>
                <td className="border-r border-black px-2 py-1 text-right">{totalNetWeight.toFixed(2)}</td>
                <td className="px-2 py-1 text-right">{totalGrossWeight.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>

          {/* Delivered By / Received By */}
          <div className="grid grid-cols-2 border-t border-black">
            <div className="border-r border-black px-2 py-1">
              <div className="grid grid-cols-4 gap-1 py-0.5">
                <span className="col-span-1 font-medium">Delivered By</span>
                <span className="col-span-1 text-center font-medium">Driver</span>
                <span className="col-span-1 text-center font-medium">Received By</span>
                <span className="col-span-1 text-center font-medium">Driver</span>
              </div>
              <div className="grid grid-cols-4 gap-1 py-0.5">
                <span className="col-span-1 font-medium">Signature :</span>
                <span className="col-span-1 border-b border-gray-400"></span>
                <span className="col-span-1 font-medium">Signature :</span>
                <span className="col-span-1 border-b border-gray-400"></span>
              </div>
              <div className="grid grid-cols-4 gap-1 py-0.5">
                <span className="col-span-1 font-medium">Name :</span>
                <span className="col-span-1 border-b border-gray-400">{note.sender_name || ""}</span>
                <span className="col-span-1 font-medium">Name :</span>
                <span className="col-span-1 border-b border-gray-400"></span>
              </div>
              <div className="grid grid-cols-4 gap-1 py-0.5">
                <span className="col-span-1 font-medium">Department :</span>
                <span className="col-span-1 border-b border-gray-400">{note.sender_dept || ""}</span>
                <span className="col-span-1 font-medium">Department :</span>
                <span className="col-span-1 border-b border-gray-400"></span>
              </div>
              <div className="grid grid-cols-4 gap-1 py-0.5">
                <span className="col-span-1 font-medium">Date :</span>
                <span className="col-span-1 border-b border-gray-400"></span>
                <span className="col-span-1 font-medium">Date :</span>
                <span className="col-span-1 border-b border-gray-400"></span>
              </div>
            </div>
            <div className="px-2 py-1">
              <div className="py-0.5 font-medium">Remarks :</div>
              <div className="py-0.5">{note.remarks || ""}</div>
            </div>
          </div>

          {/* Prepared by / Reviewed by / Approved by */}
          <div className="grid grid-cols-3 border-t border-black">
            {[
              { label: "Prepared by", name: note.prepared_by },
              { label: "Reviewed by", name: note.checked_by },
              { label: "Approved by", name: note.approved_by },
            ].map((sig, idx) => (
              <div
                key={sig.label}
                className={`px-2 py-1 ${idx < 2 ? "border-r border-black" : ""}`}
              >
                <div className="py-0.5">
                  <span className="font-medium">{sig.label}</span>
                  <span> : </span>
                  <span className="border-b border-gray-400 ml-1">{sig.name || ""}</span>
                </div>
                <div className="py-0.5">
                  <span className="font-medium">Date :</span>
                  <span className="border-b border-gray-400 ml-1"></span>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>
    </Shell>
  )
}
