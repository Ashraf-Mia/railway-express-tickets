/**
 * Local, presentational validation for the Better Auth forms. This gives clear
 * inline feedback before a request; the server remains responsible for the
 * authoritative checks.
 */

export type SignUpErrors = Partial<
  Record<"name" | "email" | "password" | "confirmPassword", string>
>
export type SignInErrors = Partial<Record<"email" | "password", string>>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const PASSWORD_RULES = [
  { key: "length", label: "At least 8 characters" },
  { key: "upper", label: "One uppercase letter" },
  { key: "lower", label: "One lowercase letter" },
  { key: "number", label: "One number" },
] as const

export function passwordChecks(value: string) {
  return {
    length: value.length >= 8,
    upper: /[A-Z]/.test(value),
    lower: /[a-z]/.test(value),
    number: /[0-9]/.test(value),
  }
}

export function isPasswordValid(value: string): boolean {
  return Object.values(passwordChecks(value)).every(Boolean)
}

export function validateName(value: string): string | undefined {
  const name = value.trim()
  if (!name) return "Enter your full name."
  if (name.length < 2) return "Name must be at least 2 characters."
  if (name.length > 80) return "Name must be 80 characters or fewer."
  return undefined
}

export function validateEmail(value: string): string | undefined {
  const email = value.trim()
  if (!email) return "Enter your email address."
  if (!EMAIL_PATTERN.test(email)) return "Enter a valid email address."
  if (email.length > 254) return "Email address is too long."
  return undefined
}

export function validatePassword(value: string): string | undefined {
  if (!value) return "Enter a password."
  if (!isPasswordValid(value)) {
    return "Use at least 8 characters with an uppercase letter, a lowercase letter and a number."
  }
  return undefined
}

export function validateSignUp(values: {
  name: string
  email: string
  password: string
  confirmPassword: string
}): SignUpErrors {
  const errors: SignUpErrors = {}

  const nameError = validateName(values.name)
  const emailError = validateEmail(values.email)
  const passwordError = validatePassword(values.password)

  if (nameError) errors.name = nameError
  if (emailError) errors.email = emailError
  if (passwordError) errors.password = passwordError
  if (!values.confirmPassword) {
    errors.confirmPassword = "Confirm your password."
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = "Passwords do not match."
  }

  return errors
}

export function validateSignIn(values: {
  email: string
  password: string
}): SignInErrors {
  const errors: SignInErrors = {}

  const emailError = validateEmail(values.email)
  if (emailError) errors.email = emailError
  if (!values.password) errors.password = "Enter your password."

  return errors
}
