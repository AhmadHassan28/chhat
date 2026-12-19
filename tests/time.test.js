import { describe, expect, it } from 'vitest'
import { formatClock, formatDecimalHour, formatTime, parseLocal, shortDate, weekdayName } from '../src/lib/time.js'
import { routeFromHash } from '../src/lib/router.js'
import { translate, STRINGS } from '../src/lib/i18n.js'

describe('time', () => {
  it('parses Open-Meteo local strings without timezone shifts', () => {
    expect(parseLocal('2026-12-20T15:30')).toEqual({ date: '2026-12-20', h: 15, m: 30 })
  })
  it('formats 12-hour clock without seconds', () => {
    expect(formatClock(0)).toBe('12:00')
    expect(formatClock(11, 5)).toBe('11:05')
    expect(formatClock(15, 30)).toBe('3:30')
    expect(formatTime('2026-12-20T13:10')).toBe('1:10')
    expect(formatDecimalHour(14.999)).toBe('3:00')
  })
  it('names weekdays in Roman Urdu', () => {
    expect(weekdayName('2026-12-20')).toBe('Itwaar') // Sunday
    expect(weekdayName('2026-12-22', 'en')).toBe('Tue')
    expect(shortDate('2026-12-20')).toBe('20 Dec')
  })
})

describe('router', () => {
  it('sends first visit to landing and returning visitors to today', () => {
    expect(routeFromHash('', false)).toBe('landing')
    expect(routeFromHash('', true)).toBe('today')
    expect(routeFromHash('#week', false)).toBe('week')
    expect(routeFromHash('#nope', true)).toBe('today')
  })
})

describe('i18n', () => {
  it('has every Urdu key in English too', () => {
    expect(Object.keys(STRINGS.en).sort()).toEqual(Object.keys(STRINGS.ur).sort())
  })
  it('falls back to Urdu, then the key', () => {
    expect(translate('xx', 'nav.today')).toBe('Aaj')
    expect(translate('en', 'missing.key')).toBe('missing.key')
  })
})

import { relativeLabel } from '../src/lib/time.js'
describe('relativeLabel', () => {
  it('says time, kal, or weekday', () => {
    expect(relativeLabel('2026-12-20T11:30', '2026-12-20T09:00')).toBe('11:30')
    expect(relativeLabel('2026-12-21T08:00', '2026-12-20T09:00')).toBe('kal 8:00')
    expect(relativeLabel('2026-12-22T08:00', '2026-12-20T09:00')).toBe('Mangal 8:00')
    expect(relativeLabel('2026-12-21T08:00', '2026-12-20T09:00', 'en')).toBe('tomorrow 8:00')
  })
})
