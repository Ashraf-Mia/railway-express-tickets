import { Check } from "lucide-react"

import { PASSWORD_RULES, passwordChecks } from "@/lib/auth-validation"
import { cn } from "@/lib/utils"

function PasswordChecklist({ value }: { value: string }) {
  const checks = passwordChecks(value)

  return (
    <ul className="mt-1 grid gap-1 sm:grid-cols-2">
      {PASSWORD_RULES.map((rule) => {
        const met = checks[rule.key]
        return (
          <li
            key={rule.key}
            className={cn(
              "flex items-center gap-1.5",
              met ? "text-success" : "text-muted-foreground"
            )}
          >
            {met ? (
              <Check aria-hidden className="size-3.5 shrink-0" strokeWidth={2.5} />
            ) : (
              <span
                aria-hidden
                className="size-3.5 shrink-0 rounded-full border border-current opacity-60"
              />
            )}
            <span>
              {rule.label}
              <span className="sr-only">{met ? " — met" : " — not yet met"}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export { PasswordChecklist }
