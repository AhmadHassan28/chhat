// "Kab tak chahiye?" — deadline planner (CLAUDE.md §3 P0-2, §5.4). Pure.
//
// Question: "I need the school uniform dry by tomorrow 8 AM. When should I
// wash it?" We try every half-hour start from now (rounded up) while it is
// daylight, simulate drying with the same engine as the Today card, and keep
// the starts that finish before the deadline without rain on the way.
//   latestStart   = the last moment you can still hang it (procrastinator's answer)
//   earliestStart = the first good moment (careful person's answer)
// All times are naive local stamps "YYYY-MM-DDTHH:MM" (Pakistan time).

import { simulateDrying, FABRICS } from './drying.js'
import { fromMinutes, toMinutes } from './time.js'

export const STEP_MIN = 30

/** Item presets: what people actually wash against a deadline. */
export const ITEMS = {
  halke: { fabric: 'halke' },
  mota: { fabric: 'mota' },
  jeans: { fabric: 'jeans' },
  kambal: { fabric: 'kambal' },
  uniform: { fabric: 'mota' },
  jora: { fabric: 'mota', shade: true }, // shaadi ka jora: delicate, dry in shade
}
export const ITEM_ORDER = ['uniform', 'jora', 'halke', 'mota', 'jeans', 'kambal']

/** Round a stamp up to the next half hour (exact half hours stay). */
export function roundUpToStep(stamp, step = STEP_MIN) {
  const m = toMinutes(stamp)
  return fromMinutes(Math.ceil(m / step) * step)
}

/** The hour row whose interval contains minute `m` (rows cover the preceding hour). */
function rowAt(hours, m) {
  const end = Math.floor(m / 60) * 60 + 60
  return hours.find((h) => toMinutes(h.time) === end)
}

/**
 * @param hours      normalized forecast hours
 * @param fabric     'halke' | 'mota' | 'jeans' | 'kambal'
 * @param deadline   "YYYY-MM-DDTHH:MM"
 * @param now        "YYYY-MM-DDTHH:MM"
 * @returns {{ possible, reason, messageKey, latestStart, finishAt, earliestStart, earliestFinish }}
 *   reason: 'ok' | 'past' | 'noDaylight' | 'rain' | 'tooSlow'
 */
export function planForDeadline(hours, fabric, deadline, now, multipliers = {}) {
  if (!FABRICS[fabric]) throw new Error(`Unknown fabric: ${fabric}`)
  const empty = { latestStart: null, finishAt: null, earliestStart: null, earliestFinish: null }
  const dl = toMinutes(deadline)
  const startMin = toMinutes(roundUpToStep(now))

  if (dl <= toMinutes(now)) return { ...empty, possible: false, reason: 'past', messageKey: 'deadline.past' }

  const valid = []
  let sawDaylight = false
  let sawRain = false
  for (let m = startMin; m < dl; m += STEP_MIN) {
    const row = rowAt(hours, m)
    if (!row) break // forecast ran out
    if (row.isDay !== 1) continue
    sawDaylight = true
    const start = fromMinutes(m)
    const sim = simulateDrying(hours, start, fabric, multipliers)
    if (sim.interruptedByRain && rainBetween(hours, m, dl)) sawRain = true
    if (!sim.finishTime || sim.interruptedByRain) continue
    if (toMinutes(sim.finishTime) <= dl) valid.push({ start, finish: sim.finishTime })
  }

  if (valid.length === 0) {
    const reason = !sawDaylight ? 'noDaylight' : sawRain ? 'rain' : 'tooSlow'
    return { ...empty, possible: false, reason, messageKey: 'deadline.impossible' }
  }
  const last = valid[valid.length - 1]
  const first = valid[0]
  return {
    possible: true,
    reason: 'ok',
    messageKey: 'deadline.ok',
    latestStart: last.start,
    finishAt: last.finish,
    earliestStart: first.start,
    earliestFinish: first.finish,
  }
}

/** Is any hour between minute `from` and `to` rainy? */
function rainBetween(hours, from, to) {
  return hours.some((h) => {
    const end = toMinutes(h.time)
    return end > from && end - 60 < to && ((h.rainProb ?? 0) >= 50 || (h.rain ?? 0) > 0.1)
  })
}

/** Deadline chip presets relative to "now" (date part of `now`). */
export function presetDeadline(id, nowStamp) {
  const date = nowStamp.slice(0, 10)
  const day = (n) => fromMinutes(toMinutes(`${date}T00:00`) + n * 1440).slice(0, 10)
  switch (id) {
    case 'aajShaam':
      return `${date}T18:00`
    case 'kalSubah':
      return `${day(1)}T08:00`
    case 'parson':
      return `${day(2)}T08:00`
    default:
      return null
  }
}
export const DEADLINE_PRESETS = ['aajShaam', 'kalSubah', 'parson']
