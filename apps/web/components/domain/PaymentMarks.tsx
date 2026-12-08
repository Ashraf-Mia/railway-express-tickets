import Image from "next/image"
import { Landmark } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * Accepted payment methods, styled as the small white tiles in the Figma
 * design (34 × 24, 4 px radius). bKash/Nagad/Rocket use the real brand PNGs
 * extracted from the file; card brands and net banking are rendered as neutral
 * marks because their vectors were not exported as standalone images.
 *
 * The list is presentation only — payment is SSLCommerz hosted checkout, so no
 * card fields or brand UI is implied beyond "we accept this".
 */
const IMAGE_MARKS = [
  { key: "bkash", label: "bKash", src: "/pay-bkash.png", width: 210, height: 96 },
  { key: "nagad", label: "Nagad", src: "/pay-nagad.png", width: 274, height: 96 },
  { key: "rocket", label: "Rocket", src: "/pay-rocket.png", width: 152, height: 96 },
] as const

const MARKS = [
  ...IMAGE_MARKS.map((mark) => ({
    key: mark.key,
    label: mark.label,
    node: (
      <Image
        src={mark.src}
        alt=""
        width={mark.width}
        height={mark.height}
        className="h-3 w-auto max-w-[26px] object-contain"
      />
    ),
  })),
  {
    key: "visa",
    label: "Visa",
    node: (
      <span
        aria-hidden
        className="text-[7px] font-bold italic leading-none tracking-[-0.02em] text-[#1A1F71]"
      >
        VISA
      </span>
    ),
  },
  {
    key: "mastercard",
    label: "Mastercard",
    node: (
      <span aria-hidden className="flex items-center">
        <span className="size-2.5 rounded-full bg-[#EB001B]" />
        <span className="-ml-1 size-2.5 rounded-full bg-[#F79E1B]" />
      </span>
    ),
  },
  {
    key: "amex",
    label: "American Express",
    node: (
      <span
        aria-hidden
        className="text-[6.5px] font-bold leading-none tracking-[-0.01em] text-[#016FD0]"
      >
        AMEX
      </span>
    ),
  },
  {
    key: "netbanking",
    label: "Net banking",
    node: <Landmark aria-hidden className="size-3.5 text-brand" strokeWidth={2} />,
  },
]

function PaymentMarks({
  count = 7,
  tone = "default",
  className,
}: {
  count?: number
  /** `inverse` keeps the label legible on the dark hero photo. */
  tone?: "default" | "inverse"
  className?: string
}) {
  return (
    <ul
      aria-label="Accepted payment methods"
      className={cn("flex flex-wrap items-center gap-1.5", className)}
    >
      {MARKS.slice(0, count).map((mark) => (
        <li
          key={mark.key}
          className={cn(
            "flex h-6 w-[34px] items-center justify-center rounded-[4px] border bg-white",
            tone === "inverse" ? "border-white/20" : "border-line"
          )}
        >
          {mark.node}
          <span className="sr-only">{mark.label}</span>
        </li>
      ))}
    </ul>
  )
}

export { PaymentMarks }
