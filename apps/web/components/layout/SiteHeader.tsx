"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { LayoutDashboard, Loader2, LogOut, Menu, X } from "lucide-react"

import { useAuthSession } from "@/components/auth/AuthProvider"
import { UserAvatar } from "@/components/auth/UserAvatar"
import { BrandLogo } from "@/components/layout/BrandLogo"
import { Container } from "@/components/layout/Container"
import { dashboardPath, roleLabel } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

/**
 * Destinations from the approved route map. The Figma nav also lists "Popular
 * routes", "How it works" and "Help"; those have no approved route yet, so the
 * nav stays limited to real destinations. Home lives on the logo mark.
 *
 * Routes ship in later roadmap tasks, so `prefetch={false}` keeps the console
 * clean without changing navigation behaviour.
 */
const NAV_LINKS = [
  { href: "/search", label: "Search trains" },
  { href: "/account/bookings", label: "My bookings" },
  { href: "/about", label: "About" },
] as const

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

const focusRing = "outline-none focus-visible:ring-3 focus-visible:ring-ring/30"

function SiteHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const { status, user, signOut } = useAuthSession()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  const dashboardHref = user ? dashboardPath(user.role) : "/account/bookings"
  const loading = status === "loading"

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  // Escape closes the sheet and returns focus to the trigger.
  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setOpen(false)
      menuButtonRef.current?.focus()
    }

    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [open])

  // Keep state in sync when the viewport grows past the mobile breakpoint.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)")
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false)
    }
    query.addEventListener("change", onChange)
    return () => query.removeEventListener("change", onChange)
  }, [])

  const handleSignOut = async () => {
    if (signingOut) return
    setSigningOut(true)
    try {
      await signOut()
      setOpen(false)
      // Leave any protected page; public pages simply re-render signed out.
      router.replace("/")
      router.refresh()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full border-b border-line transition-[background-color,box-shadow,backdrop-filter] duration-200",
        scrolled
          ? "bg-white/85 shadow-[0_10px_30px_-24px_rgba(17,17,17,0.45)] backdrop-blur-md"
          : "bg-white"
      )}
    >
      <Container className="flex h-[69px] items-center justify-between gap-4 lg:h-[79px]">
        <Link
          href="/"
          aria-label="RailwayExpress — home"
          className={cn("shrink-0 rounded-lg", focusRing)}
        >
          <BrandLogo size="sm" className="lg:hidden" />
          <BrandLogo className="hidden lg:inline-flex" />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = isActive(pathname, link.href)
            return (
              <Link
                key={link.href}
                href={link.href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex h-10 items-center rounded-md px-3 text-[15px] font-medium transition-colors duration-150",
                  focusRing,
                  active
                    ? "text-ink after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand"
                    : "text-muted-foreground hover:bg-surface-subtle hover:text-ink"
                )}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2">
          {loading ? (
            <span
              aria-hidden
              className="hidden h-9 w-36 animate-pulse rounded-full bg-surface-muted lg:block motion-reduce:animate-none"
            />
          ) : user ? (
            <div className="hidden items-center gap-1 lg:flex">
              <Link
                href={dashboardHref}
                prefetch={false}
                aria-label={`${user.name} — your dashboard`}
                className={cn(
                  "grid size-9 place-items-center rounded-full border border-line bg-white transition-colors hover:border-line-strong hover:bg-surface-subtle",
                  focusRing
                )}
              >
                <UserAvatar user={user} size="sm" />
              </Link>
              <Link
                href={dashboardHref}
                prefetch={false}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-[15px] font-medium text-ink transition-colors hover:bg-surface-subtle",
                  focusRing
                )}
              >
                <LayoutDashboard aria-hidden className="size-4" strokeWidth={1.75} />
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-md px-2.5 text-[15px] font-medium text-ink transition-colors hover:bg-surface-subtle disabled:opacity-60",
                  focusRing
                )}
              >
                {signingOut ? (
                  <Loader2
                    aria-hidden
                    className="size-4 animate-spin motion-reduce:animate-none"
                    strokeWidth={1.75}
                  />
                ) : (
                  <LogOut aria-hidden className="size-4" strokeWidth={1.75} />
                )}
                Logout
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-4 lg:flex">
              <Link
                href="/login"
                prefetch={false}
                className={cn(
                  "inline-flex h-10 items-center text-[15px] font-medium text-ink transition-colors hover:text-brand",
                  focusRing
                )}
              >
                Login
              </Link>
              <Link
                href="/register"
                prefetch={false}
                className={cn(
                  "inline-flex h-[42px] items-center justify-center rounded-lg border border-line-strong bg-white px-4 text-[15px] font-medium text-ink transition-colors hover:border-ink/25 hover:bg-surface-subtle",
                  focusRing
                )}
              >
                Register
              </Link>
            </div>
          )}

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            className={cn(
              "grid size-11 place-items-center rounded-lg border border-line-strong bg-white text-ink transition-colors hover:bg-surface-subtle lg:hidden",
              focusRing
            )}
          >
            {open ? (
              <X aria-hidden className="size-[22px]" />
            ) : (
              <Menu aria-hidden className="size-[22px]" />
            )}
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          </button>
        </div>
      </Container>

      <div
        id="mobile-nav"
        inert={!open}
        className={cn(
          "grid overflow-hidden border-line bg-white transition-[grid-template-rows] duration-300 ease-out lg:hidden",
          open ? "grid-rows-[1fr] border-t" : "grid-rows-[0fr]"
        )}
      >
        <div className="overflow-hidden">
          <Container className="pb-6 pt-3">
            <nav aria-label="Mobile">
              <ul className="flex flex-col gap-1">
                {NAV_LINKS.map((link) => {
                  const active = isActive(pathname, link.href)
                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        prefetch={false}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-11 items-center rounded-lg px-3 text-[15px] font-medium transition-colors",
                          focusRing,
                          active
                            ? "bg-brand-tint text-brand"
                            : "text-ink/80 hover:bg-surface-subtle hover:text-ink"
                        )}
                      >
                        {link.label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </nav>

            <div className="mt-4 grid gap-2 border-t border-line pt-4">
              {loading ? (
                <p className="px-3 text-[13px] text-muted-foreground">
                  Checking your session…
                </p>
              ) : user ? (
                <>
                  <div className="flex items-center gap-3 px-3 pb-2">
                    <UserAvatar user={user} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-ink">
                        {user.name}
                      </p>
                      <p className="text-[12px] text-muted-foreground">
                        {roleLabel(user.role)} account
                      </p>
                    </div>
                  </div>
                  <Link
                    href={dashboardHref}
                    prefetch={false}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand text-[15px] font-medium text-white transition-colors hover:bg-brand-hover",
                      focusRing
                    )}
                  >
                    <LayoutDashboard aria-hidden className="size-4" strokeWidth={1.75} />
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className={cn(
                      "inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-line-strong bg-white text-[15px] font-medium text-ink transition-colors hover:bg-surface-subtle disabled:opacity-60",
                      focusRing
                    )}
                  >
                    {signingOut ? (
                      <Loader2
                        aria-hidden
                        className="size-4 animate-spin motion-reduce:animate-none"
                        strokeWidth={1.75}
                      />
                    ) : (
                      <LogOut aria-hidden className="size-4" strokeWidth={1.75} />
                    )}
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    prefetch={false}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "inline-flex h-11 w-full items-center justify-center rounded-lg border border-line-strong bg-white text-[15px] font-medium text-ink transition-colors hover:bg-surface-subtle",
                      focusRing
                    )}
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    prefetch={false}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "inline-flex h-11 w-full items-center justify-center rounded-lg bg-brand text-[15px] font-medium text-white transition-colors hover:bg-brand-hover",
                      focusRing
                    )}
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </Container>
        </div>
      </div>
    </header>
  )
}

export { SiteHeader }
