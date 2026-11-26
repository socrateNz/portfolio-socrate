/**
 * Seasonal theming for the hero: which festival is on, when it started and when it ends.
 *
 * Each festival is a predicate "is this day part of it?". The start/end of the
 * current window are found by walking day by day from today, so the same logic
 * works for fixed dates (Christmas), computed dates (Easter) and lunar dates
 * (Ramadan, Tabaski) without hard-coding any year.
 *
 * Islamic dates use the browser's Umm al-Qura calendar (Intl). Real start dates
 * depend on moon sighting and can differ by a day locally.
 */

export type FestivalId = "christmas" | "easter" | "ramadan" | "tabaski" | "national-day"
export type Decoration = "santa-hat" | "bunny-ears" | "crescent" | "flag-cm"
export type ParticleMode = "default" | "snow" | "stars" | "flag"

export interface Festival {
  id: FestivalId
  label: string
  decoration: Decoration
  particles: ParticleMode
  /** Is this calendar day part of the festival window? */
  includes: (date: Date) => boolean
}

export interface ActiveFestival extends Omit<Festival, "includes"> {
  start: Date
  /** Last day of the window (inclusive) */
  end: Date
}

const DAY = 24 * 60 * 60 * 1000

/** Noon local time, so DST shifts never push us onto the wrong day */
const atNoon = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12)
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY)

/* ---------- Easter (Meeus/Jones/Butcher algorithm, Gregorian calendar) ---------- */
export function easterSunday(year: number): Date {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(year, month - 1, day, 12)
}

/* ---------- Hijri (Islamic) calendar via Intl ---------- */
let hijriFormat: Intl.DateTimeFormat | null | undefined
function hijri(date: Date): { month: number; day: number } | null {
  if (hijriFormat === undefined) {
    try {
      hijriFormat = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric" })
    } catch {
      hijriFormat = null // very old browser: Islamic festivals are simply skipped
    }
  }
  if (!hijriFormat) return null
  const parts = hijriFormat.formatToParts(date)
  const month = Number(parts.find((p) => p.type === "month")?.value)
  const day = Number(parts.find((p) => p.type === "day")?.value)
  return Number.isFinite(month) && Number.isFinite(day) ? { month, day } : null
}

/* ---------- Festivals, in priority order if two ever overlap ---------- */
export const FESTIVALS: Festival[] = [
  {
    id: "christmas",
    label: "Noël & Nouvel An",
    decoration: "santa-hat",
    particles: "snow",
    // Nov 25 → Jan 6 (Epiphany)
    includes: (d) => {
      const m = d.getMonth()
      const day = d.getDate()
      return (m === 10 && day >= 25) || m === 11 || (m === 0 && day <= 6)
    },
  },
  {
    id: "ramadan",
    label: "Ramadan & Aïd el-Fitr",
    decoration: "crescent",
    particles: "stars",
    // The whole month of Ramadan (9) + the 3 days of Eid al-Fitr (Shawwal 1–3)
    includes: (d) => {
      const h = hijri(d)
      return !!h && (h.month === 9 || (h.month === 10 && h.day <= 3))
    },
  },
  {
    id: "tabaski",
    label: "Tabaski (Aïd el-Kébir)",
    decoration: "crescent",
    particles: "stars",
    // Day of Arafah (Dhu al-Hijjah 9) → end of Tashriq days (13)
    includes: (d) => {
      const h = hijri(d)
      return !!h && h.month === 12 && h.day >= 9 && h.day <= 13
    },
  },
  {
    id: "national-day",
    label: "Fête nationale (20 mai)",
    decoration: "flag-cm",
    particles: "flag",
    // Cameroon National Day: May 18 → May 21 (lead-up, the day itself, the day after)
    includes: (d) => d.getMonth() === 4 && d.getDate() >= 18 && d.getDate() <= 21,
  },
  {
    id: "easter",
    label: "Pâques",
    decoration: "bunny-ears",
    particles: "default",
    // Palm Sunday → Easter Monday
    includes: (d) => {
      const easter = easterSunday(d.getFullYear())
      const t = atNoon(d).getTime()
      return t >= addDays(easter, -7).getTime() && t <= addDays(easter, 1).getTime()
    },
  },
]

/** Walk from `date` while `includes` stays true, to find where the window starts/ends */
function windowAround(festival: Festival, date: Date) {
  const MAX_DAYS = 60 // longest window is Ramadan + Eid ≈ 33 days
  let start = date
  let end = date
  for (let i = 0; i < MAX_DAYS && festival.includes(addDays(start, -1)); i++) start = addDays(start, -1)
  for (let i = 0; i < MAX_DAYS && festival.includes(addDays(end, 1)); i++) end = addDays(end, 1)
  return { start, end }
}

/** The festival happening on `date`, with its computed start and end date, or null */
export function getActiveFestival(date: Date = new Date()): ActiveFestival | null {
  const day = atNoon(date)
  const festival = FESTIVALS.find((f) => f.includes(day))
  if (!festival) return null
  const { includes: _ignored, ...rest } = festival
  return { ...rest, ...windowAround(festival, day) }
}

/** A festival as if it were happening today (for previews) */
export function previewFestival(id: FestivalId): ActiveFestival | null {
  const festival = FESTIVALS.find((f) => f.id === id)
  if (!festival) return null
  const { includes: _ignored, ...rest } = festival
  const today = atNoon(new Date())
  return { ...rest, start: today, end: today }
}

/** Preview helper: `?festival=ramadan` forces a festival, `?festival=none` disables them */
export function getFestivalOverride(search: string): ActiveFestival | null | undefined {
  const id = new URLSearchParams(search).get("festival")
  if (!id) return undefined
  if (id === "none") return null
  return FESTIVALS.some((f) => f.id === id) ? previewFestival(id as FestivalId) : undefined
}
