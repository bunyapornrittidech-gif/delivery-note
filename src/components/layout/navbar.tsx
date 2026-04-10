"use client"

import { useRouter } from "next/navigation"

export function Navbar() {
  const router = useRouter()

  async function handleLogout() {
    router.push("/login")
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-6">
      <div className="lg:hidden" />
      <div className="flex items-center gap-4">
        <span className="text-sm text-gray-600">Admin</span>
        <button
          onClick={handleLogout}
          className="rounded-md px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
        >
          Logout
        </button>
      </div>
    </header>
  )
}
