import { describe, it, expect } from 'vitest'
import { localToUtcMs, reminderIcs, tzOffsetMinutes } from '../src/lib/ics.js'
import { weekStreak } from '../src/lib/streak.js'

describe('ics reminder', () => {
  it('Karachi is UTC+5 all year (no DST)', () => {
    expect(tzOffsetMinutes('Asia/Karachi', Date.UTC(2026, 11, 20))).toBe(300)
    expect(tzOffsetMinutes('Asia/Karachi', Date.UTC(2026, 5, 20))).toBe(300)
  })
  it('converts local PKT wall time to UTC', () => {
    expect(new Date(localToUtcMs('2026-12-20T15:30', 'Asia/Karachi')).toISOString()).toBe('2026-12-20T10:30:00.000Z')
  })
  it('handles a DST zone', () => {
    expect(new Date(localToUtcMs('2026-07-01T12:00', 'Europe/London')).toISOString()).toBe('2026-07-01T11:00:00.000Z')
  })
  it('falls back to +5 for an unknown zone', () => {
    expect(new Date(localToUtcMs('2026-12-20T15:30', 'Not/AZone')).toISOString()).toBe('2026-12-20T10:30:00.000Z')
  })
  it('builds a valid calendar with an alarm', () => {
    const s = reminderIcs({ title: 'Kapre utaaro, Lahore', description: 'a;b', at: '2026-12-20T15:30', timezone: 'Asia/Karachi', now: Date.UTC(2026, 11, 20, 5) })
    expect(s.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
    expect(s).toContain('DTSTART:20261220T103000Z')
    expect(s).toContain('DTEND:20261220T104500Z')
    expect(s).toContain('SUMMARY:Kapre utaaro\\, Lahore')
    expect(s).toContain('DESCRIPTION:a\\;b')
    expect(s).toContain('TRIGGER:-PT10M')
    expect(s.trim().endsWith('END:VCALENDAR')).toBe(true)
    expect(s.split('\r\n').filter((l) => l.startsWith('BEGIN')).length).toBe(3)
  })
})

describe('weekStreak', () => {
  it('counts good days and the longest run', () => {
    expect(weekStreak([8, 7, 2, 6, 6, 6, 1])).toEqual({ good: 5, total: 7, bestRun: 3, marks: [true, true, false, true, true, true, false] })
  })
  it('handles no good days and bad values', () => {
    expect(weekStreak([0, 3, NaN, undefined])).toMatchObject({ good: 0, bestRun: 0 })
    expect(weekStreak([])).toMatchObject({ good: 0, total: 0, bestRun: 0 })
  })
  it('threshold is inclusive', () => {
    expect(weekStreak([6]).good).toBe(1)
    expect(weekStreak([5.9]).good).toBe(0)
  })
})
