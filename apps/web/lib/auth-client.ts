import { createAuthClient } from "better-auth/react"

/**
 * Better Auth client.
 *
 * - If NEXT_PUBLIC_API_URL is set, the client calls that API origin.
 * - If it is empty, the client uses the same origin (Next.js /api/auth).
 *
 * For this project, sign-in/sign-up runs through the Next.js auth route.
 */
const configuredOrigin = (process.env.NEXT_PUBLIC_API_URL ?? "").trim()

export const API_ORIGIN = configuredOrigin.replace(/\/+$/, "")
export const AUTH_ENABLED = process.env.NEXT_PUBLIC_AUTH_DISABLED !== "true"

export const authClient = createAuthClient(
  API_ORIGIN ? { baseURL: API_ORIGIN } : undefined
)

// Role display helpers (UI only).
// Real role security is enforced on the server in apps/web/lib/auth.ts.
export const ROLES = ["customer", "operator", "admin"] as const
export type Role = (typeof ROLES)[number]

const LEGACY_ROLES: Record<string, Role> = {
  customer: "customer",
  passenger: "customer",
  operator: "operator",
  admin: "admin",
}

export function normalizeRole(value: unknown): Role {
  if (typeof value !== "string") return "customer"
  return LEGACY_ROLES[value.toLowerCase()] ?? "customer"
}

export function isStaffRole(role: Role): boolean {
  return role === "operator" || role === "admin"
}

export function roleLabel(role: Role): string {
  if (role === "operator") return "Operator"
  if (role === "admin") return "Admin"
  return "Customer"
}

export function dashboardPath(role: Role): string {
  // Everyone goes to the same dashboard page.
  // The dashboard shows links based on role.
  if (role) return "/dashboard"
  return "/dashboard"
}

/** Only allow safe same-origin paths like /account/bookings. */
export function safeNextPath(
  value: string | null | undefined,
  fallback: string
): string {
  if (!value) return fallback
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback
  }
  if (value === "/login" || value === "/register") return fallback
  return value
}
