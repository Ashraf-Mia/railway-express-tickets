"use client"

import { useRouter } from "next/navigation"
import { useId, useRef, useState } from "react"
import {
  ArrowLeftRight,
  ArrowRight,
  CalendarDays,
  Lock,
  Search,
  ShieldCheck,
} from "lucide-react"

import { cn } from "@/lib/utils"

type FieldName = "from" | "to" | "date"
type Errors = Partial<Record<FieldName, string>>

const focusRing = "outline-none focus-visible:ring-3 focus-visible:ring-ring/30"

const WEEKDAY_SHORT = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  timeZone: "UTC",
})
const DATE_SHORT = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
})
const WEEKDAY_LONG = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  timeZone: "UTC",
})

/** Today's calendar date in Asia/Dhaka (`YYYY-MM-DD`). */
function todayInDhaka() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(
    new Date()
  )
}

/** Noon UTC keeps day arithmetic stable regardless of the viewer's timezone. */
function noonUtc(iso: string) {
  return new Date(`${iso}T12:00:00Z`)
}

function addDays(iso: string, days: number) {
  const date = noonUtc(iso)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function formatShort(iso: string) {
  return DATE_SHORT.format(noonUtc(iso))
}

function formatWeekday(iso: string) {
  return WEEKDAY_LONG.format(noonUtc(iso))
}

function DesktopField({
  id,
  label,
  error,
  errorId,
  className,
  children,
}: {
  id: string
  label: string
  error?: string
  errorId: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "flex min-h-[95px] min-w-0 flex-1 flex-col justify-center px-3 py-2 transition-colors hover:bg-surface-subtle/60 focus-within:bg-brand-tint/40",
        className
      )}
    >
      <label
        htmlFor={id}
        className={cn(
          "text-[12px] font-medium leading-[1.3] text-muted-foreground",
          error && "text-error"
        )}
      >
        {label}
      </label>
      {children}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="mt-1 text-[11px] font-medium leading-4 text-error"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}

/**
 * Hero search. Both variants share one state and one validation pass:
 * - `lg` and above: the Figma white booking bar inside the photo hero.
 * - below `lg`: the perforated mobile ticket from the Figma mobile landing.
 *
 * Passengers/class selectors and the "Find my booking" tab from the file are
 * intentionally omitted (D-18 cap is 10, no class quota in MVP, and no
 * booking-lookup route). Submits to `/search?from=&to=&date=` per
 * docs/api-design.md §6.2 — no API calls and no invented stations.
 */
function SearchForm() {
  const router = useRouter()
  const uid = useId()
  const formRef = useRef<HTMLFormElement>(null)

  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [date, setDate] = useState("")
  const [errors, setErrors] = useState<Errors>({})

  const today = todayInDhaka()
  const days = [0, 1, 2, 3].map((offset) => addDays(today, offset))

  const ids = {
    desktop: {
      from: `${uid}-d-from`,
      to: `${uid}-d-to`,
      date: `${uid}-d-date`,
    },
    mobile: {
      from: `${uid}-m-from`,
      to: `${uid}-m-to`,
      date: `${uid}-m-date`,
    },
  }

  const clearError = (field: FieldName) =>
    setErrors((previous) =>
      previous[field] ? { ...previous, [field]: undefined } : previous
    )

  const validate = (): Errors => {
    const next: Errors = {}
    const fromValue = from.trim()
    const toValue = to.trim()

    if (!fromValue) next.from = "Enter your departure station."
    if (!toValue) next.to = "Enter your arrival station."
    if (
      fromValue &&
      toValue &&
      fromValue.toLowerCase() === toValue.toLowerCase()
    ) {
      next.to = "Arrival must differ from departure."
    }
    if (!date) next.date = "Choose a journey date."
    else if (date < today) next.date = "Choose today or a later date."

    return next
  }

  /** Focus the first *visible* invalid control (only one variant renders). */
  const focusField = (field: FieldName) => {
    const form = formRef.current
    if (!form) return
    const candidates = form.querySelectorAll<HTMLElement>(
      `[data-field="${field}"]`
    )
    for (const element of candidates) {
      if (element.offsetParent !== null) {
        element.focus()
        return
      }
    }
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors = validate()
    setErrors(nextErrors)

    const invalidField = (["from", "to", "date"] as const).find(
      (field) => nextErrors[field]
    )

    if (invalidField) {
      focusField(invalidField)
      return
    }

    const params = new URLSearchParams({
      from: from.trim(),
      to: to.trim(),
      date,
    })
    router.push(`/search?${params.toString()}`)
  }

  const swapStations = () => {
    setFrom(to)
    setTo(from)
    setErrors((previous) => ({ ...previous, from: undefined, to: undefined }))
    focusField("from")
  }

  const inputClass =
    "mt-0.5 h-8 w-full min-w-0 bg-transparent text-[20px] font-medium leading-8 text-ink outline-none placeholder:font-normal placeholder:text-ink/35"

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} aria-label="Search trains">
      {/* ── Desktop booking bar ─────────────────────────────────────────── */}
      <div className="hidden rounded-[14px] border border-line bg-white shadow-[0_30px_60px_-40px_rgba(17,17,17,0.35)] lg:block">
        <div className="flex h-[47px] items-center justify-between border-b border-line px-6">
          <span className="relative flex h-full items-center text-sm font-medium text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-brand">
            Book a seat
          </span>
          <span className="text-[13px] leading-[1.3] text-muted-foreground">
            One-way · up to 10 passengers per booking
          </span>
        </div>

        <div className="flex items-center gap-0 px-2 py-2">
          <DesktopField
            id={ids.desktop.from}
            label="From"
            error={errors.from}
            errorId={`${ids.desktop.from}-error`}
          >
            <input
              id={ids.desktop.from}
              data-field="from"
              name="from"
              value={from}
              onChange={(event) => {
                setFrom(event.target.value)
                clearError("from")
              }}
              placeholder="Dhaka"
              autoComplete="off"
              autoCapitalize="words"
              required
              aria-invalid={errors.from ? true : undefined}
              aria-describedby={
                errors.from ? `${ids.desktop.from}-error` : undefined
              }
              className={inputClass}
            />
          </DesktopField>

          <button
            type="button"
            onClick={swapStations}
            aria-label="Swap departure and arrival stations"
            className={cn(
              "grid size-[42px] shrink-0 place-items-center rounded-full border border-line-strong bg-white text-muted-foreground transition-colors hover:border-brand-300 hover:bg-brand-tint hover:text-brand",
              focusRing
            )}
          >
            <ArrowLeftRight aria-hidden className="size-[18px]" strokeWidth={1.75} />
          </button>

          <DesktopField
            id={ids.desktop.to}
            label="To"
            error={errors.to}
            errorId={`${ids.desktop.to}-error`}
          >
            <input
              id={ids.desktop.to}
              data-field="to"
              name="to"
              value={to}
              onChange={(event) => {
                setTo(event.target.value)
                clearError("to")
              }}
              placeholder="Chattogram"
              autoComplete="off"
              autoCapitalize="words"
              required
              aria-invalid={errors.to ? true : undefined}
              aria-describedby={errors.to ? `${ids.desktop.to}-error` : undefined}
              className={inputClass}
            />
          </DesktopField>

          <span aria-hidden className="mx-1 h-14 w-px shrink-0 bg-line" />

          <DesktopField
            id={ids.desktop.date}
            label="Journey date"
            error={errors.date}
            errorId={`${ids.desktop.date}-error`}
          >
            <div className="relative mt-0.5">
              <input
                id={ids.desktop.date}
                data-field="date"
                name="date"
                type="date"
                value={date}
                min={today}
                onChange={(event) => {
                  setDate(event.target.value)
                  clearError("date")
                }}
                required
                aria-label="Journey date"
                aria-invalid={errors.date ? true : undefined}
                aria-describedby={
                  errors.date ? `${ids.desktop.date}-error` : undefined
                }
                className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
              />
              <p
                className={cn(
                  "text-[20px] font-medium leading-8",
                  date ? "text-ink" : "text-ink/40"
                )}
              >
                {date ? formatShort(date) : "Select date"}
              </p>
              <p className="text-[13px] leading-4 text-muted-foreground">
                {date ? formatWeekday(date) : "Today or later"}
              </p>
            </div>
          </DesktopField>

          <button
            type="submit"
            className={cn(
              "my-1 mr-1 inline-flex h-[72px] w-[171px] shrink-0 items-center justify-center gap-2 rounded-[10px] bg-brand px-6 text-base font-medium text-white transition-colors hover:bg-brand-hover",
              focusRing
            )}
          >
            Search trains
            <ArrowRight aria-hidden className="size-[18px]" strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* ── Mobile perforated ticket ────────────────────────────────────── */}
      <div className="mx-auto w-full max-w-[26rem] lg:hidden">
        <div className="rounded-[14px] border border-line bg-white">
          <div className="px-5 pb-5 pt-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-7 items-center rounded-md bg-brand-tint px-3 text-[13px] font-medium leading-4 text-brand">
                One-way
              </span>
              <span className="text-sm leading-5 text-muted-foreground">
                Direct intercity trains
              </span>
            </div>

            <div className="relative mt-4 border-l-2 border-brand-300 pl-5">
              <div className="relative py-3">
                <span
                  aria-hidden
                  className="absolute -left-[27px] top-[14px] size-3 rounded-full border-2 border-brand-600 bg-white"
                />
                <label
                  htmlFor={ids.mobile.from}
                  className="block text-[13px] font-medium leading-4 text-muted-foreground"
                >
                  From
                </label>
                <input
                  id={ids.mobile.from}
                  data-field="from"
                  name="from"
                  value={from}
                  onChange={(event) => {
                    setFrom(event.target.value)
                    clearError("from")
                  }}
                  placeholder="Dhaka"
                  autoComplete="off"
                  autoCapitalize="words"
                  required
                  aria-label="From"
                  aria-invalid={errors.from ? true : undefined}
                  aria-describedby={
                    errors.from ? `${ids.mobile.from}-error` : undefined
                  }
                  className="mt-1 block w-full bg-transparent font-heading text-[28px] font-medium leading-8 text-ink outline-none placeholder:font-normal placeholder:text-ink/35"
                />
                {errors.from ? (
                  <p
                    id={`${ids.mobile.from}-error`}
                    role="alert"
                    className="mt-1 text-[11px] font-medium leading-4 text-error"
                  >
                    {errors.from}
                  </p>
                ) : null}
              </div>

              <div className="h-px bg-line" />

              <div className="relative py-3">
                <span
                  aria-hidden
                  className="absolute -left-[27px] top-[14px] size-3 rounded-full bg-brand"
                />
                <label
                  htmlFor={ids.mobile.to}
                  className="block text-[13px] font-medium leading-4 text-muted-foreground"
                >
                  To
                </label>
                <input
                  id={ids.mobile.to}
                  data-field="to"
                  name="to"
                  value={to}
                  onChange={(event) => {
                    setTo(event.target.value)
                    clearError("to")
                  }}
                  placeholder="Chattogram"
                  autoComplete="off"
                  autoCapitalize="words"
                  required
                  aria-label="To"
                  aria-invalid={errors.to ? true : undefined}
                  aria-describedby={
                    errors.to ? `${ids.mobile.to}-error` : undefined
                  }
                  className="mt-1 block w-full bg-transparent font-heading text-[28px] font-medium leading-8 text-ink outline-none placeholder:font-normal placeholder:text-ink/35"
                />
                {errors.to ? (
                  <p
                    id={`${ids.mobile.to}-error`}
                    role="alert"
                    className="mt-1 text-[11px] font-medium leading-4 text-error"
                  >
                    {errors.to}
                  </p>
                ) : null}
              </div>

              <button
                type="button"
                onClick={swapStations}
                aria-label="Swap departure and arrival stations"
                className={cn(
                  "absolute right-0 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-line-strong bg-white text-ink shadow-xs transition-colors hover:border-brand-300 hover:bg-brand-tint hover:text-brand",
                  focusRing
                )}
              >
                <ArrowLeftRight aria-hidden className="size-5" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <div className="relative flex h-5 items-center px-5">
            <span
              aria-hidden
              className="w-full border-t-[1.5px] border-dashed border-brand-gold-soft"
            />
            <span
              aria-hidden
              className="absolute -left-2.5 top-1/2 size-5 -translate-y-1/2 rounded-full border border-line bg-white"
            />
            <span
              aria-hidden
              className="absolute -right-2.5 top-1/2 size-5 -translate-y-1/2 rounded-full border border-line bg-white"
            />
          </div>

          <div className="px-5 pb-5 pt-5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium leading-4 text-muted-foreground">
                Journey date
              </span>
              <span
                className={cn(
                  "text-[13px] font-medium leading-4",
                  date ? "text-brand-gold-ink" : "text-muted-foreground"
                )}
              >
                {date ? formatShort(date) : "Choose a date"}
              </span>
            </div>

            <div className="mt-3 flex items-stretch gap-1.5">
              {days.map((day, index) => {
                const selected = date === day
                const label = index === 0 ? "Today" : WEEKDAY_SHORT.format(noonUtc(day))
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setDate(day)
                      clearError("date")
                    }}
                    className={cn(
                      "flex h-[62px] flex-1 flex-col items-center justify-center rounded-lg border text-center transition-colors",
                      focusRing,
                      selected
                        ? "border-brand-gold bg-brand-cream text-brand-gold-ink"
                        : "border-line-strong bg-white text-ink hover:border-brand-300 hover:bg-brand-tint/50"
                    )}
                  >
                    <span
                      className={cn(
                        "text-[13px] font-medium leading-4",
                        selected ? "text-brand-gold-ink" : "text-muted-foreground"
                      )}
                    >
                      {label}
                    </span>
                    <span className="text-[20px] font-medium leading-7">
                      {Number(day.slice(8, 10))}
                    </span>
                  </button>
                )
              })}

              <div className="relative h-[62px] w-[46px] shrink-0">
                <span
                  aria-hidden
                  className="grid size-full place-items-center rounded-lg border border-line-strong bg-white text-muted-foreground"
                >
                  <CalendarDays className="size-5" strokeWidth={1.75} />
                </span>
                <input
                  id={ids.mobile.date}
                  data-field="date"
                  name="date"
                  type="date"
                  value={date}
                  min={today}
                  onChange={(event) => {
                    setDate(event.target.value)
                    clearError("date")
                  }}
                  required
                  aria-label="Choose journey date"
                  aria-invalid={errors.date ? true : undefined}
                  aria-describedby={
                    errors.date ? `${ids.mobile.date}-error` : undefined
                  }
                  className="absolute inset-0 z-10 size-full cursor-pointer opacity-0"
                />
              </div>
            </div>

            {errors.date ? (
              <p
                id={`${ids.mobile.date}-error`}
                role="alert"
                className="mt-2 text-[11px] font-medium leading-4 text-error"
              >
                {errors.date}
              </p>
            ) : null}

            <button
              type="submit"
              className={cn(
                "mt-4 inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-[10px] bg-brand px-6 text-base font-medium text-white transition-colors hover:bg-brand-hover",
                focusRing
              )}
            >
              <Search aria-hidden className="size-[18px]" strokeWidth={2} />
              Search trains
            </button>

            <p className="mt-3 flex items-start justify-center gap-2 text-center text-sm leading-5 text-muted-foreground">
              <Lock aria-hidden className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} />
              Seats are held the moment you continue to payment.
            </p>
          </div>
        </div>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-[13px] leading-4 text-muted-foreground">
          <ShieldCheck aria-hidden className="size-3.5 text-brand" strokeWidth={2} />
          Verified by SSLCommerz before confirmation
        </p>
      </div>
    </form>
  )
}

export { SearchForm }
