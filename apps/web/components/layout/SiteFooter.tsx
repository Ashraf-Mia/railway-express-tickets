import Link from "next/link"
import { ArrowRight, Lock } from "lucide-react"

import { PaymentMarks } from "@/components/domain/PaymentMarks"
import { BrandLogo } from "@/components/layout/BrandLogo"
import { Container } from "@/components/layout/Container"
import { cn } from "@/lib/utils"

const focusRing = "rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30"

const LINK_COLUMNS = [
  {
    title: "Travel",
    links: [
      { href: "/search", label: "Search trains" },
      { href: "/account/bookings", label: "My bookings" },
      { href: "/register", label: "Create an account" },
    ],
  },
  {
    title: "Popular routes",
    links: [
      { href: "/search?from=Dhaka&to=Chattogram", label: "Dhaka → Chattogram" },
      { href: "/search?from=Dhaka&to=Cox%27s%20Bazar", label: "Dhaka → Cox's Bazar" },
      { href: "/search?from=Dhaka&to=Sylhet", label: "Dhaka → Sylhet" },
      { href: "/search?from=Dhaka&to=Rajshahi", label: "Dhaka → Rajshahi" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Log in" },
      { href: "/register", label: "Create an account" },
      { href: "/account/bookings", label: "My bookings" },
    ],
  },
  {
    title: "Company",
    links: [{ href: "/about", label: "About" }],
  },
] as const

/**
 * Landing-page footer from the Figma file: brand + search CTA on top, four
 * link columns, the accepted-payment row with the SSLCommerz note, and a
 * tinted legal bar.
 *
 * The Figma newsletter form is intentionally omitted — it has no approved
 * backend or requirement in MVP — so the right side carries a direct
 * "Search trains" action instead.
 */
function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white">
      <Container className="py-14 lg:py-16">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-[26rem]">
            <Link
              href="/"
              aria-label="RailwayExpress — home"
              className={cn("inline-flex", focusRing)}
            >
              <BrandLogo size="sm" />
            </Link>
            <p className="mt-4 text-base leading-6 text-muted-foreground">
              Book intercity train seats across Bangladesh in a few taps.
              Real-time seat availability, secure payment and an instant PNR
              ticket.
            </p>
          </div>

          <div className="max-w-[26rem] lg:text-right">
            <p className="font-heading text-[17px] font-medium leading-6 text-ink">
              Ready to find your seat?
            </p>
            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              Compare intercity departures and hold your seats while you pay.
            </p>
            <Link
              href="/search"
              prefetch={false}
              className={cn(
                "mt-4 inline-flex h-[42px] items-center justify-center gap-2 rounded-lg bg-brand px-5 text-[15px] font-medium text-white transition-colors hover:bg-brand-hover",
                focusRing
              )}
            >
              Search trains
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
        </div>

        <nav
          aria-label="Footer"
          className="mt-12 grid grid-cols-2 gap-x-8 gap-y-10 border-t border-line pt-10 sm:grid-cols-4"
        >
          {LINK_COLUMNS.map((column) => (
            <div key={column.title}>
              <p className="text-[13px] font-medium leading-4 text-muted-foreground">
                {column.title}
              </p>
              <ul className="mt-3 flex flex-col gap-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      prefetch={false}
                      className={cn(
                        "text-base leading-6 text-ink transition-colors hover:text-brand",
                        focusRing
                      )}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="mt-10 flex flex-col gap-5 border-t border-line pt-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[13px] font-medium leading-4 text-muted-foreground">
              Payments
            </span>
            <PaymentMarks />
          </div>
          <p className="inline-flex items-center gap-2 text-sm leading-5 text-muted-foreground">
            <Lock aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
            Processed by SSLCommerz · No overbooking, ever
          </p>
        </div>
      </Container>

      <div className="border-t border-line bg-surface-subtle">
        <Container className="flex flex-col gap-2 py-5 text-sm leading-5 text-muted-foreground md:flex-row md:items-center md:justify-between">
          <p>
            © 2026 RailwayExpress. Independent booking platform, not affiliated
            with Bangladesh Railway.
          </p>
          <p>Photos: Wikimedia Commons contributors (CC BY-SA / CC BY / CC0)</p>
        </Container>
      </div>
    </footer>
  )
}

export { SiteFooter }
