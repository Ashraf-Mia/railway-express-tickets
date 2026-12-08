import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

function AuthField({
  id,
  label,
  error,
  hint,
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "id"> & {
  id: string
  label: string
  error?: string
  hint?: React.ReactNode
}) {
  const errorId = error ? `${id}-error` : undefined
  const hintId = hint ? `${id}-hint` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined

  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium leading-5 text-ink">
        {label}
      </label>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...props}
      />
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

export { AuthField }
