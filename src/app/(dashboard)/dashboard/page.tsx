"use client"

import { useState, useEffect } from "react"
import { Shell } from "@/components/layout/shell"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { formatDate } from "@/lib/utils"
import { loadAllDeliveryNotes } from "@/lib/delivery-note-store"
import type { DeliveryNote, DashboardStats } from "@/types"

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

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalNotes: 0,
    draftCount: 0,
    checkedCount: 0,
    approvedCount: 0,
  })
  const [recentNotes, setRecentNotes] = useState<DeliveryNote[]>([])

  useEffect(() => {
    const notes = loadAllDeliveryNotes().sort(
      (a, b) =>
        new Date(b.created_at || "").getTime() -
        new Date(a.created_at || "").getTime(),
    )

    setStats({
      totalNotes: notes.length,
      draftCount: notes.filter((n) => n.status === "Draft").length,
      checkedCount: notes.filter((n) => n.status === "Checked").length,
      approvedCount: notes.filter((n) => n.status === "Approved").length,
    })
    setRecentNotes(notes.slice(0, 5))
  }, [])

  const statCards = [
    {
      label: "Total Delivery Notes",
      value: stats.totalNotes,
      href: "/delivery-notes",
    },
    {
      label: "Draft",
      value: stats.draftCount,
      href: "/delivery-notes?status=Draft",
    },
    {
      label: "Reviewed",
      value: stats.checkedCount,
      href: "/delivery-notes?status=Checked",
    },
    {
      label: "Approved",
      value: stats.approvedCount,
      href: "/delivery-notes?status=Approved",
    },
  ]

  return (
    <Shell>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Overview of delivery note activity
        </p>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className="transition-shadow hover:shadow-md">
              <CardContent>
                <p className="text-sm font-medium text-gray-500">
                  {stat.label}
                </p>
                <p className="mt-1 text-3xl font-bold text-gray-900">
                  {stat.value}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <div className="border-b border-gray-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Recent Delivery Notes
          </h2>
        </div>
        <CardContent className="p-0">
          {recentNotes.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-gray-500">
              No delivery notes yet.{" "}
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
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {recentNotes.map((note) => (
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
