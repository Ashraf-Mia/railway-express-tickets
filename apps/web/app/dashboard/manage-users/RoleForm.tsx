"use client"

import { useState, useTransition } from "react"

import { updateUserRoleAction } from "./actions"

const roleOptions = ["customer", "operator", "admin"]

export function RoleForm({
  userId,
  currentRole,
}: {
  userId: string
  currentRole: string
}) {
  const [role, setRole] = useState(currentRole)
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState("")

  function handleSubmit(formData: FormData) {
    setMessage("")

    startTransition(async () => {
      try {
        await updateUserRoleAction(formData)
        setMessage("Saved")
      } catch {
        setMessage("Could not save")
      }
    })
  }

  return (
    <form action={handleSubmit} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="userId" value={userId} />

      <select
        name="role"
        value={role}
        onChange={(e) => setRole(e.target.value)}
        className="h-10 rounded-lg border border-input bg-white px-3 text-sm"
      >
        {roleOptions.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white disabled:opacity-60"
      >
        {isPending ? "Saving..." : "Save"}
      </button>

      {message ? <span className="text-sm text-muted-foreground">{message}</span> : null}
    </form>
  )
}
