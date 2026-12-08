import { TrainFront } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * Brand lockup from the Figma file: a rounded green tile holding a white train
 * glyph, followed by the wordmark. The mark is decorative — the wrapping link
 * (or the wordmark itself) carries the accessible name.
 *
 * Sizes mirror the design: 32 px tile in the desktop nav, 28 px in the mobile
 * nav and the footer.
 */
function BrandLogo({
  size = "md",
  tone = "default",
  className,
}: {
  size?: "sm" | "md"
  tone?: "default" | "inverse"
  className?: string
}) {
  const small = size === "sm"
  const inverse = tone === "inverse"

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        aria-hidden
        className={cn(
          "grid shrink-0 place-items-center",
          small ? "size-7 rounded-lg" : "size-8 rounded-[9px]",
          inverse
            ? "bg-white/10 text-white ring-1 ring-inset ring-white/20"
            : "bg-brand text-white"
        )}
      >
        <TrainFront
          className={small ? "size-4" : "size-[1.125rem]"}
          strokeWidth={2}
        />
      </span>
      <span
        className={cn(
          "font-heading font-medium tracking-[-0.015em]",
          inverse ? "text-white" : "text-ink",
          small ? "text-[1.0625rem] leading-7" : "text-[1.0625rem] leading-6"
        )}
      >
        RailwayExpress
      </span>
    </span>
  )
}

export { BrandLogo }
