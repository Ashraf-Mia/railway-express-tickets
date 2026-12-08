"use client"

import Image from "next/image"
import { motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

/**
 * Desktop hero backdrop: the carriage-window photograph, full bleed, with a
 * slow scale-in and a dark scrim concentrated behind the centred copy.
 *
 * The photograph is decorative; the headline and subcopy carry the meaning, so
 * the image is hidden from assistive technology. It is also hidden below `lg`,
 * where the Figma design uses a plain white hero with the perforated ticket.
 */
function HeroImage({ className }: { className?: string }) {
  const reduceMotion = useReducedMotion()

  return (
    <div aria-hidden className={cn("absolute inset-0 overflow-hidden", className)}>
      <motion.div
        className="absolute inset-0"
        initial={reduceMotion ? false : { opacity: 0, scale: 1.06 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.6, ease: EASE }}
      >
        <Image
          src="/hero-railway.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      </motion.div>

      {/* Figma's flat 30% black, then a radial scrim that protects the copy. */}
      <div className="absolute inset-0 bg-black/30" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_58%_62%_at_50%_44%,rgba(6,26,18,0.64)_0%,rgba(6,26,18,0.34)_48%,rgba(6,26,18,0.58)_100%)]" />
    </div>
  )
}

export { HeroImage }
