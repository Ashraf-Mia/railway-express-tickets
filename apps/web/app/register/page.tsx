import type { Metadata } from "next"
import Link from "next/link"

import { AuthShell } from "@/components/auth/AuthShell"
import { SignUpForm } from "@/components/auth/SignUpForm"

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create a RailwayExpress customer account to book train tickets.",
}

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your account"
      description="Sign up to book seats, pay securely and keep your tickets in one place."
      footer={
        <p>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-brand underline-offset-4 hover:underline">
            Login
          </Link>
        </p>
      }
    >
      <SignUpForm />
    </AuthShell>
  )
}
