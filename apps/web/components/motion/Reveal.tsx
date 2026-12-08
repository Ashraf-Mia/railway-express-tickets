"use client"

import { motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

type RevealProps = {
  children: React.ReactNode
  className?: string
  /** Seconds before the animation starts. */
  delay?: number
  /** Starting offset in pixels. */
  y?: number
}

/**
 * Entrance animation for hero blocks: a short, calm fade-up.
 * Honours `prefers-reduced-motion` by rendering the final state immediately.
 */
function Reveal({ children, className, delay = 0, y = 18 }: RevealProps) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}

type FloatProps = {
  children: React.ReactNode
  className?: string
  /** Vertical travel in pixels. */
  amplitude?: number
  duration?: number
  delay?: number
}

/** Slow, continuous drift for a single floating element. */
function Float({
  children,
  className,
  amplitude = 7,
  duration = 6,
  delay = 0,
}: FloatProps) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      className={className}
      animate={reduceMotion ? undefined : { y: [0, -amplitude, 0] }}
      transition={
        reduceMotion
          ? undefined
          : { duration, delay, repeat: Infinity, ease: "easeInOut" }
      }
    >
      {children}
    </motion.div>
  )
}

/** The orange rule under the highlighted headline words, drawn on load. */
function AnimatedUnderline({ className }: { className?: string }) {
  const reduceMotion = useReducedMotion()

  return (
    <svg
      aria-hidden
      viewBox="0 0 300 12"
      preserveAspectRatio="none"
      className={cn("absolute -bottom-1 left-0 h-2.5 w-full", className)}
    >
      <motion.path
        d="M3 8.5C58 3.5 151 2.5 297 6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        initial={reduceMotion ? false : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.9, delay: 0.45, ease: EASE }}
      />
    </svg>
  )
}

export { AnimatedUnderline, Float, Reveal }
