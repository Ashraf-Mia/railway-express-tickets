"use client"

import { useState } from "react"
import { Eye, EyeOff } from "lucide-react"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

function PasswordField({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  autoComplete,
  placeholder = "Enter your password",
  name,
  disabled,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  hint?: React.ReactNode
  autoComplete?: string
  placeholder?: string
  name?: string
  disabled?: boolean
}) {
  const [visible, setVisible] = useState(false)
  const errorId = error ? `${id}-error` : undefined
  const hintId = hint ? `${id}-hint` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined

  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium leading-5 text-ink">
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required
          disabled={disabled}
          className="pr-12"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          disabled={disabled}
          className={cn(
            "absolute inset-y-0.5 right-0.5 grid w-11 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-ink",
            "outline-none focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-50"
          )}
        >
          {visible ? (
            <EyeOff aria-hidden className="size-[18px]" strokeWidth={1.75} />
          ) : (
            <Eye aria-hidden className="size-[18px]" strokeWidth={1.75} />
          )}
        </button>
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-[13px] leading-5 text-error">
          {error}
        </p>
      ) : null}
      {hint ? (
        <div id={hintId} className="text-[12px] leading-5 text-muted-foreground">
          {hint}
        </div>
      ) : null}
    </div>
  )
}

export { PasswordField }
