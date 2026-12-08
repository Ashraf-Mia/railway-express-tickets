"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"
import { Loader2 } from "lucide-react"

import { AuthField } from "@/components/auth/AuthField"
import { AuthNotice } from "@/components/auth/AuthNotice"
import { PasswordField } from "@/components/auth/PasswordField"
import { useAuthSession } from "@/components/auth/AuthProvider"
import { Button } from "@/components/ui/button"
import {
  authClient,
  dashboardPath,
  normalizeRole,
  safeNextPath,
} from "@/lib/auth-client"
import { describeSignInError } from "@/lib/auth-errors"
import {
  validateSignIn,
  type SignInErrors,
} from "@/lib/auth-validation"
import { cn } from "@/lib/utils"

type Values = { email: string; password: string }

function SignInForm() {
  const router = useRouter()
  const params = useSearchParams()
  const { enabled, refresh } = useAuthSession()
  const [values, setValues] = useState<Values>({ email: "", password: "" })
  const [errors, setErrors] = useState<SignInErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const update = (field: keyof Values, value: string) => {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setFormError(null)
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors = validateSignIn(values)
    setErrors(nextErrors)
    setFormError(null)

    const firstInvalid = (["email", "password"] as const).find(
      (field) => nextErrors[field]
    )
    if (firstInvalid) {
      document.getElementById(`login-${firstInvalid}`)?.focus()
      return
    }

    if (!enabled) {
      setFormError(
        "Sign-in isn't available in this environment yet. Please try again later."
      )
      return
    }

    setSubmitting(true)
    try {
      const result = await authClient.signIn.email({
        email: values.email.trim(),
        password: values.password,
      })

      if (result.error) {
        setFormError(describeSignInError(result.error))
        return
      }

      const role = normalizeRole(
        (result.data?.user as { role?: unknown } | undefined)?.role
      )
      await refresh()
      router.push(safeNextPath(params.get("next"), dashboardPath(role)))
      router.refresh()
    } catch {
      setFormError("We couldn't reach the sign-in service. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="grid gap-4">
      {!enabled ? (
        <AuthNotice>
          Authentication isn&apos;t configured in this environment. Forms can be
          checked locally, but no session will be created until the API is
          connected.
        </AuthNotice>
      ) : null}

      {formError ? <AuthNotice tone="error">{formError}</AuthNotice> : null}

      <AuthField
        id="login-email"
        name="email"
        type="email"
        inputMode="email"
        label="Email address"
        autoComplete="email"
        placeholder="you@example.com"
        value={values.email}
        onChange={(event) => update("email", event.target.value)}
        error={errors.email}
        required
      />

      <PasswordField
        id="login-password"
        name="password"
        label="Password"
        autoComplete="current-password"
        placeholder="Enter your password"
        value={values.password}
        onChange={(value) => update("password", value)}
        error={errors.password}
      />

      <Button
        type="submit"
        disabled={submitting}
        className={cn(
          "mt-1 h-11 w-full rounded-lg text-[15px] font-medium text-white",
          "bg-brand hover:bg-brand-hover focus-visible:ring-brand/40"
        )}
      >
        {submitting ? (
          <>
            <Loader2
              aria-hidden
              className="size-4 animate-spin motion-reduce:animate-none"
              strokeWidth={2}
            />
            Signing in…
          </>
        ) : (
          "Login"
        )}
      </Button>
    </form>
  )
}

export { SignInForm }
