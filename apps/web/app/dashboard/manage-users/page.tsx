import { RoleForm } from "./RoleForm"

export const dynamic = "force-dynamic"

type User = {
  _id: string
  name: string
  email: string
  role: string
}

const API_URL = process.env.API_URL

async function getUsers(): Promise<User[]> {
  const res = await fetch(`${API_URL}/api/v1/users`, { cache: "no-store" })

  if (!res.ok) {
    throw new Error("Failed to load users")
  }

  const result = await res.json()
  return result.data
}

export default async function ManageUsersPage() {
  let users: User[] = []
  let error = ""

  try {
    users = await getUsers()
  } catch {
    error = "Could not load users. Make sure the API server is running."
  }

  return (
    <div className="rounded-2xl border border-line bg-white p-6">
      <h2 className="font-heading text-2xl font-medium text-ink">
        Manage Users
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Here admin can change a user role.
      </p>

      {error ? <p className="mt-4 text-sm text-error">{error}</p> : null}

      {!error ? (
        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-line">
                <th className="px-3 py-3 text-sm font-medium">Name</th>
                <th className="px-3 py-3 text-sm font-medium">Email</th>
                <th className="px-3 py-3 text-sm font-medium">Role</th>
                <th className="px-3 py-3 text-sm font-medium">Change Role</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id} className="border-b border-line">
                  <td className="px-3 py-4 text-sm">{user.name}</td>
                  <td className="px-3 py-4 text-sm">{user.email}</td>
                  <td className="px-3 py-4 text-sm">{user.role}</td>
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
