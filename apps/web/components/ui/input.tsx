import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-12 w-full min-w-0 rounded-xl border border-input bg-white px-3.5 text-sm font-medium text-foreground shadow-xs",
        "transition-[border-color,box-shadow,background-color] outline-none",
        "placeholder:font-normal placeholder:text-muted-foreground/75",
        "hover:border-muted-foreground/40",
        "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20",
        "aria-invalid:border-error aria-invalid:ring-3 aria-invalid:ring-error/15",
        "disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60",
        "md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Input }
