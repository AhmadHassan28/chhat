import { describe, expect, it } from 'vitest'
import { planForDeadline, presetDeadline, roundUpToStep, ITEMS, ITEM_ORDER } from '../src/lib/deadline.js'
import { simulateDrying } from '../src/lib/drying.js'
import { normalizeForecast } from '../src/lib/api.js'
import { toMinutes } from '../src/lib/time.js'
import demoRaw from '../src/data/demo-lahore-forecast.json'

// Same synthetic clear Lahore-like day as the drying tests.
const ET0 = { 8: 0.02, 9: 0.08, 10: 0.16, 11: 0.23, 12: 0.28, 13: 0.28, 14: 0.22, 15: 0.16, 16: 0.09, 17: 0.02 }
const RAD = { 8: 34, 9: 150, 10: 314, 11: 421, 12: 479, 13: 477, 14: 350, 15: 248, 16: 169, 17: 41 }
function day(date, override = () => ({})) {
  return Array.from({ length: 24 }, (_, hh) => {
    const isDay = hh >= 7 && hh <= 17 ? 1 : 0
    const base = {
      time: `${date}T${String(hh).padStart(2, '0')}:00`, rh: 60, wind: 6, rainProb: 0, rain: 0,
      radiation: RAD[hh] ?? 0, vpd: 0.7, et0: ET0[hh] ?? 0, isDay,
    }
    return { ...base, ...override(hh, base) }
  })
}
const D1 = '2026-12-20'
const D2 = '2026-12-21'
const D3 = '2026-12-22'
const week = [...day(D1), ...day(D2), ...day(D3)]
const t = (s) => toMinutes(s)

describe('planForDeadline (§5.4)', () => {
  it('met on a sunny day: latest start finishes before the deadline', () => {
    const p = planForDeadline(week, 'halke', `${D1}T18:00`, `${D1}T08:10`)
    expect(p.possible).toBe(true)
    expect(p.messageKey).toBe('deadline.ok')
    expect(t(p.finishAt)).toBeLessThanOrEqual(t(`${D1}T18:00`))
    expect(t(p.earliestStart)).toBe(t(`${D1}T08:30`)) // now rounded up
    expect(t(p.latestStart)).toBeGreaterThan(t(p.earliestStart))
    // half an hour later would be too late
    const later = simulateDrying(week, `${p.latestStart.slice(0, 11)}${addHalf(p.latestStart)}`, 'halke')
    expect(!later.finishTime || t(later.finishTime) > t(`${D1}T18:00`)).toBe(true)
  })

  it('deadline before any daylight → impossible (noDaylight)', () => {
    const p = planForDeadline(week, 'halke', `${D2}T06:00`, `${D1}T20:00`)
    expect(p.possible).toBe(false)
    expect(p.reason).toBe('noDaylight')
    expect(p.messageKey).toBe('deadline.impossible')
  })

  it('rain blocks the afternoon: only morning starts survive', () => {
    // rain from 13:00 on: mota hung early dries by ~12:40, later starts get rained on
    const wet = [...day(D1, (hh) => (hh >= 14 && hh <= 17 ? { rainProb: 80, rain: 2 } : {})), ...day(D2), ...day(D3)]
    const p = planForDeadline(wet, 'mota', `${D1}T18:00`, `${D1}T08:00`)
    expect(p.possible).toBe(true)
    expect(t(p.finishAt)).toBeLessThanOrEqual(t(`${D1}T13:00`))
    expect(t(p.latestStart)).toBeLessThanOrEqual(t(`${D1}T09:30`))
    const dry = planForDeadline(week, 'mota', `${D1}T18:00`, `${D1}T08:00`)
    expect(t(p.latestStart)).toBeLessThan(t(dry.latestStart))
  })

  it('rain from late morning → impossible because of rain', () => {
    const wet = [...day(D1, (hh) => (hh >= 12 && hh <= 17 ? { rainProb: 80, rain: 2 } : {})), ...day(D2), ...day(D3)]
    const p = planForDeadline(wet, 'mota', `${D1}T18:00`, `${D1}T08:00`)
    expect(p).toMatchObject({ possible: false, reason: 'rain', messageKey: 'deadline.impossible' })
  })

  it('kambal needs two days', () => {
    expect(planForDeadline(week, 'kambal', `${D1}T18:00`, `${D1}T08:00`).possible).toBe(false)
    const p = planForDeadline(week, 'kambal', `${D2}T18:00`, `${D1}T08:00`)
    expect(p.possible).toBe(true)
    expect(p.earliestStart.startsWith(D1)).toBe(true)
    expect(p.finishAt.startsWith(D2)).toBe(true)
  })

  it('rain AFTER the deadline is not blamed', () => {
    const lateRain = [...day(D1, (h, b) => ({ et0: b.et0 * 0.2 })), ...day(D2, () => ({ rainProb: 90, rain: 3 }))]
    const p = planForDeadline(lateRain, 'jeans', `${D1}T18:00`, `${D1}T08:00`)
    expect(p.reason).toBe('tooSlow')
  })

  it('a deadline in the past is handled gracefully', () => {
    const p = planForDeadline(week, 'halke', `${D1}T09:00`, `${D1}T10:00`)
    expect(p).toMatchObject({ possible: false, reason: 'past', messageKey: 'deadline.past', latestStart: null })
  })

  it('too slow on a weak day → tooSlow', () => {
    const grey = day(D1, (h, b) => ({ et0: b.et0 * 0.2 }))
    const p = planForDeadline(grey, 'jeans', `${D1}T18:00`, `${D1}T08:00`)
    expect(p).toMatchObject({ possible: false, reason: 'tooSlow' })
  })

  it('works on the real Lahore snapshot: uniform by tomorrow 8 AM', () => {
    const f = normalizeForecast(demoRaw, {})
    const d0 = f.days[0].date
    const d1 = f.days[1].date
    const p = planForDeadline(f.hours, ITEMS.uniform.fabric, `${d1}T08:00`, `${d0}T09:15`)
    expect(p.possible).toBe(true)
    expect(p.latestStart.startsWith(d0)).toBe(true)
  })
})

describe('helpers', () => {
  it('rounds up to the next half hour', () => {
    expect(roundUpToStep('2026-12-20T10:01')).toBe('2026-12-20T10:30')
    expect(roundUpToStep('2026-12-20T10:30')).toBe('2026-12-20T10:30')
    expect(roundUpToStep('2026-12-20T23:45')).toBe('2026-12-21T00:00')
  })
  it('deadline presets', () => {
    expect(presetDeadline('aajShaam', '2026-12-31T09:00')).toBe('2026-12-31T18:00')
    expect(presetDeadline('kalSubah', '2026-12-31T09:00')).toBe('2027-01-01T08:00')
    expect(presetDeadline('parson', '2026-12-31T09:00')).toBe('2027-01-02T08:00')
    expect(presetDeadline('nope', '2026-12-31T09:00')).toBeNull()
  })
  it('item presets map to fabrics; jora dries in shade', () => {
    expect(ITEM_ORDER.every((i) => ITEMS[i].fabric)).toBe(true)
    expect(ITEMS.uniform.fabric).toBe('mota')
    expect(ITEMS.jora).toMatchObject({ fabric: 'mota', shade: true })
  })
})

function addHalf(stamp) {
  const m = toMinutes(stamp) + 30
  const h = Math.floor((m % 1440) / 60)
  return `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}
