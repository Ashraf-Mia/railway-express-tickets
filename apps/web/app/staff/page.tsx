import type { Metadata } from "next"

import { RequireAuth } from "@/components/auth/RequireAuth"
import { DashboardPlaceholder } from "@/components/dashboard/DashboardPlaceholder"

export const metadata: Metadata = {
  title: "Staff dashboard",
  description: "Protected RailwayExpress workspace for operators and admins.",
}

export default function StaffPage() {
  return (
    <RequireAuth allow={["operator", "admin"]}>
      <DashboardPlaceholder area="staff" />
    </RequireAuth>
  )
}
