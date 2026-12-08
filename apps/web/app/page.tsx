import type { Metadata } from "next"

import { HeroSection } from "@/components/domain/HeroSection"
import { SiteFooter } from "@/components/layout/SiteFooter"

export const metadata: Metadata = {
  title: "Book train tickets across Bangladesh",
  description:
    "Compare intercity trains, see live seats and pay securely. Hold your seats for 10 minutes and get your e-ticket by email.",
}

export default function HomePage() {
  return (
    <div className="flex min-h-svh flex-col">
      <div className="flex-1">
        <HeroSection />
      </div>
      <SiteFooter />
    </div>
  )
}
