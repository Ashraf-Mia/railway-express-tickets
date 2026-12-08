/** Turn Better Auth errors into short, non-enumerating user messages. */

type AuthErrorLike = {
  code?: unknown
  message?: unknown
  status?: unknown
}

function readError(error: unknown): AuthErrorLike {
  if (!error || typeof error !== "object") return {}
  return error as AuthErrorLike
}

function codeOf(error: unknown): string {
  const { code } = readError(error)
  return typeof code === "string" ? code.toLowerCase() : ""
}

function messageOf(error: unknown): string {
  const { message } = readError(error)
  return typeof message === "string" ? message.toLowerCase() : ""
}

function isNetworkError(error: unknown): boolean {
  const message = messageOf(error)
  return (
    message.includes("failed to fetch") ||
    message.includes("networkerror") ||
    message.includes("network request")
  )
}

export type SignUpFailure = { message: string; duplicateEmail: boolean }

export function describeSignUpError(error: unknown): SignUpFailure {
  const code = codeOf(error)
  const message = messageOf(error)

  if (
    code.includes("already_exists") ||
    message.includes("already exists") ||
    message.includes("already registered")
  ) {
    return {
      message: "An account with this email already exists.",
      duplicateEmail: true,
    }
  }

  if (code.includes("invalid_email") || message.includes("invalid email")) {
    return {
      message: "Enter a valid email address.",
      duplicateEmail: false,
    }
  }

  if (
    code.includes("password") ||
    (message.includes("password") && message.includes("characters"))
  ) {
    return {
      message:
        "Password must have at least 8 characters, an uppercase letter, a lowercase letter and a number.",
      duplicateEmail: false,
    }
  }

  if (isNetworkError(error)) {
    return {
      message: "We couldn't reach the sign-up service. Please try again.",
      duplicateEmail: false,
    }
  }

  return {
    message: "We couldn't create your account. Please try again.",
    duplicateEmail: false,
  }
}

export function describeSignInError(error: unknown): string {
  const code = codeOf(error)
  const message = messageOf(error)

  if (
    code.includes("invalid") ||
    message.includes("invalid email or password") ||
    message.includes("invalid credentials") ||
    message.includes("not found")
  ) {
    return "Email or password is incorrect."
  }

  if (code.includes("not_verified") || message.includes("verify your email")) {
    return "Verify your email address before signing in."
  }

  if (isNetworkError(error)) {
    return "We couldn't reach the sign-in service. Please try again."
  }

  return "We couldn't sign you in. Please try again."
}
