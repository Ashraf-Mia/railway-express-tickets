import { Check } from "lucide-react"

import { HeroImage } from "@/components/domain/HeroImage"
import { PaymentMarks } from "@/components/domain/PaymentMarks"
import { SearchForm } from "@/components/domain/SearchForm"
import { Reveal } from "@/components/motion/Reveal"
import { Container } from "@/components/layout/Container"
import { cn } from "@/lib/utils"

const HIGHLIGHTS = ["No overbooking, ever", "Instant PNR on payment"] as const

function CheckItem({ children, tone }: { children: React.ReactNode; tone: "light" | "dark" }) {
  return (
    <li
      className={cn(
        "inline-flex items-center gap-1.5 text-[13px] font-medium leading-4",
        tone === "light" ? "text-white" : "text-muted-foreground"
      )}
    >
      <Check
        aria-hidden
        className={cn("size-4 shrink-0", tone === "light" ? "text-white" : "text-brand")}
        strokeWidth={2.25}
      />
      {children}
    </li>
  )
}

/**
 * Landing hero. One responsive tree: the Figma desktop composition (photo
 * backdrop, centred copy, white booking bar) below `lg`, and the Figma mobile
 * composition (white field, pill, headline, perforated ticket) above it.
 */
function HeroSection() {
  return (
    <section aria-labelledby="hero-heading" className="relative isolate bg-white">
      <HeroImage className="hidden lg:block" />

      <div className="relative z-10">
        <Container className="pt-6 lg:pt-0">
          <div className="mx-auto flex max-w-[42.5rem] flex-col items-start lg:min-h-[34rem] lg:items-center lg:justify-center lg:pt-4">
            <Reveal className="lg:hidden">
              <span className="inline-flex h-8 items-center gap-2 rounded-full bg-brand-tint-strong px-3.5 text-[13px] font-medium leading-4 text-brand">
                <Check aria-hidden className="size-3.5" strokeWidth={2.5} />
                Instant PNR · Secure SSLCommerz payment
              </span>
            </Reveal>

            <Reveal delay={0.05} className="hidden lg:block">
              <div className="flex flex-col items-center gap-2">
                <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
                  {HIGHLIGHTS.map((item) => (
                    <CheckItem key={item} tone="light">
                      {item}
                    </CheckItem>
                  ))}
                </ul>
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-medium leading-4 text-white">
                    Pay with
                  </span>
                  <PaymentMarks count={5} tone="inverse" />
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <h1
                id="hero-heading"
                className="mt-4 max-w-[42.5rem] text-balance font-heading text-[2.5rem] font-medium leading-[1.1] tracking-[-0.02em] text-ink lg:mt-6 lg:text-center lg:text-[60px] lg:leading-[64px] lg:text-white"
              >
                Book your Bangladesh train seat in minutes.
              </h1>
            </Reveal>

            <Reveal delay={0.16}>
              <p className="mt-3 max-w-[29rem] text-base leading-6 text-muted-foreground lg:mt-4 lg:max-w-[28.75rem] lg:text-center lg:text-lg lg:leading-7 lg:text-white">
                Compare intercity trains, see live seats in every class and pay
                securely. No queues at the counter.
              </p>
            </Reveal>
          </div>
        </Container>

        <Container className="pb-10 pt-7 lg:pt-0">
          <Reveal delay={0.22}>
            <SearchForm />
          </Reveal>
        </Container>

        <Container className="pb-10 lg:hidden">
          <div className="flex flex-col gap-3">
            <span className="text-[13px] font-medium leading-4 text-muted-foreground">
              Pay with
            </span>
            <PaymentMarks />
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {HIGHLIGHTS.map((item) => (
                <CheckItem key={item} tone="dark">
                  {item}
                </CheckItem>
              ))}
            </ul>
          </div>
        </Container>
      </div>
    </section>
  )
}

export { HeroSection }
