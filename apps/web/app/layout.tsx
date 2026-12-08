import type { Metadata } from "next"
import { Inter, Manrope } from "next/font/google"

import "./globals.css"
import { AuthProvider } from "@/components/auth/AuthProvider"
import { SiteHeader } from "@/components/layout/SiteHeader"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
})

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
})

export const metadata: Metadata = {
  title: {
    default: "Railway Express — Book train tickets across Bangladesh",
    template: "%s · Railway Express",
  },
  description:
    "Search intercity departures, hold your seats for 10 minutes, pay securely with SSLCommerz and get your e-ticket by email.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(inter.variable, manrope.variable)}
    >
      <body className="min-h-svh bg-background font-sans text-foreground antialiased">
        {/* Dark mode is not an approved MVP requirement yet — one theme until it is. */}
        <ThemeProvider
          defaultTheme="light"
          enableSystem={false}
          forcedTheme="light"
        >
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-white focus:shadow-lg"
          >
            Skip to content
          </a>
          <AuthProvider>
            <SiteHeader />
            <main id="main-content">{children}</main>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
