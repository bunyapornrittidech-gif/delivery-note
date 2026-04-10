"use client"

import { useState, useEffect } from "react"
import { Shell } from "@/components/layout/shell"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { formatDate } from "@/lib/utils"
import { loadAllDeliveryNotes } from "@/lib/delivery-note-store"
import type { DeliveryNote } from "@/types"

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

export default function DeliveryNotesPage() {
  const [notes, setNotes] = useState<DeliveryNote[]>([])
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchNotes() {
      let loaded = false
      try {
        const { createClient } = await import("@/lib/supabase/client")
        const supabase = createClient()
        let query = supabase
          .from("delivery_notes")
          .select("*")
          .order("created_at", { ascending: false })

        if (statusFilter) {
          query = query.eq("status", statusFilter)
        }

        const { data, error } = await query
        if (!error && data && data.length > 0) {
          setNotes(data as DeliveryNote[])
          loaded = true
        }
      } catch {
        // Supabase not configured
      }

      if (!loaded) {
        const local = loadAllDeliveryNotes()
        const filtered = statusFilter
          ? local.filter((n) => n.status === statusFilter)
          : local
        setNotes(
          filtered.sort(
            (a, b) =>
              new Date(b.created_at || "").getTime() -
              new Date(a.created_at || "").getTime(),
          ),
        )
      }
      setLoading(false)
    }
    fetchNotes()
  }, [statusFilter])

  const filtered = notes.filter(
    (n) =>
      n.dn_number.toLowerCase().includes(search.toLowerCase()) ||
      n.customer_name.toLowerCase().includes(search.toLowerCase()) ||
      n.project_name.toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <Shell>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Delivery Notes</h1>
          <p className="mt-1 text-sm text-gray-500">
            View and manage all delivery notes
          </p>
        </div>
        <Link href="/delivery-notes/new">
          <Button>New Delivery Note</Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>All Notes ({filtered.length})</CardTitle>
            <div className="flex gap-3">
              <Input
                placeholder="Search DN# or customer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="max-w-xs"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">All Status</option>
                <option value="Draft">Draft</option>
                <option value="Checked">Checked</option>
                <option value="Approved">Approved</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="px-6 py-12 text-center text-sm text-gray-500">
              Loading...
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-gray-500">
              No delivery notes found.{" "}
              <Link
                href="/delivery-notes/new"
                className="text-blue-600 hover:underline"
              >
                Create one now
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left font-medium text-gray-600">
                      DN Number
                    </th>
                    <th className="px-6 py-3 text-left font-medium text-gray-600">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left font-medium text-gray-600">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left font-medium text-gray-600">
                      Project
                    </th>
                    <th className="px-6 py-3 text-left font-medium text-gray-600">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left font-medium text-gray-600">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filtered.map((note) => (
                    <tr key={note.id} className="hover:bg-gray-50">
                      <td className="px-6 py-3 font-medium text-blue-600">
                        <Link href={`/delivery-notes/${note.id}`}>
                          {note.dn_number}
                        </Link>
                      </td>
                      <td className="px-6 py-3 text-gray-600">
                        {formatDate(note.delivery_date)}
                      </td>
                      <td className="px-6 py-3 text-gray-600">
                        {note.customer_name}
                      </td>
                      <td className="px-6 py-3 text-gray-600">
                        {note.project_name}
                      </td>
                      <td className="px-6 py-3">
                        <Badge variant={statusToBadgeVariant(note.status)}>
                          {note.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-3">
                        <Link
                          href={`/delivery-notes/${note.id}`}
                          className="text-blue-600 hover:underline"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </Shell>
  )
}
