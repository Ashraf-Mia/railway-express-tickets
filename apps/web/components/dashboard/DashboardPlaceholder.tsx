"use client"

import Link from "next/link"
import { ArrowRight, ClipboardList, Ticket } from "lucide-react"

import { UserAvatar } from "@/components/auth/UserAvatar"
import { useAuthSession } from "@/components/auth/AuthProvider"
import { Container } from "@/components/layout/Container"
import { roleLabel } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

const focusRing = "outline-none focus-visible:ring-3 focus-visible:ring-ring/30"

/**
 * Navigation placeholder only. No statistics, tables or role-specific
 * features are implemented in this phase.
 */
function DashboardPlaceholder({ area }: { area: "account" | "staff" }) {
  const { user } = useAuthSession()
  const staff = area === "staff"

  return (
    <section className="bg-surface-subtle">
      <Container className="py-10 lg:py-14">
        <div className="max-w-3xl">
          <p className="text-[12px] font-medium uppercase tracking-[0.18em] text-brand">
            {staff ? "Staff workspace" : "Your account"}
          </p>
          <h1 className="mt-3 font-heading text-[32px] font-medium leading-[1.15] tracking-[-0.02em] text-ink sm:text-[38px]">
            {staff ? "Staff dashboard" : "My bookings"}
          </h1>
          <p className="mt-2 text-[15px] leading-6 text-muted-foreground">
            {staff
              ? "Catalog and booking tools for operators and admins will live here."
              : "Your confirmed tickets and upcoming journeys will appear here."}
          </p>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-2xl border border-line bg-white p-6 sm:p-7">
            <span className="grid size-11 place-items-center rounded-xl bg-brand-tint text-brand">
              {staff ? (
                <ClipboardList aria-hidden className="size-5" strokeWidth={1.75} />
              ) : (
                <Ticket aria-hidden className="size-5" strokeWidth={1.75} />
              )}
            </span>
            <h2 className="mt-5 font-heading text-xl font-medium leading-7 text-ink">
              {staff ? "Workspace coming next" : "No bookings to show yet"}
            </h2>
            <p className="mt-2 max-w-md text-[14px] leading-6 text-muted-foreground">
              {staff
                ? "This is a protected placeholder for authorized staff accounts. No management features are available yet."
                : "Once booking is available, confirmed tickets will be listed here with their reference, journey and seat details."}
            </p>
            <Link
              href="/search"
              prefetch={false}
              className={cn(
                "mt-6 inline-flex h-10 items-center gap-1.5 rounded-lg border border-line-strong bg-white px-4 text-[14px] font-medium text-ink transition-colors hover:bg-surface-subtle",
                focusRing
              )}
            >
              {staff ? "View public site" : "Search trains"}
              <ArrowRight aria-hidden className="size-4" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="rounded-2xl border border-line bg-white p-6 sm:p-7">
            <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Signed in as
            </p>
            {user ? (
              <div className="mt-4 flex items-center gap-3">
                <UserAvatar user={user} size="lg" />
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-medium text-ink">
                    {user.name}
                  </p>
                  <p className="truncate text-[13px] text-muted-foreground">
                    {user.email}
                  </p>
                </div>
              </div>
            ) : null}
            <p className="mt-5 inline-flex items-center rounded-full bg-brand-tint px-3 py-1 text-[12px] font-medium text-brand">
              {user ? roleLabel(user.role) : "Account"}
            </p>
          </div>
        </div>

        <p className="mt-6 text-[12px] leading-5 text-muted-foreground">
          This page is a navigation placeholder. Dashboard features are added in
          a later roadmap task.
        </p>
      </Container>
    </section>
  )
}

export { DashboardPlaceholder }
