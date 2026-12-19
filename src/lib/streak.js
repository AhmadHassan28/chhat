// Hafte ki dhoop: how many of the coming days are good laundry days, and the
// longest run of them in a row. Pure; used by the Week page.
export const GOOD_DAY = 6 // same threshold as the national big number

export function weekStreak(scores, threshold = GOOD_DAY) {
  let good = 0
  let run = 0
  let best = 0
  const marks = scores.map((s) => {
    const ok = Number.isFinite(s) && s >= threshold
    if (ok) {
      good++
      run++
      best = Math.max(best, run)
    } else run = 0
    return ok
  })
  return { good, total: scores.length, bestRun: best, marks }
}
