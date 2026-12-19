import { describe, expect, it } from 'vitest'
import { buildDayReports, dayExtras, halfHours } from '../src/lib/today.js'
import { demoAir, demoForecast } from '../src/lib/api.js'
import { translate } from '../src/lib/i18n.js'

describe('buildDayReports', () => {
  const f = demoForecast(new Date('2026-12-19T05:00:00Z')) // 10:00 PKT
  it('shows today in the morning', () => {
    const r = buildDayReports(f, {}, new Date('2026-12-19T05:00:00Z'))
    expect(r.auto).toBe('aaj')
    expect(r.reports.aaj.date).toBe('2026-12-19')
    expect(r.reports.kal.date).toBe('2026-12-20')
    expect(r.nowStamp).toBe('2026-12-19T10:00')
  })
  it('switches to tomorrow once the bring-in time has passed', () => {
    // bring in by 16:32 PKT = 11:32 UTC
    expect(buildDayReports(f, {}, new Date('2026-12-19T11:31:00Z')).auto).toBe('aaj')
    expect(buildDayReports(f, {}, new Date('2026-12-19T11:33:00Z')).auto).toBe('kal')
    expect(buildDayReports(f, {}, new Date('2026-12-19T17:00:00Z')).auto).toBe('kal') // 22:00 PKT
  })
  it('stays on today if there is no tomorrow in the data', () => {
    const one = { ...f, days: f.days.slice(0, 1) }
    expect(buildDayReports(one, {}, new Date('2026-12-19T17:00:00Z')).auto).toBe('aaj')
  })
})

describe('halfHours + i18n interpolation', () => {
  it('rounds to the nearest half hour', () => {
    expect(halfHours(2.39)).toBe('2½')
    expect(halfHours(3.05)).toBe('3')
    expect(halfHours(0.1)).toBe('½')
  })
  it('fills {placeholders}', () => {
    expect(translate('ur', 'fabric.until', { time: '1:10' })).toBe('1:10 tak')
    expect(translate('en', 'fabric.until', { time: '1:10' })).toBe('by 1:10')
    expect(translate('ur', 'fabric.until')).toBe('{time} tak')
  })
})

describe('dayExtras on the real Lahore snapshot', () => {
  const at = new Date('2026-12-19T05:00:00Z')
  const f = demoForecast(at)
  const air = demoAir(at)
  const x = dayExtras(f, air, '2026-12-19')
  it('keeps windows shut in December smog and names the least bad hours', () => {
    expect(x.vent.verdict).toBe('closed')
    expect(x.vent.aqi).toBeGreaterThan(150)
    expect(x.vent.start < x.vent.end).toBe(true)
  })
  it('finds a midday sun window and no dupatta alert on a calm day', () => {
    expect(x.sun.start >= '2026-12-19T10:00' && x.sun.end <= '2026-12-19T15:00').toBe(true)
    expect(x.wind).toBeNull()
    expect(['pakoray', 'razaiNikalna', 'chai']).toContain(x.fun.key)
  })
  it('works without air data', () => {
    expect(dayExtras(f, null, '2026-12-19').vent).toBeNull()
  })
})
