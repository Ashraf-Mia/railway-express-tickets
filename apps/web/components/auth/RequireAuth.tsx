"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, type ReactNode } from "react"
import { Loader2, PlugZap } from "lucide-react"

import { AccessDenied } from "@/components/auth/AccessDenied"
import { useAuthSession } from "@/components/auth/AuthProvider"
import { ROLES, type Role } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

const focusRing = "outline-none focus-visible:ring-3 focus-visible:ring-ring/30"

function SessionPending() {
  return (
    <section className="grid min-h-[60svh] place-items-center bg-surface-subtle">
      <p className="flex items-center gap-2.5 text-[14px] text-muted-foreground">
        <Loader2
          aria-hidden
          className="size-4 animate-spin motion-reduce:animate-none"
          strokeWidth={2}
        />
        Checking your session…
      </p>
    </section>
  )
}

function AuthUnavailable() {
  return (
    <section className="grid min-h-[60svh] place-items-center bg-surface-subtle">
      <div className="mx-auto max-w-md px-4 py-14 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-info/10 text-info">
          <PlugZap aria-hidden className="size-5" strokeWidth={1.75} />
        </span>
        <h1 className="mt-5 font-heading text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink">
          Authentication isn&apos;t connected yet
        </h1>
        <p className="mt-3 text-[15px] leading-6 text-muted-foreground">
          Set <code className="rounded bg-white px-1 py-0.5 text-[13px]">NEXT_PUBLIC_API_URL</code>{" "}
          in <code className="rounded bg-white px-1 py-0.5 text-[13px]">apps/web/.env.local</code>{" "}
          to the API origin, then restart the dev server.
        </p>
        <Link
          href="/"
          prefetch={false}
          className={cn(
            "mt-7 inline-flex h-11 items-center justify-center rounded-lg bg-brand px-5 text-[15px] font-medium text-white transition-colors hover:bg-brand-hover",
            focusRing
          )}
        >
          Back to home
        </Link>
      </div>
    </section>
  )
}

function Redirecting() {
  return (
    <section className="grid min-h-[60svh] place-items-center bg-surface-subtle">
      <p className="flex items-center gap-2.5 text-[14px] text-muted-foreground">
        <Loader2
          aria-hidden
          className="size-4 animate-spin motion-reduce:animate-none"
          strokeWidth={2}
        />
        Taking you to login…
      </p>
    </section>
  )
}

/**
 * Client-side route guard. It is a navigation convenience only — the server
 * must still authorize every protected API request independently.
 */
function RequireAuth({
  allow = ROLES,
  children,
}: {
  allow?: readonly Role[]
  children: ReactNode
}) {
  const { enabled, status, user } = useAuthSession()
  const pathname = usePathname()
  const router = useRouter()

  const denied = user !== null && !allow.includes(user.role)

  useEffect(() => {
    if (status !== "unauthenticated") return
    const next = encodeURIComponent(pathname || "/")
    router.replace(`/login?next=${next}`)
  }, [status, pathname, router])

  if (!enabled) return <AuthUnavailable />
  if (status === "loading") return <SessionPending />
  if (status === "unauthenticated") return <Redirecting />
  if (denied) return <AccessDenied role={user?.role} />

  return <>{children}</>
}

export { RequireAuth }
