import { Check, Lock, ShieldCheck } from "lucide-react"

import { BrandLogo } from "@/components/layout/BrandLogo"
import { Container } from "@/components/layout/Container"

const ASSURANCES = [
  "10-minute hold while you pay",
  "Seats auto-allotted — no overbooking",
  "Instant e-ticket by email",
] as const

/**
 * Editorial split layout from §7.9 of the design system: quiet brand panel on
 * desktop, single-column form on mobile. The form area owns all interactivity.
 */
function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string
  description: string
  children: React.ReactNode
  footer?: React.ReactNode
}) {
  return (
    <section className="bg-surface-subtle">
      <Container className="py-6 sm:py-10 lg:py-12">
        <div className="mx-auto grid max-w-[68rem] overflow-hidden rounded-2xl border border-line bg-white shadow-[0_30px_60px_-48px_rgba(17,17,17,0.45)] lg:grid-cols-[1.02fr_1fr]">
          <aside className="relative hidden flex-col justify-between overflow-hidden bg-brand-deep p-10 text-white lg:flex xl:p-12">
            <span
              aria-hidden
              className="pointer-events-none absolute -right-28 -top-28 size-[22rem] rounded-full border border-white/10"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute -bottom-36 -left-24 size-[24rem] rounded-full border border-white/10"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute right-10 top-36 size-24 rounded-full bg-brand-gold/10"
            />

            <div className="relative">
              <BrandLogo tone="inverse" />
              <p className="mt-14 text-[12px] font-medium uppercase tracking-[0.18em] text-brand-gold-soft">
                RailwayExpress
              </p>
              <h2 className="mt-3 max-w-[27rem] font-heading text-[34px] font-medium leading-[1.15] tracking-[-0.02em] xl:text-[38px]">
                Your journey starts with one simple booking.
              </h2>
              <p className="mt-4 max-w-[26rem] text-[15px] leading-6 text-white/70">
                Compare intercity departures, hold your seats and travel with a
                confirmed ticket in your account.
              </p>
            </div>

            <div className="relative mt-10">
              <ul className="grid gap-3">
                {ASSURANCES.map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-[14px] leading-5">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/10 text-brand-gold-soft">
                      <Check aria-hidden className="size-3.5" strokeWidth={2.5} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-10 flex items-center gap-2 border-t border-white/15 pt-5 text-[13px] leading-5 text-white/60">
                <ShieldCheck aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
                Payments verified through SSLCommerz before confirmation
              </p>
            </div>
          </aside>

          <div className="p-6 sm:p-8 lg:p-10 xl:p-12">
            <div className="mx-auto w-full max-w-[26rem] lg:mx-0">
              <p className="flex items-center gap-1.5 text-[12px] font-medium uppercase tracking-[0.16em] text-brand">
                <Lock aria-hidden className="size-3.5" strokeWidth={2} />
                Secure account access
              </p>
              <h1 className="mt-3 font-heading text-[28px] font-medium leading-[1.2] tracking-[-0.02em] text-ink">
                {title}
              </h1>
              <p className="mt-2 text-[14px] leading-6 text-muted-foreground">
                {description}
              </p>

              <div className="mt-7">{children}</div>

              {footer ? (
                <div className="mt-7 border-t border-line pt-5 text-[14px] leading-6 text-muted-foreground">
                  {footer}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}

export { AuthShell }
