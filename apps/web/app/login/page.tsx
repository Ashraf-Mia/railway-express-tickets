import type { Metadata } from "next"
import { Suspense } from "react"

import { AuthShell } from "@/components/auth/AuthShell"
import { SignInForm } from "@/components/auth/SignInForm"

export const metadata: Metadata = {
  title: "Login",
  description: "Sign in to your RailwayExpress account to manage your bookings.",
}

function SignInFallback() {
  return (
    <div className="grid gap-4" aria-hidden>
      {[0, 1].map((field) => (
        <div key={field} className="grid gap-1.5">
          <div className="h-4 w-28 rounded bg-surface-muted" />
          <div className="h-12 rounded-xl bg-surface-muted" />
        </div>
      ))}
      <div className="h-11 rounded-lg bg-surface-muted" />
    </div>
  )
}

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      description="Log in to continue to your bookings and tickets."
      footer={
        <p>
          New to RailwayExpress?{" "}
          <a href="/register" className="font-medium text-brand underline-offset-4 hover:underline">
            Create an account
          </a>
        </p>
      }
    >
      <Suspense fallback={<SignInFallback />}>
        <SignInForm />
      </Suspense>
    </AuthShell>
  )
}
