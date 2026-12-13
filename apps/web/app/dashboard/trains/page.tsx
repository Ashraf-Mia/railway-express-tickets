"use client"

import { useState } from "react"
import { Clock, Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createTrainAction } from "./actions"

type ClassRow = {
  className: string
  fare: string
  seats: string
}

const stationOptions = [
  "Dhaka · Kamalapur Railway Station",
  "Chattogram · Chattogram Railway Station",
  "Cox's Bazar · Cox's Bazar Iconic Railway Station",
  "Sylhet · Sylhet Railway Station",
  "Rajshahi · Rajshahi Railway Station",
]

const classOptions = [
  "Shovan Chair (S_CHAIR)",
  "Snigdha (SNIGDHA)",
  "AC Seat (AC_S)",
  "AC Berth (AC_B)",
]

export default function TrainsPage() {
  const [trainName, setTrainName] = useState("")
  const [trainNumber, setTrainNumber] = useState("")
  const [fromStation, setFromStation] = useState("")
  const [toStation, setToStation] = useState("")
  const [departureTime, setDepartureTime] = useState("22:30")
  const [arrivalTime, setArrivalTime] = useState("07:20")

  const [classes, setClasses] = useState<ClassRow[]>([
    { className: "Shovan Chair (S_CHAIR)", fare: "695", seats: "480" },
    { className: "Snigdha (SNIGDHA)", fare: "1345", seats: "120" },
  ])

  const [message, setMessage] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  function updateClassRow(index: number, field: keyof ClassRow, value: string) {
    const updated = [...classes]
    updated[index] = { ...updated[index], [field]: value }
    setClasses(updated)
  }

  function addClassRow() {
    setClasses([...classes, { className: "", fare: "", seats: "" }])
  }

  function removeClassRow(index: number) {
    setClasses(classes.filter((_, i) => i !== index))
  }

  const totalSeats = classes.reduce((sum, row) => sum + (Number(row.seats) || 0), 0)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage("")
    setIsSaving(true)

    // Save basic train info to API (database).
    // Extra fields (stations/classes) are shown in UI now and can be saved later.
    const result = await createTrainAction({
      number: trainNumber,
      name: trainName,
      type: "Intercity",
      capacity: String(totalSeats || 0),
      active: "true",
    })

    setMessage(result.message)
    setIsSaving(false)
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div>
        <div className="mb-6">
          <h2 className="font-heading text-[32px] font-medium tracking-[-0.02em] text-ink">
            Add a train
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            New trains are reviewed by an admin before passengers can see them.
          </p>

          <div className="mt-4 flex items-start gap-3 rounded-xl bg-surface-subtle p-4 text-sm text-muted-foreground">
            <Clock className="mt-0.5 size-4 shrink-0 text-brand" />
            <p>
              <span className="font-medium text-ink">Direct route:</span> the train runs from
              one station to another at the same time every day (Bangladesh time).
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-8">
          <Card>
            <CardContent className="p-6">
              <h3 className="text-base font-semibold text-ink">Train details</h3>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="trainName">Train name</Label>
                  <Input
                    id="trainName"
                    value={trainName}
                    onChange={(e) => setTrainName(e.target.value)}
                    placeholder="Cox's Bazar Express"
                    required
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="trainNumber">Train number</Label>
                  <Input
                    id="trainNumber"
                    value={trainNumber}
                    onChange={(e) => setTrainNumber(e.target.value)}
                    placeholder="814"
                    required
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="fromStation">From station</Label>
                  <select
                    id="fromStation"
                    value={fromStation}
                    onChange={(e) => setFromStation(e.target.value)}
                    className="h-12 w-full rounded-xl border border-input bg-white px-3.5 text-sm text-foreground"
                  >
                    <option value="">Select station</option>
                    {stationOptions.map((station) => (
                      <option key={station} value={station}>
                        {station}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="toStation">To station</Label>
                  <select
                    id="toStation"
                    value={toStation}
                    onChange={(e) => setToStation(e.target.value)}
                    className="h-12 w-full rounded-xl border border-input bg-white px-3.5 text-sm text-foreground"
                  >
                    <option value="">Select station</option>
                    {stationOptions.map((station) => (
                      <option key={station} value={station}>
                        {station}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="departureTime">Departure time</Label>
                  <Input
                    id="departureTime"
                    type="time"
                    value={departureTime}
                    onChange={(e) => setDepartureTime(e.target.value)}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="arrivalTime">Arrival time</Label>
                  <Input
                    id="arrivalTime"
                    type="time"
                    value={arrivalTime}
                    onChange={(e) => setArrivalTime(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    +1 day · Arrives the next day · 8h 50m
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <h3 className="text-base font-semibold text-ink">Classes and fares</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Seats are counted per class. Fares are in BDT per seat. Each class once.
              </p>

              <div className="mt-5 space-y-3">
                {classes.map((row, index) => (
                  <div key={index} className="grid gap-3 rounded-xl border border-line p-3 sm:grid-cols-[1.5fr_120px_120px_40px]">
                    <div className="grid gap-2">
                      <Label>Class</Label>
                      <select
                        value={row.className}
                        onChange={(e) => updateClassRow(index, "className", e.target.value)}
                        className="h-12 w-full rounded-xl border border-input bg-white px-3.5 text-sm text-foreground"
                      >
                        <option value="">Select class</option>
                        {classOptions.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid gap-2">
                      <Label>Fare (৳)</Label>
                      <Input
                        type="number"
                        value={row.fare}
                        onChange={(e) => updateClassRow(index, "fare", e.target.value)}
                        placeholder="695"
                      />
                    </div>

                    <div className="grid gap-2">
                      <Label>Seats</Label>
                      <Input
                        type="number"
                        value={row.seats}
                        onChange={(e) => updateClassRow(index, "seats", e.target.value)}
                        placeholder="480"
                      />
                    </div>

                    <div className="flex items-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeClassRow(index)}
                        aria-label="Remove class"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between gap-4">
                <Button type="button" variant="outline" onClick={addClassRow}>
                  <Plus className="size-4" />
                  Add class
                </Button>

                <p className="text-sm text-muted-foreground">
                  {classes.length} classes · {totalSeats} seats per trip
                </p>
              </div>
            </CardContent>
          </Card>

          {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}

          <div className="flex items-center justify-end gap-3">
            <Button type="button" variant="ghost">
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving} className="bg-brand text-white hover:bg-brand-hover">
              {isSaving ? "Saving..." : "Submit for approval"}
            </Button>
          </div>
        </form>
      </div>

      <div>
        <Card>
          <CardContent className="p-6">
            <h3 className="text-base font-semibold text-ink">What happens next</h3>

            <div className="mt-5 space-y-5">
              <div className="flex gap-3">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-tint text-sm font-medium text-brand">1</div>
                <div>
                  <p className="font-medium text-ink">Submit for approval</p>
                  <p className="mt-1 text-sm text-muted-foreground">You can still edit while it waits.</p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-sm font-medium text-muted-foreground">2</div>
                <div>
                  <p className="font-medium text-ink">Admin review</p>
                  <p className="mt-1 text-sm text-muted-foreground">Published trains appear in search.</p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-sm font-medium text-muted-foreground">3</div>
                <div>
                  <p className="font-medium text-ink">Generate trips</p>
                  <p className="mt-1 text-sm text-muted-foreground">Open dates for booking, up to 60 days at a time.</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
