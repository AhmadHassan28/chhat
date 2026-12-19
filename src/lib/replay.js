// Din ka Replay (CLAUDE.md §3 P2-1) — the data behind the animation.
//
// The scene shows the day 08:00–18:00 on one rooftop: kurta (halke), jeans
// and kambal hung at the card's best start time. For every 10-minute frame
// we work out how dry each item is (water evaporated ÷ water needed, using
// exactly the engine's hourly rates, so the scene can never disagree with
// the card) and what the sky is doing. Pure; the UI only interpolates.
import { FABRICS, hourIcon, hourlyDryingRate, simulateDrying } from './drying.js'
import { fromMinutes, toMinutes } from './time.js'

export const REPLAY_FROM = '08:00'
export const REPLAY_TO = '18:00'
export const REPLAY_STEP = 10 // minutes per frame
export const REPLAY_ITEMS = [
  { id: 'kurta', fabric: 'halke' },
  { id: 'jeans', fabric: 'jeans' },
  { id: 'kambal', fabric: 'kambal' },
]
const HOUR = 60

/** Water evaporated (mm-equivalent) between `from` and `to` (minutes). */
function evaporated(hours, from, to, mult) {
  let done = 0
  for (const h of hours) {
    const end = toMinutes(h.time)
    const begin = end - HOUR // rows describe the preceding hour
    const a = Math.max(begin, from)
    const b = Math.min(end, to)
    if (b <= a) continue
    done += hourlyDryingRate(h, mult).rate * ((b - a) / HOUR)
  }
  return done
}

/** The sky during minute `m`: the row whose interval contains it. */
function skyAt(hours, m) {
  const row = hours.find((h) => m >= toMinutes(h.time) - HOUR && m < toMinutes(h.time))
  if (!row) return 'night'
  return hourIcon(row, hourlyDryingRate(row).reasons)
}

/**
 * @param hours    normalized forecast hours
 * @param dateISO  the day to replay
 * @param hangAt   "YYYY-MM-DDTHH:MM" when the washing goes up
 * @returns {{
 *   date, hangAt, from, to,
 *   frames: Array<{ time, sky, dry: { kurta, jeans, kambal } }>,  // dry 0…1
 *   finish: { kurta, jeans, kambal },  // stamp, or null if not dry by REPLAY_TO
 *   first: { id, time } | null         // the first item to dry today
 * }}
 */
export function replayDay(hours, dateISO, hangAt, multipliers = {}) {
  const from = toMinutes(`${dateISO}T${REPLAY_FROM}`)
  const to = toMinutes(`${dateISO}T${REPLAY_TO}`)
  const hang = toMinutes(hangAt)
  const frames = []
  for (let m = from; m <= to; m += REPLAY_STEP) {
    const dry = {}
    for (const { id, fabric } of REPLAY_ITEMS) {
      const mult = multipliers?.[fabric] ?? 1
      const done = m <= hang ? 0 : evaporated(hours, hang, m, mult)
      dry[id] = Math.min(1, Math.round((done / FABRICS[fabric]) * 1000) / 1000)
    }
    frames.push({ time: fromMinutes(m), sky: skyAt(hours, m), dry })
  }
  const finish = {}
  for (const { id, fabric } of REPLAY_ITEMS) {
    const sim = simulateDrying(hours, hangAt, fabric, multipliers)
    finish[id] = sim.finishTime && toMinutes(sim.finishTime) <= to ? sim.finishTime : null
  }
  const done = REPLAY_ITEMS.filter(({ id }) => finish[id]).sort(
    (a, b) => toMinutes(finish[a.id]) - toMinutes(finish[b.id]),
  )
  const first = done.length ? { id: done[0].id, time: finish[done[0].id] } : null
  return { date: dateISO, hangAt, from: fromMinutes(from), to: fromMinutes(to), frames, finish, first }
}

/** Smooth value between frames for a slider position p in [0, 1]. */
export function frameAt(replay, p) {
  const n = replay.frames.length - 1
  const x = Math.min(n, Math.max(0, p * n))
  const i = Math.floor(x)
  const j = Math.min(n, i + 1)
  const k = x - i
  const A = replay.frames[i]
  const B = replay.frames[j]
  const dry = {}
  for (const id of Object.keys(A.dry)) dry[id] = A.dry[id] + (B.dry[id] - A.dry[id]) * k
  const minute = toMinutes(A.time) + REPLAY_STEP * k
  return { time: fromMinutes(Math.round(minute)), minute, sky: k < 0.5 ? A.sky : B.sky, dry }
}
