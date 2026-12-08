"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Loader2 } from "lucide-react"

import { AuthField } from "@/components/auth/AuthField"
import { AuthNotice } from "@/components/auth/AuthNotice"
import { PasswordChecklist } from "@/components/auth/PasswordChecklist"
import { PasswordField } from "@/components/auth/PasswordField"
import { useAuthSession } from "@/components/auth/AuthProvider"
import { Button } from "@/components/ui/button"
import {
  authClient,
  dashboardPath,
  normalizeRole,
} from "@/lib/auth-client"
import { describeSignUpError } from "@/lib/auth-errors"
import { validateSignUp, type SignUpErrors } from "@/lib/auth-validation"
import { cn } from "@/lib/utils"

type Values = {
  name: string
  email: string
  password: string
  confirmPassword: string
}

function SignUpForm() {
  const router = useRouter()
  const { enabled, refresh } = useAuthSession()
  const [values, setValues] = useState<Values>({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  })
  const [errors, setErrors] = useState<SignUpErrors>({})
  const [formError, setFormError] = useState<{
    message: string
    duplicateEmail: boolean
  } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const update = (field: keyof Values, value: string) => {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setFormError(null)
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors = validateSignUp(values)
    setErrors(nextErrors)
    setFormError(null)

    const firstInvalid = (
      ["name", "email", "password", "confirmPassword"] as const
    ).find((field) => nextErrors[field])
    if (firstInvalid) {
      const field = document.getElementById(`signup-${firstInvalid}`)
      field?.focus()
      return
    }

    if (!enabled) {
      setFormError({
        message:
          "Account creation isn't available in this environment yet. Please try again later.",
        duplicateEmail: false,
      })
      return
    }

    setSubmitting(true)
    try {
      // No role is sent: the server assigns `customer` to every new account.
      const result = await authClient.signUp.email({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      })

      if (result.error) {
        setFormError(describeSignUpError(result.error))
        return
      }

      const role = normalizeRole(
        (result.data?.user as { role?: unknown } | undefined)?.role
      )
      await refresh()
      router.push(dashboardPath(role))
      router.refresh()
    } catch {
      setFormError({
        message: "We couldn't reach the sign-up service. Please try again.",
        duplicateEmail: false,
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="grid gap-4">
      {!enabled ? (
        <AuthNotice>
          Authentication isn&apos;t configured in this environment. Forms can be
          checked locally, but no account will be created until the API is
          connected.
        </AuthNotice>
      ) : null}

      {formError ? (
        <AuthNotice tone="error">
          <p>{formError.message}</p>
          {formError.duplicateEmail ? (
            <Link href="/login" className="mt-1 font-medium underline underline-offset-2">
              Log in with that email instead
            </Link>
          ) : null}
        </AuthNotice>
      ) : null}

      <AuthField
        id="signup-name"
        name="name"
        label="Full name"
        autoComplete="name"
        placeholder="e.g. Ayesha Rahman"
        value={values.name}
        onChange={(event) => update("name", event.target.value)}
        error={errors.name}
        required
      />

      <AuthField
        id="signup-email"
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
        id="signup-password"
        name="password"
        label="Password"
        autoComplete="new-password"
        placeholder="At least 8 characters"
        value={values.password}
        onChange={(value) => update("password", value)}
        error={errors.password}
        hint={<PasswordChecklist value={values.password} />}
      />

      <PasswordField
        id="signup-confirmPassword"
        name="confirmPassword"
        label="Confirm password"
        autoComplete="new-password"
        placeholder="Re-enter your password"
        value={values.confirmPassword}
        onChange={(value) => update("confirmPassword", value)}
        error={errors.confirmPassword}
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
            Creating account…
          </>
        ) : (
          "Create account"
        )}
      </Button>

      <p className="text-center text-[12px] leading-5 text-muted-foreground">
        New accounts are created as customers. Staff access is assigned by an
        administrator.
      </p>
    </form>
  )
}

export { SignUpForm }
