"use client"

import { createContext, useContext, useMemo, type ReactNode } from "react"

import {
  AUTH_ENABLED,
  authClient,
  normalizeRole,
  type Role,
} from "@/lib/auth-client"

export type AuthUser = {
  id: string
  name: string
  email: string
  image: string | null
  role: Role
}

export type AuthStatus =
  | "disabled"
  | "loading"
  | "authenticated"
  | "unauthenticated"

type AuthContextValue = {
  enabled: boolean
  status: AuthStatus
  user: AuthUser | null
  /** Refresh the session from Better Auth after a sign-in or sign-up. */
  refresh: () => Promise<void>
  /** Invalidate the Better Auth session on the server. */
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

const DISABLED_AUTH: AuthContextValue = {
  enabled: false,
  status: "disabled",
  user: null,
  refresh: async () => {},
  signOut: async () => {},
}

/** Read only the fields the UI needs; never infer a role from the client. */
function toAuthUser(raw: unknown): AuthUser | null {
  if (!raw || typeof raw !== "object") return null

  const value = raw as Record<string, unknown>
  const id = typeof value.id === "string" ? value.id : ""
  const email = typeof value.email === "string" ? value.email : ""
  if (!id && !email) return null

  const name =
    typeof value.name === "string" && value.name.trim()
      ? value.name
      : email.split("@")[0] || "Traveler"

  return {
    id,
    name,
    email,
    image: typeof value.image === "string" && value.image ? value.image : null,
    role: normalizeRole(value.role),
  }
}

function LiveAuthProvider({ children }: { children: ReactNode }) {
  const { data, isPending, refetch } = authClient.useSession()
  const user = useMemo(() => toAuthUser(data?.user), [data?.user])

  const status: AuthStatus =
    user !== null
      ? "authenticated"
      : isPending
        ? "loading"
        : "unauthenticated"

  const value = useMemo<AuthContextValue>(
    () => ({
      enabled: true,
      status,
      user,
      refresh: async () => {
        await refetch()
      },
      signOut: async () => {
        try {
          await authClient.signOut()
        } finally {
          await refetch()
        }
      },
    }),
    [status, user, refetch]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/**
 * The single source of session state for the navbar, auth forms and route
 * guards. Mounted once in the root layout so a sign-in updates the header
 * without a full reload.
 */
function AuthProvider({ children }: { children: ReactNode }) {
  if (!AUTH_ENABLED) {
    return (
      <AuthContext.Provider value={DISABLED_AUTH}>
        {children}
      </AuthContext.Provider>
    )
  }

  return <LiveAuthProvider>{children}</LiveAuthProvider>
}

function useAuthSession(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) {
    throw new Error("useAuthSession must be used inside <AuthProvider>.")
  }
  return value
}

export { AuthProvider, useAuthSession }
