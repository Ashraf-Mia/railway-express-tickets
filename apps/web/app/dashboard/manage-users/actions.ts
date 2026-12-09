"use server"

import { revalidatePath } from "next/cache"

const API_URL = process.env.API_URL || "http://localhost:5000"

export async function updateUserRoleAction(formData: FormData) {
  const userId = String(formData.get("userId") ?? "")
  const role = String(formData.get("role") ?? "")

  await fetch(`${API_URL}/api/v1/users/${userId}/role`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ role }),
  })

  revalidatePath("/dashboard/manage-users")
}
