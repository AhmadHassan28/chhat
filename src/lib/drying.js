// ════════════════════════════════════════════════════════════════════
// Chhat drying engine (CLAUDE.md §5) — plain-English science
// ════════════════════════════════════════════════════════════════════
//
// THE IDEA
// A wet kurta on a rooftop line dries the way any wet surface does: water
// evaporates. How fast depends on four things — sunshine (energy), how dry
// the air is (vapour pressure deficit, VPD), wind (carries moist air away)
// and temperature. Agricultural scientists already combine exactly these
// into one number: FAO-56 Penman-Monteith reference evapotranspiration,
// ET0, in millimetres of water per hour. New Zealand's MetService calls
// Penman-Monteith the best model for drying washing. So:
//
//     drying rate  =  ET0  ×  real-life rooftop corrections
//
// and each fabric needs a certain amount of "evaporation" (mm-equivalent of
// water) before it is dry. A kurta needs little, a blanket needs a lot.
//
// IMPORTANT TIMING DETAIL
// Open-Meteo hourly ET0, radiation and rain are totals/means of the
// PRECEDING hour: the row stamped 13:00 describes 12:00–13:00. (Checked on
// real Lahore data: sunset 17:02, yet the 17:00 row still has 41 W/m² of
// sun.) So every row here is treated as the interval [time − 1 h, time).
//
// Everything in this file is a pure function: same input, same output, no
// network, no dates from the device. Tests live in tests/drying.test.js.
// All results are ANDAZA (estimates), never guarantees.

import { toMinutes, fromMinutes } from './time.js'

// ── Tunable constants ───────────────────────────────────────────────

/** Water to evaporate before each fabric counts as dry, in mm-equivalent
 *  of ET0. Calibrated (Prompt 2) on a real sunny Lahore day, 19 Dec 2026,
 *  hung at 11:00: halke ≈ 2.3 h, mota ≈ 3.1 h, jeans ≈ 4.7 h, kambal needs
 *  a second day. Re-tune with the Sunday rooftop test. */
export const FABRICS = {
  halke: 0.62, // lawn / cotton kurta, dupatta
  mota: 0.8, // thick kameez, towel, school uniform
  jeans: 1.0,
  kambal: 2.0, // washed blanket
}
export const FABRIC_ORDER = ['halke', 'mota', 'jeans', 'kambal']

/** Sum of drying rates from 09:00 to 17:00 that earns a 10/10 day. */
export const D_GOOD = 1.6

export const RAIN_PROB_LIMIT = 50 // % — at or above this, nothing goes on the line
export const RAIN_MM_LIMIT = 0.1 // mm in the hour
export const NIGHT_FACTOR = 0.35 // no sun, cold, dew forming
export const VERY_HUMID_RH = 90
export const VERY_HUMID_FACTOR = 0.2
export const FOG_FACTOR = 0.3 // still, saturated, dim: Punjab winter dhund

/** When ET0 is missing we rebuild it from VPD, wind and sunshine.
 *  CLAUDE.md first suggested 0.6·VPD·(1+0.15·wind) + 0.0015·radiation, but
 *  on real Lahore data that was ~5× larger than true ET0. Same formula
 *  shape, coefficients least-squares fitted to Open-Meteo ET0 (77 daytime
 *  hours, mean error 0.008 mm/h). */
export const FALLBACK_VPD_COEF = 0.02
export const FALLBACK_RAD_COEF = 0.00055

const HOUR = 60 // minutes

// Reason keys (UI turns these into chips via i18n)
export const REASONS = {
  rain: 'baarish',
  night: 'raat',
  humid: 'nami',
  fog: 'dhund',
  sun: 'dhoop',
  wind: 'hawa',
}

// ── 5.1 One hour on the line ────────────────────────────────────────

const isRainy = (h) => (h.rainProb ?? 0) >= RAIN_PROB_LIMIT || (h.rain ?? 0) > RAIN_MM_LIMIT

/**
 * Drying rate for one hour row (mm-equivalent per hour) plus the reasons.
 * `fabricMultiplier` > 1 means "this fabric dries slower on your roof"
 * (learned from feedback, §3 P1-5): the rate is divided by it, which is the
 * same as needing more water evaporated.
 */
export function hourlyDryingRate(hour, fabricMultiplier = 1) {
  const reasons = []
  if (isRainy(hour)) return { rate: 0, reasons: [REASONS.rain] }

  const windMs = (hour.wind ?? 0) / 3.6
  let base
  if (Number.isFinite(hour.et0)) {
    base = Math.max(0, hour.et0)
  } else {
    // Rebuild ET0: dry air × wind, plus sunshine.
    base =
      FALLBACK_VPD_COEF * Math.max(0, hour.vpd ?? 0) * (1 + 0.15 * windMs) +
      FALLBACK_RAD_COEF * Math.max(0, hour.radiation ?? 0)
  }

  let rate = base
  if (hour.isDay === 0) {
    rate *= NIGHT_FACTOR
    reasons.push(REASONS.night)
  }
  if ((hour.rh ?? 0) >= VERY_HUMID_RH) {
    rate *= VERY_HUMID_FACTOR
    reasons.push(REASONS.humid)
  }
  // Fog-like: saturated, still and dim at the same time.
  if ((hour.rh ?? 0) >= 85 && (hour.wind ?? 0) < 5 && (hour.radiation ?? 0) < 100 && hour.isDay !== 0) {
    rate *= FOG_FACTOR
    reasons.push(REASONS.fog)
  }
  // Good-news chips
  if ((hour.radiation ?? 0) > 400) reasons.push(REASONS.sun)
  if ((hour.wind ?? 0) >= 8 && (hour.wind ?? 0) <= 30) reasons.push(REASONS.wind)

  const mult = Number.isFinite(fabricMultiplier) && fabricMultiplier > 0 ? fabricMultiplier : 1
  return { rate: rate / mult, reasons }
}

// ── 5.3 Simulation ─────────────────────────────────────────────────

/**
 * Hang `fabric` at `startTime` ("YYYY-MM-DDTHH:MM") and accumulate drying
 * hour by hour (partial hours interpolated linearly) until the fabric's
 * requirement is met.
 * Returns { finishTime | null, hoursNeeded | null, interruptedByRain }.
 * finishTime is null when it won't dry within the forecast we have.
 * If rain falls on the way we assume the washing is brought in and hung
 * again — it doesn't get wetter, it just stops drying.
 */
export function simulateDrying(hours, startTime, fabric, multipliers = {}) {
  const need = FABRICS[fabric]
  if (!need) throw new Error(`Unknown fabric: ${fabric}`)
  const mult = multipliers?.[fabric] ?? 1
  const start = toMinutes(startTime)
  let done = 0
  let interruptedByRain = false

  for (const h of hours) {
    const end = toMinutes(h.time)
    const begin = end - HOUR
    if (end <= start) continue
    const from = Math.max(begin, start)
    const fraction = (end - from) / HOUR
    const { rate, reasons } = hourlyDryingRate(h, mult)
    if (reasons.includes(REASONS.rain)) interruptedByRain = true
    const gain = rate * fraction
    if (done + gain >= need && rate > 0) {
      const minutesInto = ((need - done) / rate) * HOUR
      const finish = from + minutesInto
      return {
        finishTime: fromMinutes(finish),
        hoursNeeded: round2((finish - start) / HOUR),
        interruptedByRain,
      }
    }
    done += gain
  }
  return { finishTime: null, hoursNeeded: null, interruptedByRain }
}

// ── Day report ──────────────────────────────────────────────────────

/** Rows whose interval lies inside [fromH:00, toH:00) on `dateISO`. */
function rowsBetween(hours, dateISO, fromH, toH) {
  return hours.filter((h) => {
    if (!h.time.startsWith(dateISO)) return false
    const hh = Number(h.time.slice(11, 13))
    return hh > fromH && hh <= toH // row hh covers (hh-1 → hh)
  })
}

export function bandFor(score) {
  if (score >= 7) return 'high'
  if (score >= 4) return 'mid'
  if (score >= 1) return 'low'
  return 'none'
}

/** Icon for the hour strip. */
export function hourIcon(hour, reasons) {
  if (reasons.includes(REASONS.rain)) return 'rain'
  if (reasons.includes(REASONS.fog)) return 'fog'
  if (hour.isDay === 0) return 'night'
  if ((hour.cloud ?? 0) >= 70 && (hour.radiation ?? 0) < 250) return 'cloud'
  return 'sun'
}

/**
 * Everything the "Aaj ka Dhulai" card needs for one date.
 * @returns {{
 *   date, score, band, D, rainCapped,
 *   bestWindow: { start, end } | null,
 *   bringInBy, perFabric: { [fabric]: { finishTime, hoursNeeded, dryToday } },
 *   reasons: string[], strip: Array<{ time, rate, reasons, icon, best }>
 * }}
 */
export function dayLaundryReport(hours, dateISO, multipliers = {}, day = null) {
  const today = hours.filter((h) => h.time.startsWith(dateISO))

  // Score: total drying 09:00–17:00 against a good day.
  const window = rowsBetween(hours, dateISO, 9, 17)
  const D = window.reduce((s, h) => s + hourlyDryingRate(h).rate, 0)
  let score = clamp(Math.round((10 * D) / D_GOOD), 0, 10)
  const rainCapped = rowsBetween(hours, dateISO, 10, 16).some(isRainy)
  if (rainCapped) score = Math.min(score, 2)

  // Bring in by: earlier of sunset − 30 min, or the start of the first
  // afternoon hour that turns damp (rh ≥ 80) or rainy.
  const sunset = day?.sunset ?? null
  let bringIn = sunset ? toMinutes(sunset) - 30 : toMinutes(`${dateISO}T17:00`)
  for (const h of today) {
    const begin = toMinutes(h.time) - HOUR
    if (begin < toMinutes(`${dateISO}T12:00`)) continue
    if ((h.rh ?? 0) >= 80 || isRainy(h)) {
      bringIn = Math.min(bringIn, begin)
      break
    }
  }
  const bringInBy = fromMinutes(bringIn)

  // Best window: start (08:00–15:00, hourly) that dries "mota" fastest
  // without rain. Ties go to the earlier start.
  let best = null
  for (let hh = 8; hh <= 15; hh++) {
    const start = `${dateISO}T${String(hh).padStart(2, '0')}:00`
    if (toMinutes(start) >= bringIn) break
    const sim = simulateDrying(hours, start, 'mota', multipliers)
    if (!sim.finishTime || sim.interruptedByRain) continue
    if (!best || sim.hoursNeeded < best.hoursNeeded) best = { start, end: sim.finishTime, hoursNeeded: sim.hoursNeeded }
  }
  const bestWindow = best ? { start: best.start, end: best.end } : null

  // Per fabric, hung at the best start (or 11:00 if there is no good window).
  const hangAt = bestWindow?.start ?? `${dateISO}T11:00`
  const perFabric = {}
  for (const f of FABRIC_ORDER) {
    const sim = simulateDrying(hours, hangAt, f, multipliers)
    perFabric[f] = {
      finishTime: sim.finishTime,
      hoursNeeded: sim.hoursNeeded,
      dryToday: Boolean(sim.finishTime) && toMinutes(sim.finishTime) <= bringIn && !sim.interruptedByRain,
    }
  }

  // Hour strip 07:00–19:00 (by start hour) and the day's "Kyun?" chips.
  const strip = today
    .filter((h) => {
      // rows 08..20 = the hours that START at 07:00 … 19:00
      const hh = Number(h.time.slice(11, 13))
      return hh >= 8 && hh <= 20
    })
    .map((h) => {
      const { rate, reasons } = hourlyDryingRate(h)
      const t = toMinutes(h.time)
      const inBest =
        bestWindow && t > toMinutes(bestWindow.start) && t - HOUR < toMinutes(bestWindow.end)
      return { time: h.time, rate: round3(rate), reasons, icon: hourIcon(h, reasons), best: Boolean(inBest) }
    })
  const counts = {}
  window.forEach((h) => hourlyDryingRate(h).reasons.forEach((r) => (counts[r] = (counts[r] || 0) + 1)))
  const reasons = Object.keys(counts)
    .filter((r) => r !== REASONS.night)
    .sort((a, b) => counts[b] - counts[a])

  return { date: dateISO, score, band: bandFor(score), D: round3(D), rainCapped, bestWindow, bringInBy, perFabric, reasons, strip }
}

// ── Razai ka din (sun-airing, not washing) ──────────────────────────

/** Best day this week to put the razai in the sun: most hours with strong
 *  sun (> 350 W/m²), dry air (rh < 70) and no rain. Null if no day has any. */
export function weekRazaiDay(hours, days) {
  let best = null
  for (const d of days) {
    const good = hours.filter(
      (h) => h.time.startsWith(d.date) && h.isDay === 1 && (h.radiation ?? 0) > 350 && (h.rh ?? 100) < 70 && !isRainy(h),
    )
    if (good.length === 0) continue
    const avgRh = good.reduce((s, h) => s + h.rh, 0) / good.length
    const cand = { date: d.date, goodHours: good.length, avgRh: Math.round(avgRh) }
    if (!best || cand.goodHours > best.goodHours || (cand.goodHours === best.goodHours && cand.avgRh < best.avgRh)) {
      best = cand
    }
  }
  return best
}

// ── helpers ─────────────────────────────────────────────────────────
function clamp(x, lo, hi) {
  return Math.min(hi, Math.max(lo, x))
}
function round2(x) {
  return Math.round(x * 100) / 100
}
function round3(x) {
  return Math.round(x * 1000) / 1000
}
