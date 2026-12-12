"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { useAuthSession } from "@/components/auth/AuthProvider"
import { Container } from "@/components/layout/Container"
import { roleLabel, type Role } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

type DashboardLink = {
  href: string
  label: string
}

// Links for each role
const linksByRole: Record<Role, DashboardLink[]> = {
  customer: [
    { href: "/dashboard", label: "Overview" },
    { href: "/dashboard/my-bookings", label: "My Bookings" },
    { href: "/dashboard/profile", label: "Profile" },
  ],
  operator: [
    { href: "/dashboard", label: "Overview" },
    { href: "/dashboard/trains", label: "Trains" },
    { href: "/dashboard/check-tickets", label: "Check Tickets" },
    { href: "/dashboard/profile", label: "Profile" },
  ],
  admin: [
    { href: "/dashboard", label: "Overview" },
    { href: "/dashboard/manage-users", label: "Manage Users" },
    { href: "/dashboard/trains", label: "Trains" },
    { href: "/dashboard/all-bookings", label: "All Bookings" },
    { href: "/dashboard/profile", label: "Profile" },
  ],
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const { user, status } = useAuthSession()

  // If user is not loaded yet, show a simple message.
  if (status === "loading") {
    return <p className="p-6">Loading...</p>
  }

  // If no user, show a simple message.
  if (!user) {
    return <p className="p-6">Please login to access the dashboard.</p>
  }

  const role = user.role
  const links = linksByRole[role]

  return (
    <section className="bg-surface-subtle">
      <Container className="py-8 lg:py-10">
        <div className="mb-6">
          <p className="text-[12px] font-medium uppercase tracking-[0.18em] text-brand">
            {roleLabel(role)} Dashboard
          </p>
          <h1 className="mt-2 font-heading text-[30px] font-medium tracking-[-0.02em] text-ink sm:text-[36px]">
            Welcome, {user.name}
          </h1>
          <p className="mt-2 text-[14px] leading-6 text-muted-foreground">
            This is your {roleLabel(role).toLowerCase()} dashboard.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="rounded-2xl border border-line bg-white p-3">
            <p className="px-3 pb-2 pt-2 text-[12px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Menu
            </p>

            <nav className="grid gap-1">
              {links.map((link) => {
                const isActive = pathname === link.href

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      "rounded-lg px-3 py-2 text-[14px] font-medium transition-colors",
                      isActive
                        ? "bg-brand-tint text-brand"
                        : "text-ink hover:bg-surface-subtle hover:text-brand"
                    )}
                  >
                    {link.label}
                  </Link>
                )
              })}
            </nav>
          </aside>

          <div className="min-w-0">{children}</div>
        </div>
      </Container>
    </section>
  )
}
