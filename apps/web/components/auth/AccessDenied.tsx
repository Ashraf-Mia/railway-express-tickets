import Link from "next/link"
import { ShieldAlert } from "lucide-react"

import { dashboardPath, roleLabel, type Role } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

const focusRing = "outline-none focus-visible:ring-3 focus-visible:ring-ring/30"

function AccessDenied({ role }: { role?: Role }) {
  const home = role ? dashboardPath(role) : "/"

  return (
    <section className="grid min-h-[60svh] place-items-center bg-surface-subtle">
      <div className="mx-auto max-w-md px-4 py-14 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-error/10 text-error">
          <ShieldAlert aria-hidden className="size-5" strokeWidth={1.75} />
        </span>
        <h1 className="mt-5 font-heading text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink">
          You don&apos;t have access to this area
        </h1>
        <p className="mt-3 text-[15px] leading-6 text-muted-foreground">
          {role
            ? `This page is for operator and admin accounts. You're signed in as a ${roleLabel(role).toLowerCase()} account.`
            : "This page is restricted. Sign in with an account that has access."}
        </p>
        <Link
          href={home}
          prefetch={false}
          className={cn(
            "mt-7 inline-flex h-11 items-center justify-center rounded-lg bg-brand px-5 text-[15px] font-medium text-white transition-colors hover:bg-brand-hover",
            focusRing
          )}
        >
          Go to your dashboard
        </Link>
      </div>
    </section>
  )
}

export { AccessDenied }
