// "Kya sookh gaya?" — the feedback loop (CLAUDE.md §3 P1-5, §5.5).
//
// THE IDEA
// Every rooftop is different: a shady wall, a windy corner, thick seams.
// When someone taps "Maine kapray daal diye" we remember the attempt. After
// the predicted finish we ask once: dry? still wet? dried early? Each answer
// nudges a per-fabric multiplier for THIS device by 8%, kept between 0.6 and
// 1.6. simulateDrying divides the drying rate by it, so "still wet" answers
// make future estimates longer and "dried early" answers make them shorter.
//
// The multipliers are never stored: they are re-derived from the answered
// attempts, so the history is the single source of truth. Everything here
// is pure; the storage lives in src/state/FeedbackContext.jsx (localStorage
// only — nothing leaves the phone).
import { FABRICS } from './drying.js'
import { toMinutes } from './time.js'

export const MULT_MIN = 0.6
export const MULT_MAX = 1.6
export const MULT_STEP = 0.08 // ±8% per answer
export const MIN_FOR_ACCURACY = 3
export const MAX_ATTEMPTS = 60 // keep localStorage small
export const ASK_WINDOW_H = 36 // don't ask about last week's kurta

export const ANSWERS = ['haan', 'geela', 'pehle']

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
const round3 = (x) => Math.round(x * 1000) / 1000

/** One answer applied to one multiplier. "haan" (dry on time) keeps it. */
export function nextMultiplier(current = 1, answer) {
  const m = Number.isFinite(current) && current > 0 ? current : 1
  if (answer === 'geela') return round3(clamp(m * (1 + MULT_STEP), MULT_MIN, MULT_MAX))
  if (answer === 'pehle') return round3(clamp(m * (1 - MULT_STEP), MULT_MIN, MULT_MAX))
  return round3(clamp(m, MULT_MIN, MULT_MAX))
}

/** Re-derive { fabric: multiplier } from answered attempts, oldest first. */
export function multipliersFrom(attempts = []) {
  const out = {}
  const answered = attempts.filter((a) => a.answer && FABRICS[a.fabric])
  answered.sort((a, b) => (a.answeredAt ?? 0) - (b.answeredAt ?? 0))
  for (const a of answered) out[a.fabric] = nextMultiplier(out[a.fabric] ?? 1, a.answer)
  return out
}

/**
 * Record "Maine kapray daal diye". A newer attempt for the same fabric
 * replaces an unanswered older one (you can't have the same kurta on the
 * line twice). Returns the new list.
 */
export function addAttempt(attempts = [], { fabric, start, predictedFinish, city }, createdAt = Date.now()) {
  if (!FABRICS[fabric] || !start || !predictedFinish) return attempts
  const kept = attempts.filter((a) => a.answer || a.fabric !== fabric)
  const attempt = { id: `${fabric}-${start}`, fabric, start, predictedFinish, city: city ?? '', createdAt }
  return [...kept, attempt].slice(-MAX_ATTEMPTS)
}

/** The unanswered attempt on the line for `fabric`, if any. */
export function activeAttempt(attempts = [], fabric) {
  return attempts.find((a) => !a.answer && a.fabric === fabric) ?? null
}

/**
 * The attempt to ask about now: unanswered, predicted finish already
 * passed, and not older than ASK_WINDOW_H. Oldest first.
 */
export function pendingFeedback(attempts = [], nowStamp) {
  const now = toMinutes(nowStamp)
  const due = attempts.filter((a) => {
    if (a.answer) return false
    const fin = toMinutes(a.predictedFinish)
    return fin <= now && now - fin <= ASK_WINDOW_H * 60
  })
  due.sort((a, b) => toMinutes(a.predictedFinish) - toMinutes(b.predictedFinish))
  return due[0] ?? null
}

export function answerAttempt(attempts = [], id, answer, answeredAt = Date.now()) {
  if (!ANSWERS.includes(answer)) return attempts
  return attempts.map((a) => (a.id === id && !a.answer ? { ...a, answer, answeredAt } : a))
}

/**
 * "Tumhari chhat par Chhat ki accuracy: 84% (12 me se 10 sahi)".
 * Sahi = the promise held: dry by the time we said ("haan") or earlier
 * ("pehle"). Only "abhi geela hai" counts as a miss.
 * `ready` is false until MIN_FOR_ACCURACY answers exist.
 */
export function accuracy(attempts = []) {
  const answered = attempts.filter((a) => ANSWERS.includes(a.answer))
  const correct = answered.filter((a) => a.answer !== 'geela').length
  const total = answered.length
  return {
    total,
    correct,
    pct: total ? Math.round((100 * correct) / total) : null,
    ready: total >= MIN_FOR_ACCURACY,
  }
}

/** Storage is untrusted: keep only well-formed attempts. */
export function sanitizeAttempts(raw) {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(
      (a) =>
        a && typeof a === 'object' && FABRICS[a.fabric] &&
        typeof a.start === 'string' && typeof a.predictedFinish === 'string' &&
        (a.answer === undefined || ANSWERS.includes(a.answer)),
    )
    .slice(-MAX_ATTEMPTS)
}
