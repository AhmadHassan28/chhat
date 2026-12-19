import { describe, expect, it } from 'vitest'
import {
  bandFor, dayLaundryReport, FABRICS, FABRIC_ORDER, hourlyDryingRate, simulateDrying, weekRazaiDay, REASONS,
} from '../src/lib/drying.js'
import { normalizeForecast } from '../src/lib/api.js'
import { toMinutes } from '../src/lib/time.js'
import demoRaw from '../src/data/demo-lahore-forecast.json'

// ── Synthetic day builder ──────────────────────────────────────────
// A clear, dry Lahore-like winter day (values shaped like the real
// 19 Dec 2026 snapshot). Row hh covers (hh-1 → hh), like Open-Meteo.
const ET0 = { 8: 0.02, 9: 0.08, 10: 0.16, 11: 0.23, 12: 0.28, 13: 0.28, 14: 0.22, 15: 0.16, 16: 0.09, 17: 0.02 }
const RAD = { 8: 34, 9: 150, 10: 314, 11: 421, 12: 479, 13: 477, 14: 350, 15: 248, 16: 169, 17: 41 }
const RH = { 7: 82, 8: 79, 9: 75, 10: 66, 11: 59, 12: 56, 13: 54, 14: 54, 15: 54, 16: 65, 17: 67, 18: 71 }

function day(date, override = () => ({})) {
  return Array.from({ length: 24 }, (_, hh) => {
    const isDay = hh >= 7 && hh <= 17 ? 1 : 0
    const base = {
      time: `${date}T${String(hh).padStart(2, '0')}:00`,
      temp: 14, rh: RH[hh] ?? 80, wind: 6, gust: 12, rainProb: 0, rain: 0, cloud: 20,
      radiation: RAD[hh] ?? 0, vpd: isDay ? 0.7 : 0.25, et0: ET0[hh] ?? 0, isDay,
    }
    return { ...base, ...override(hh, base) }
  })
}
const D1 = '2026-12-20'
const D2 = '2026-12-21'
const SUNSET = { sunset: `${D1}T17:02` }
const sunny = day(D1)
const twoSunny = [...day(D1), ...day(D2)]
const hrs = (sim) => sim.hoursNeeded

describe('hourlyDryingRate (§5.1)', () => {
  it('rain stops drying completely', () => {
    expect(hourlyDryingRate({ et0: 0.3, rainProb: 60 })).toEqual({ rate: 0, reasons: [REASONS.rain] })
    expect(hourlyDryingRate({ et0: 0.3, rainProb: 0, rain: 0.5 }).rate).toBe(0)
  })
  it('applies night, very-humid and fog penalties', () => {
    const clear = { et0: 0.2, rh: 50, wind: 10, radiation: 500, isDay: 1 }
    expect(hourlyDryingRate(clear).rate).toBeCloseTo(0.2)
    expect(hourlyDryingRate({ ...clear, isDay: 0, radiation: 0 }).rate).toBeCloseTo(0.07)
    expect(hourlyDryingRate({ ...clear, rh: 92 }).rate).toBeCloseTo(0.04)
    const fog = hourlyDryingRate({ et0: 0.1, rh: 95, wind: 2, radiation: 50, isDay: 1 })
    expect(fog.reasons).toEqual(expect.arrayContaining([REASONS.humid, REASONS.fog]))
    expect(fog.rate).toBeCloseTo(0.1 * 0.2 * 0.3)
  })
  it('gives good-news chips for strong sun and a good breeze', () => {
    const r = hourlyDryingRate({ et0: 0.3, rh: 40, wind: 15, radiation: 600, isDay: 1 }).reasons
    expect(r).toEqual([REASONS.sun, REASONS.wind])
  })
  it('missing ET0: rebuilds a rate of the same size as real ET0', () => {
    const f = normalizeForecast(demoRaw, {})
    const noon = f.hours.find((h) => h.time.endsWith('T12:00'))
    const rebuilt = hourlyDryingRate({ ...noon, et0: null }).rate
    expect(rebuilt).toBeGreaterThan(noon.et0 * 0.6)
    expect(rebuilt).toBeLessThan(noon.et0 * 1.6)
    // and a whole sunny day still scores well without any ET0
    const noEt0 = sunny.map((h) => ({ ...h, et0: null }))
    expect(dayLaundryReport(noEt0, D1, {}, SUNSET).score).toBeGreaterThanOrEqual(6)
  })
  it('a fabric multiplier > 1 slows drying', () => {
    expect(hourlyDryingRate({ et0: 0.2, isDay: 1 }, 1.25).rate).toBeCloseTo(0.16)
  })
})

describe('simulateDrying (§5.3)', () => {
  it('interpolates partial hours', () => {
    // start 11:30 → only half of the 11–12 hour counts
    const a = simulateDrying(sunny, `${D1}T11:00`, 'halke')
    const b = simulateDrying(sunny, `${D1}T11:30`, 'halke')
    expect(toMinutes(b.finishTime)).toBeGreaterThan(toMinutes(a.finishTime))
  })
  it('kambal is slower than jeans, slower than mota, slower than halke', () => {
    const t = FABRIC_ORDER.map((f) => simulateDrying(twoSunny, `${D1}T10:00`, f))
    for (let i = 1; i < t.length; i++) {
      expect(toMinutes(t[i].finishTime)).toBeGreaterThan(toMinutes(t[i - 1].finishTime))
    }
  })
  it('more wind is never slower', () => {
    for (const withEt0 of [true, false]) {
      let prev = Infinity
      for (const wind of [0, 3, 8, 15, 25]) {
        const hs = twoSunny.map((h) => ({ ...h, wind, et0: withEt0 ? h.et0 : null, rh: h.isDay ? 86 : h.rh, radiation: h.radiation }))
        const s = simulateDrying(hs, `${D1}T09:00`, 'mota')
        const m = toMinutes(s.finishTime)
        expect(m).toBeLessThanOrEqual(prev)
        prev = m
      }
    }
  })
  it('returns null when the forecast runs out', () => {
    const s = simulateDrying(sunny, `${D1}T16:00`, 'kambal')
    expect(s).toEqual({ finishTime: null, hoursNeeded: null, interruptedByRain: false })
  })
  it('flags rain on the way', () => {
    const wetLunch = day(D1, (hh) => (hh === 13 ? { rainProb: 70 } : {}))
    expect(simulateDrying(wetLunch, `${D1}T11:00`, 'jeans').interruptedByRain).toBe(true)
  })
  it('rejects unknown fabrics', () => {
    expect(() => simulateDrying(sunny, `${D1}T11:00`, 'silk')).toThrow()
  })
})

describe('dayLaundryReport (§5.3)', () => {
  it('sunny dry day: high score, sensible window, halke + mota dry today', () => {
    const r = dayLaundryReport(sunny, D1, {}, SUNSET)
    expect(r.score).toBeGreaterThanOrEqual(7)
    expect(r.band).toBe('high')
    expect(r.rainCapped).toBe(false)
    const startH = Number(r.bestWindow.start.slice(11, 13))
    expect(startH).toBeGreaterThanOrEqual(9)
    expect(startH).toBeLessThanOrEqual(11)
    expect(r.perFabric.halke.dryToday).toBe(true)
    expect(r.perFabric.mota.dryToday).toBe(true)
    expect(r.perFabric.kambal.dryToday).toBe(false)
    expect(r.reasons).toContain(REASONS.sun)
    expect(r.strip).toHaveLength(13) // 07:00–19:00
    expect(r.strip.some((s) => s.best)).toBe(true)
  })

  it('foggy morning then sun: fog chips in the morning, window starts later', () => {
    const foggy = day(D1, (hh) => (hh >= 7 && hh <= 11 ? { rh: 96, wind: 1, radiation: 60, et0: 0.02 } : {}))
    const r = dayLaundryReport(foggy, D1, {}, SUNSET)
    const sunnyStart = dayLaundryReport(sunny, D1, {}, SUNSET).bestWindow.start
    expect(r.strip.find((s) => s.time.endsWith('T09:00')).icon).toBe('fog')
    expect(r.reasons).toContain(REASONS.fog)
    expect(toMinutes(r.bestWindow.start)).toBeGreaterThanOrEqual(toMinutes(sunnyStart))
    expect(r.score).toBeLessThan(dayLaundryReport(sunny, D1, {}, SUNSET).score)
  })

  it('rainy afternoon: score capped at 2', () => {
    const wet = day(D1, (hh) => (hh >= 13 && hh <= 16 ? { rainProb: 80, rain: 1.2 } : {}))
    const r = dayLaundryReport(wet, D1, {}, SUNSET)
    expect(r.score).toBeLessThanOrEqual(2)
    expect(r.rainCapped).toBe(true)
    expect(r.reasons).toContain(REASONS.rain)
    expect(toMinutes(r.bringInBy)).toBeLessThanOrEqual(toMinutes(`${D1}T12:00`))
  })

  it('humid all day: low score and "nami" reason', () => {
    const humid = day(D1, () => ({ rh: 93 }))
    const r = dayLaundryReport(humid, D1, {}, SUNSET)
    expect(r.score).toBeLessThanOrEqual(2)
    expect(r.reasons[0]).toBe(REASONS.humid)
  })

  it('night-only data: score 0, band none, nothing dries today', () => {
    const night = day(D1, () => ({ isDay: 0, radiation: 0, et0: 0.01 }))
    const r = dayLaundryReport(night, D1, {}, SUNSET)
    expect(r.score).toBe(0)
    expect(r.band).toBe('none')
    expect(r.bestWindow).toBeNull()
    expect(Object.values(r.perFabric).every((f) => !f.dryToday)).toBe(true)
  })

  it('bringInBy is before sunset (sunset − 30 min on a dry day)', () => {
    const r = dayLaundryReport(sunny, D1, {}, SUNSET)
    expect(r.bringInBy).toBe(`${D1}T16:32`)
    expect(toMinutes(r.bringInBy)).toBeLessThan(toMinutes(SUNSET.sunset))
  })

  it('bringInBy moves earlier when the afternoon turns damp', () => {
    const damp = day(D1, (hh) => (hh >= 15 ? { rh: 84 } : {}))
    expect(dayLaundryReport(damp, D1, {}, SUNSET).bringInBy).toBe(`${D1}T14:00`)
  })

  it('score rises (never falls) as ET0 grows', () => {
    let prev = -1
    for (const k of [0, 0.25, 0.5, 0.75, 1, 1.5, 2, 3]) {
      const hs = sunny.map((h) => ({ ...h, et0: h.et0 * k }))
      const s = dayLaundryReport(hs, D1, {}, SUNSET).score
      expect(s).toBeGreaterThanOrEqual(prev)
      prev = s
    }
    expect(prev).toBe(10)
  })

  it('bands', () => {
    expect([0, 1, 3, 4, 6, 7, 10].map(bandFor)).toEqual(['none', 'low', 'low', 'mid', 'mid', 'high', 'high'])
  })

  it('feedback multipliers slow a fabric down', () => {
    const base = dayLaundryReport(sunny, D1, {}, SUNSET).perFabric.halke
    const slow = dayLaundryReport(sunny, D1, { halke: 1.4 }, SUNSET).perFabric.halke
    expect(slow.hoursNeeded).toBeGreaterThan(base.hoursNeeded)
  })
})

describe('calibration on the real Lahore snapshot (19 Dec 2026)', () => {
  const f = normalizeForecast(demoRaw, {})
  const date = f.days[0].date
  const at11 = (fabric) => simulateDrying(f.hours, `${date}T11:00`, fabric)
  it('halke ~2–3 h, jeans ~4–5 h, kambal needs a second day', () => {
    expect(hrs(at11('halke'))).toBeGreaterThanOrEqual(2)
    expect(hrs(at11('halke'))).toBeLessThanOrEqual(3)
    expect(hrs(at11('jeans'))).toBeGreaterThanOrEqual(4)
    expect(hrs(at11('jeans'))).toBeLessThanOrEqual(5)
    expect(at11('kambal').finishTime.slice(0, 10)).not.toBe(date)
  })
  it('a sunny Lahore winter day is a good dhulai day', () => {
    const r = dayLaundryReport(f.hours, date, {}, f.days[0])
    expect(r.band).toBe('high')
    expect(r.bringInBy).toBe(`${date}T16:32`)
  })
  it('fabric constants keep their order', () => {
    expect(FABRICS.halke).toBeLessThan(FABRICS.mota)
    expect(FABRICS.mota).toBeLessThan(FABRICS.jeans)
    expect(FABRICS.jeans).toBeLessThan(FABRICS.kambal)
  })
})

describe('weekRazaiDay', () => {
  it('picks the day with most strong-sun, dry hours', () => {
    const hazy = day(D1, (hh) => (hh >= 11 && hh <= 14 ? { radiation: 300 } : {}))
    const clear = day(D2)
    const r = weekRazaiDay([...hazy, ...clear], [{ date: D1 }, { date: D2 }])
    expect(r.date).toBe(D2)
    expect(r.goodHours).toBeGreaterThan(0)
  })
  it('returns null when no day qualifies', () => {
    const grey = day(D1, () => ({ radiation: 100 }))
    expect(weekRazaiDay(grey, [{ date: D1 }])).toBeNull()
  })
})
