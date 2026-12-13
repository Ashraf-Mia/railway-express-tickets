"use server"

import { headers } from "next/headers"

import { auth } from "@/lib/auth"

const API_URL = process.env.API_URL || "http://localhost:5000"

type TrainFormData = {
  number: string
  name: string
  type: string
  capacity: string
  active: string
}

export async function createTrainAction(formData: TrainFormData) {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session?.user?.id) {
    return { ok: false, message: "You must be logged in." }
  }

  const res = await fetch(`${API_URL}/api/v1/trains`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      number: formData.number,
      name: formData.name,
      type: formData.type,
      capacity: Number(formData.capacity),
      active: formData.active === "true",
      createdBy: session.user.id, // save who created the train
    }),
  })

  if (!res.ok) {
    return { ok: false, message: "Could not save train." }
  }

  return { ok: true, message: "Train saved successfully." }
}
