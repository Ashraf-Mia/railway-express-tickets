import { cn } from "@/lib/utils"

/**
 * Shared page gutter. The Figma file lays every section out on a 1200 px column
 * with 120 px side margins at 1440, so the max width and padding below keep the
 * same optical margin at every breakpoint.
 */
function Container({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[75rem] px-4 sm:px-6 lg:px-10 xl:px-0",
        className
      )}
    >
      {children}
    </div>
  )
}

export { Container }
