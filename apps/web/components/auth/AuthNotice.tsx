import { AlertCircle, Info } from "lucide-react"

import { cn } from "@/lib/utils"

function AuthNotice({
  tone = "info",
  className,
  children,
}: {
  tone?: "info" | "error"
  className?: string
  children: React.ReactNode
}) {
  const error = tone === "error"
  const Icon = error ? AlertCircle : Info

  return (
    <div
      role={error ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-lg border p-3 text-[13px] leading-5",
        error
          ? "border-error/25 bg-error/5 text-error"
          : "border-info/20 bg-info/5 text-ink-muted",
        className
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
      <div className="min-w-0">{children}</div>
    </div>
  )
}

export { AuthNotice }
