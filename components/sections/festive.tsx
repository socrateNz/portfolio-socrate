"use client"

import { useEffect, useState, type ReactElement } from "react"
import { motion } from "framer-motion"
import { getActiveFestival, getFestivalOverride, type ActiveFestival, type Decoration } from "@/lib/festivals"

/** Current festival, resolved client-side (avoids hydration mismatches). Supports `?festival=<id>` for previews. */
export function useFestival() {
  const [festival, setFestival] = useState<ActiveFestival | null>(null)
  useEffect(() => {
    const override = getFestivalOverride(window.location.search)
    setFestival(override !== undefined ? override : getActiveFestival())
  }, [])
  return festival
}

const SantaHat = () => (
  <svg viewBox="0 0 120 100" width="100%" height="100%">
    {/* Cone, drooping to the right */}
    <path d="M14 78 C 26 46, 46 16, 76 10 C 92 7, 104 16, 108 32 C 96 24, 84 26, 78 36 C 70 50, 74 66, 86 78 Z" fill="#d62a35" />
    <path d="M78 36 C 70 50, 74 66, 86 78 L 70 78 C 62 64, 64 48, 78 36 Z" fill="#a81f2a" />
    {/* Fur band + pom-pom */}
    <rect x="6" y="70" width="88" height="20" rx="10" fill="#f5f5f5" />
    <circle cx="108" cy="36" r="10" fill="#f5f5f5" />
  </svg>
)

const BunnyEars = () => (
  <svg viewBox="0 0 120 100" width="100%" height="100%">
    {/* Left ear, slightly tilted */}
    <g transform="rotate(-14 40 92)">
      <ellipse cx="40" cy="48" rx="14" ry="44" fill="#f5f5f5" />
      <ellipse cx="40" cy="50" rx="7" ry="32" fill="#f4b6c8" />
    </g>
    {/* Right ear, folded tip */}
    <g transform="rotate(12 80 92)">
      <ellipse cx="80" cy="52" rx="14" ry="40" fill="#f5f5f5" />
      <ellipse cx="80" cy="55" rx="7" ry="28" fill="#f4b6c8" />
    </g>
    {/* Headband */}
    <rect x="16" y="84" width="88" height="12" rx="6" fill="#f5f5f5" />
  </svg>
)

const Crescent = () => (
  <svg viewBox="0 0 120 100" width="100%" height="100%">
    <defs>
      {/* Crescent = full moon minus an offset disc */}
      <mask id="festive-crescent-mask">
        <rect width="120" height="100" fill="white" />
        <circle cx="76" cy="42" r="36" fill="black" />
      </mask>
    </defs>
    <circle cx="58" cy="52" r="42" fill="#f2c14e" mask="url(#festive-crescent-mask)" />
    {/* Small star in the crescent's opening */}
    <path fill="#f2c14e" d="M86 30l3.2 7.6 8.2.7-6.2 5.4 1.9 8-7.1-4.3-7.1 4.3 1.9-8-6.2-5.4 8.2-.7Z" />
  </svg>
)

const CameroonFlag = () => (
  <svg viewBox="0 0 120 100" width="100%" height="100%">
    {/* Pole planted in the letter */}
    <rect x="22" y="6" width="5" height="92" rx="2.5" fill="#e6e6e6" />
    <circle cx="24.5" cy="6" r="4.5" fill="#fcd116" />
    {/* Vertical tricolour: green, red (with yellow star), yellow */}
    <g transform="translate(27 12)">
      <rect width="28" height="56" fill="#007a5e" />
      <rect x="28" width="28" height="56" fill="#ce1126" />
      <rect x="56" width="28" height="56" fill="#fcd116" />
      <path fill="#fcd116" d="M42 17l2.9 8.9h9.3l-7.5 5.5 2.9 8.9-7.6-5.5-7.6 5.5 2.9-8.9-7.5-5.5h9.3Z" />
    </g>
  </svg>
)

const DECORATIONS: Record<Decoration, { svg: () => ReactElement; rotate: number }> = {
  "santa-hat": { svg: SantaHat, rotate: 14 },
  "bunny-ears": { svg: BunnyEars, rotate: 4 },
  crescent: { svg: Crescent, rotate: -12 },
  "flag-cm": { svg: CameroonFlag, rotate: 6 },
}

/** Seasonal decoration that drops onto the last letter of the hero title once it has revealed. */
export function FestiveDecoration({ type }: { type: Decoration }) {
  const { svg: Svg, rotate } = DECORATIONS[type]
  return (
    <motion.div
      className={`festive-deco is-${type}`}
      aria-hidden="true"
      initial={{ y: "-120%", rotate: rotate - 40, opacity: 0 }}
      animate={{ y: "0%", rotate, opacity: 1 }}
      transition={{ delay: 1.5, type: "spring", stiffness: 140, damping: 11 }}
      whileHover={{ rotate: [rotate, rotate - 10, rotate + 6, rotate - 4, rotate], transition: { duration: 0.8 } }}
    >
      <Svg />
    </motion.div>
  )
}
