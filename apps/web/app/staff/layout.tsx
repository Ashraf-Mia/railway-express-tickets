import Link from "next/link"

import { Container } from "@/components/layout/Container"
import { cn } from "@/lib/utils"

const links = [
  { href: "/staff", label: "Overview" },
  { href: "/staff/users", label: "User roles" },
]

export default function StaffLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <section className="bg-surface-subtle">
      <Container className="py-8 lg:py-10">
        <div className="mb-6">
          <p className="text-[12px] font-medium uppercase tracking-[0.18em] text-brand">
            Admin dashboard
          </p>
          <h1 className="mt-2 font-heading text-[30px] font-medium tracking-[-0.02em] text-ink sm:text-[36px]">
            RailwayExpress dashboard
          </h1>
          <p className="mt-2 text-[14px] leading-6 text-muted-foreground">
            Manage staff access here. More admin pages will be added later.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="rounded-2xl border border-line bg-white p-3">
            <p className="px-3 pb-2 pt-2 text-[12px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Admin links
            </p>
            <nav aria-label="Dashboard" className="grid gap-1">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "rounded-lg px-3 py-2 text-[14px] font-medium text-ink transition-colors",
                    "hover:bg-surface-subtle hover:text-brand",
                    "outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <p className="mt-4 border-t border-line px-3 pt-4 text-[12px] leading-5 text-muted-foreground">
              Protected access will be added later.
            </p>
          </aside>

          <div className="min-w-0">{children}</div>
        </div>
      </Container>
    </section>
  )
}
