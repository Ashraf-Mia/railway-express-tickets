import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Staff dashboard",
  description: "RailwayExpress admin dashboard.",
}

export default function StaffPage() {
  return (
    <div className="rounded-2xl border border-line bg-white p-6 sm:p-7">
      <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        Overview
      </p>
      <h2 className="mt-3 font-heading text-2xl font-medium tracking-[-0.02em] text-ink">
        Welcome to the admin dashboard
      </h2>
      <p className="mt-2 max-w-2xl text-[14px] leading-6 text-muted-foreground">
        This dashboard is a simple starting point. You can manage user roles now.
        Trains, bookings, and other admin pages will be added one by one.
      </p>

      <div className="mt-6">
        <Link
          href="/staff/users"
          className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-[14px] font-medium text-white transition-colors hover:bg-brand-hover"
        >
          Manage user roles
        </Link>
      </div>
    </div>
  )
}
