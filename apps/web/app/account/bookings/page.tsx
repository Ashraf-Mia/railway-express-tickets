import type { Metadata } from "next"

import { RequireAuth } from "@/components/auth/RequireAuth"
import { DashboardPlaceholder } from "@/components/dashboard/DashboardPlaceholder"

export const metadata: Metadata = {
  title: "My bookings",
  description: "Your RailwayExpress bookings and tickets.",
}

export default function BookingsPage() {
  return (
    <RequireAuth>
      <DashboardPlaceholder area="account" />
    </RequireAuth>
  )
}
