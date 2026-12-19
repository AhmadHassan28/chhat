import { describe, expect, it } from 'vitest'
import {
  AQI_OPEN,
  AQI_SHORT,
  GUST_LIMIT,
  bestSunHours,
  bestVentilationHours,
  khidkiVerdict,
  windAlert,
} from '../src/lib/windows.js'
import { chaiIndex, funIndexes, funOfTheDay, pakorayIndex, razaiSeNikalnaIndex } from '../src/lib/fun.js'

const D = '2026-12-20'
const hh = (h) => `${D}T${String(h).padStart(2, '0')}:00`

// A clear winter day: dark before 7 and after 17.
function weather(over = () => ({})) {
  return Array.from({ length: 24 }, (_, h) => ({
    time: hh(h),
    temp: 10 + Math.max(0, 9 - Math.abs(13 - h)),
    rh: 60,
    wind: 5,
    gust: 12,
    rainProb: 0,
    rain: 0,
    radiation: h >= 9 && h <= 16 ? 480 - Math.abs(13 - h) * 80 : 0,
    isDay: h >= 7 && h <= 17 ? 1 : 0,
    ...over(h),
  }))
}
const aqiRows = (f) => Array.from({ length: 24 }, (_, h) => ({ time: hh(h), aqi: f(h), pm25: null }))

describe('khidki (AQI bands)', () => {
  it('maps US AQI to the three verdicts at the right edges', () => {
    expect(khidkiVerdict(42)).toBe('open')
    expect(khidkiVerdict(AQI_OPEN)).toBe('open')
    expect(khidkiVerdict(AQI_OPEN + 1)).toBe('short')
    expect(khidkiVerdict(AQI_SHORT)).toBe('short')
    expect(khidkiVerdict(AQI_SHORT + 1)).toBe('closed')
    expect(khidkiVerdict(null)).toBeNull()
  })

  it('finds the cleanest daytime hours and ignores cleaner night air', () => {
    // night is cleanest (should be ignored), 14:00 is the cleanest daytime hour
    const aqi = aqiRows((h) => (h < 7 ? 60 : h === 14 ? 130 : h === 15 ? 136 : 200))
    const r = bestVentilationHours(aqi, weather(), D)
    expect(r.start).toBe(hh(14))
    expect(r.end).toBe(hh(16)) // 15:00 is within 10, so the window is 2–4
    expect(r.aqi).toBe(133)
    expect(r.verdict).toBe('short')
    expect(r.worst).toBe(200)
  })

  it('keeps a one-hour window when the neighbours are much worse', () => {
    const aqi = aqiRows((h) => (h === 11 ? 90 : 180))
    const r = bestVentilationHours(aqi, weather(), D)
    expect([r.start, r.end, r.verdict]).toEqual([hh(11), hh(12), 'open'])
  })

  it('breaks an AQI tie with the windier hour', () => {
    const aqi = aqiRows(() => 170)
    const w = weather((h) => ({ wind: h === 10 ? 18 : 4 }))
    const r = bestVentilationHours(aqi, w, D)
    expect(r.start <= hh(10) && r.end > hh(10)).toBe(true)
    expect(r.verdict).toBe('closed')
  })

  it('returns null without data for that date', () => {
    expect(bestVentilationHours([], weather(), D)).toBeNull()
    expect(bestVentilationHours(aqiRows(() => null), weather(), D)).toBeNull()
  })
})

describe('dupatta alert (gust threshold)', () => {
  it('fires only for daytime gusts at or above the limit', () => {
    expect(windAlert(weather(), D)).toBeNull()
    expect(windAlert(weather((h) => ({ gust: h === 14 ? GUST_LIMIT - 1 : 10 })), D)).toBeNull()
    expect(windAlert(weather((h) => ({ gust: h === 14 ? GUST_LIMIT : 10 })), D)).toEqual({ gust: GUST_LIMIT, time: hh(14) })
    // a storm at 2 AM does not blow the dupatta off a line nobody is using
    expect(windAlert(weather((h) => ({ gust: h === 2 ? 60 : 10 })), D)).toBeNull()
  })

  it('reports the strongest daytime gust', () => {
    const a = windAlert(weather((h) => ({ gust: h === 11 ? 38 : h === 15 ? 44.4 : 10 })), D)
    expect(a).toEqual({ gust: 44, time: hh(15) })
  })
})

describe('dhoop sekhne ka waqt', () => {
  it('picks the sunniest two hours, reading rows as the hour before', () => {
    // radiation peaks on the 13:00 row (12–13); 12:00 and 14:00 rows tie
    const r = bestSunHours(weather(), D)
    expect(r.end === hh(13) || r.end === hh(14)).toBe(true)
    expect(r.start).toBe(r.end === hh(13) ? hh(11) : hh(12))
    expect(r.temp).toBeGreaterThanOrEqual(12)
  })

  it('skips rain, weak sun and uncomfortable temperatures', () => {
    expect(bestSunHours(weather(() => ({ rainProb: 80 })), D)).toBeNull()
    expect(bestSunHours(weather((h) => ({ radiation: 150 })), D)).toBeNull()
    expect(bestSunHours(weather(() => ({ temp: 34 })), D)).toBeNull()
    expect(bestSunHours(weather(() => ({ temp: 8 })), D)).toBeNull()
  })

  it('falls back to a single good hour', () => {
    const r = bestSunHours(weather((h) => ({ radiation: h === 12 ? 400 : 100 })), D)
    expect([r.start, r.end]).toEqual([hh(11), hh(12)])
  })
})

describe('fun indexes', () => {
  it('pakoray: rain and cool push it up, hot dry days down', () => {
    expect(pakorayIndex({ rainProbMax: 90, tMax: 17 })).toBe(9)
    expect(pakorayIndex({ rainProbMax: 0, tMax: 35 })).toBe(0)
    expect(pakorayIndex({ rainProbMax: 60, tMax: 20 })).toBeGreaterThan(pakorayIndex({ rainProbMax: 10, tMax: 20 }))
  })

  it('razai se nikalna: colder mornings are harder', () => {
    expect(razaiSeNikalnaIndex([{ temp: 4, rh: 95 }])).toBe(10)
    expect(razaiSeNikalnaIndex([{ temp: 22, rh: 50 }])).toBe(0)
    expect(razaiSeNikalnaIndex([{ temp: 8 }])).toBeGreaterThan(razaiSeNikalnaIndex([{ temp: 14 }]))
    expect(razaiSeNikalnaIndex([])).toBe(0)
  })

  it('chai never drops below 5 and never passes 10', () => {
    expect(chaiIndex({ rainProbMax: 0, tMax: 40 })).toBe(5)
    expect(chaiIndex({ rainProbMax: 90, tMax: 10 })).toBe(10)
  })

  it('stay inside 0–10 for wild input', () => {
    for (const d of [{}, { rainProbMax: 500, tMax: -20 }, { rainProbMax: -5, tMax: 60 }]) {
      for (const v of [pakorayIndex(d), chaiIndex(d)]) expect(v >= 0 && v <= 10).toBe(true)
    }
  })

  it('computes all three from forecast rows', () => {
    const f = funIndexes(weather(), { date: D, rainProbMax: 0, tMax: 19 })
    expect(Object.keys(f)).toEqual(['pakoray', 'razaiNikalna', 'chai'])
    expect(f.razaiNikalna).toBeGreaterThan(0)
  })

  it('picks a standout, otherwise rotates daily and is stable within a day', () => {
    expect(funOfTheDay({ pakoray: 9, razaiNikalna: 3, chai: 7 }, D)).toEqual({ key: 'pakoray', score: 9, level: 'high' })
    const calm = { pakoray: 3, razaiNikalna: 5, chai: 6 }
    const keys = new Set(['2026-12-20', '2026-12-21', '2026-12-22'].map((d) => funOfTheDay(calm, d).key))
    expect(keys.size).toBe(3)
    expect(funOfTheDay(calm, D)).toEqual(funOfTheDay(calm, D))
    expect(funOfTheDay(calm, '2026-12-22').level).toMatch(/high|low/)
  })
})
