"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function TrainsPage() {
  const [formData, setFormData] = useState({
    number: "",
    name: "",
    type: "",
    capacity: "",
    active: "true",
  })

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = e.target

    setFormData({
      ...formData,
      [name]: value,
    })
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    // TODO: later send this data to the API/database.
    console.log("Train form data:", formData)
    alert(
      "Train form submitted (demo only). Database save will be added later."
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add Train</CardTitle>
        <p className="mt-2 text-sm text-muted-foreground">
          Enter train information. Database save is not connected yet.
        </p>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="grid max-w-xl gap-4">
          <div className="grid gap-2">
            <Label htmlFor="number">Train Number</Label>
            <Input
              id="number"
              name="number"
              value={formData.number}
              onChange={handleChange}
              placeholder="Example: 701"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="name">Train Name</Label>
            <Input
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Example: Suborno Express"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="type">Train Type</Label>
            <Input
              id="type"
              name="type"
              value={formData.type}
              onChange={handleChange}
              placeholder="Example: Intercity"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="capacity">Seat Capacity</Label>
            <Input
              id="capacity"
              name="capacity"
              type="number"
              value={formData.capacity}
              onChange={handleChange}
              placeholder="Example: 100"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="active">Active Status</Label>
            <select
              id="active"
              name="active"
              value={formData.active}
              onChange={handleChange}
              className="h-12 w-full rounded-xl border border-input bg-white px-3.5 text-sm text-foreground"
            >
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>

          <div>
            <Button type="submit">Save Train</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
