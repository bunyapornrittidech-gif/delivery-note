"use client"

import { useState } from "react"
import { Shell } from "@/components/layout/shell"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Modal } from "@/components/ui/modal"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"

interface UserRow {
  id: string
  email: string
  full_name: string
  role: "Admin" | "Staff"
}

export default function UsersPage() {
  const [users, setUsers] = useState<UserRow[]>([])
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({
    email: "",
    password: "",
    full_name: "",
    role: "Staff" as "Admin" | "Staff",
  })

  async function handleCreate() {
    if (!form.email || !form.password || !form.full_name) {
      toast.error("All fields are required")
      return
    }

    try {
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()

      const { data, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
      })

      if (error) {
        toast.error(error.message)
        return
      }

      if (data.user) {
        await supabase.from("profiles").insert({
          id: data.user.id,
          email: form.email,
          full_name: form.full_name,
          role: form.role,
        })
      }

      setUsers((prev) => [
        ...prev,
        {
          id: data.user?.id ?? crypto.randomUUID(),
          email: form.email,
          full_name: form.full_name,
          role: form.role,
        },
      ])
      setShowCreate(false)
      setForm({ email: "", password: "", full_name: "", role: "Staff" })
      toast.success("User created successfully")
    } catch {
      toast.error("Failed to create user")
    }
  }

  async function handleDelete(userId: string) {
    if (!confirm("Delete this user?")) return
    try {
      const { createClient } = await import("@/lib/supabase/client")
      const supabase = createClient()
      await supabase.from("profiles").delete().eq("id", userId)
      setUsers((prev) => prev.filter((u) => u.id !== userId))
      toast.success("User deleted")
    } catch {
      toast.error("Failed to delete user")
    }
  }

  return (
    <Shell>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage application users and roles (Admin only)
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)}>Add User</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Users ({users.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {users.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-gray-500">
              No users found. Click &quot;Add User&quot; to create one.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left font-medium text-gray-600">
                      Name
                    </th>
                    <th className="px-6 py-3 text-left font-medium text-gray-600">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left font-medium text-gray-600">
                      Role
                    </th>
                    <th className="px-6 py-3 text-left font-medium text-gray-600">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-6 py-3 font-medium text-gray-900">
                        {user.full_name}
                      </td>
                      <td className="px-6 py-3 text-gray-600">
                        {user.email}
                      </td>
                      <td className="px-6 py-3">
                        <Badge
                          variant={
                            user.role === "Admin" ? "approved" : "default"
                          }
                        >
                          {user.role}
                        </Badge>
                      </td>
                      <td className="px-6 py-3">
                        <button
                          onClick={() => handleDelete(user.id)}
                          className="text-sm text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Modal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        title="Add New User"
      >
        <div className="space-y-4">
          <Input
            label="Full Name"
            value={form.full_name}
            onChange={(e) =>
              setForm((f) => ({ ...f, full_name: e.target.value }))
            }
          />
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) =>
              setForm((f) => ({ ...f, email: e.target.value }))
            }
          />
          <Input
            label="Password"
            type="password"
            value={form.password}
            onChange={(e) =>
              setForm((f) => ({ ...f, password: e.target.value }))
            }
          />
          <Select
            label="Role"
            value={form.role}
            onChange={(e) =>
              setForm((f) => ({ ...f, role: e.target.value as "Admin" | "Staff" }))
            }
            options={[
              { value: "Staff", label: "Staff" },
              { value: "Admin", label: "Admin" },
            ]}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setShowCreate(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleCreate}>Create User</Button>
          </div>
        </div>
      </Modal>
    </Shell>
  )
}
