import type { Metadata } from "next"

import { RoleForm } from "./RoleForm"

export const metadata: Metadata = {
  title: "User roles",
  description: "Manage user roles.",
}

export const dynamic = "force-dynamic"

type User = {
  _id: string
  name: string
  email: string
  role: string
}

const API_URL = process.env.API_URL || "http://localhost:5000"

async function getUsers(): Promise<User[]> {
  const res = await fetch(`${API_URL}/api/v1/users`, { cache: "no-store" })

  if (!res.ok) {
    throw new Error("Failed to load users")
  }

  const result = await res.json()
  return result.data
}

export default async function StaffUsersPage() {
  let users: User[] = []
  let error = ""

  try {
    users = await getUsers()
  } catch {
    error = "Could not load users. Make sure the API server is running."
  }

  return (
    <div className="rounded-2xl border border-line bg-white p-6 sm:p-7">
      <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        Admin
      </p>
      <h2 className="mt-3 font-heading text-2xl font-medium tracking-[-0.02em] text-ink">
        User roles
      </h2>
      <p className="mt-2 max-w-2xl text-[14px] leading-6 text-muted-foreground">
        Change a user role to customer, operator, or admin. This page is not
        protected yet.
      </p>

      {error ? (
        <p className="mt-6 rounded-lg border border-error/20 bg-error/5 p-3 text-[14px] text-error">
          {error}
        </p>
      ) : null}

      {!error && users.length === 0 ? (
        <p className="mt-6 text-[14px] text-muted-foreground">No users found.</p>
      ) : null}

      {!error && users.length > 0 ? (
        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-line text-[12px] uppercase tracking-[0.08em] text-muted-foreground">
                <th className="px-3 py-3 font-medium">Name</th>
                <th className="px-3 py-3 font-medium">Email</th>
                <th className="px-3 py-3 font-medium">Current role</th>
                <th className="px-3 py-3 font-medium">Change role</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id} className="border-b border-line align-middle">
                  <td className="px-3 py-4 text-[14px] text-ink">{user.name}</td>
                  <td className="px-3 py-4 text-[14px] text-muted-foreground">
                    {user.email}
                  </td>
                  <td className="px-3 py-4 text-[14px] text-ink">{user.role}</td>
                  <td className="px-3 py-4">
                    <RoleForm userId={user._id} currentRole={user.role} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  )
}
