import { describe, expect, it } from 'vitest'
import { cityScores, formatPeople, makeProjection, peopleWithGoodDhulai } from '../src/lib/national.js'
import { demoNational } from '../src/lib/api.js'
import { CITIES } from '../src/lib/location.js'

describe('peopleWithGoodDhulai', () => {
  const cities = [
    { score: 9, population: 10_000_000 },
    { score: 6, population: 2_000_000 },
    { score: 5, population: 7_000_000 },
    { score: 0, city: { population: 1_000_000 } },
    { score: 7, city: { population: 500_000 } },
  ]
  it('sums only cities at or above the threshold (default 6)', () => {
    expect(peopleWithGoodDhulai(cities)).toBe(12_500_000)
  })
  it('respects a custom threshold', () => {
    expect(peopleWithGoodDhulai(cities, 8)).toBe(10_000_000)
    expect(peopleWithGoodDhulai(cities, 0)).toBe(20_500_000)
  })
  it('is zero for an empty list or a bad day everywhere', () => {
    expect(peopleWithGoodDhulai([])).toBe(0)
    expect(peopleWithGoodDhulai(cities.map((c) => ({ ...c, score: 2 })))).toBe(0)
  })
})

describe('formatPeople', () => {
  it('says crore and lakh in Urdu, million in English', () => {
    expect(formatPeople(23_400_000)).toEqual({ value: '2.3', unit: 'crore' })
    expect(formatPeople(56_375_759)).toEqual({ value: '5.6', unit: 'crore' })
    expect(formatPeople(4_500_000)).toEqual({ value: '45', unit: 'lakh' })
    expect(formatPeople(23_400_000, 'en')).toEqual({ value: '23', unit: 'million' })
    expect(formatPeople(4_500_000, 'en')).toEqual({ value: '4.5', unit: 'million' })
    expect(formatPeople(0)).toEqual({ value: '0', unit: 'lakh' })
  })
})

describe('cityScores on the real 20-city snapshot', () => {
  const at = new Date('2026-12-19T05:00:00Z')
  const list = cityScores(demoNational(CITIES, at), '2026-12-19')
  it('scores all 20 cities, best first', () => {
    expect(list).toHaveLength(20)
    for (let i = 1; i < list.length; i++) expect(list[i - 1].score).toBeGreaterThanOrEqual(list[i].score)
    list.forEach((c) => expect(c.score >= 0 && c.score <= 10).toBe(true))
  })
  it('names a villain only from bad reasons', () => {
    list.forEach((c) => expect([null, 'baarish', 'dhund', 'nami']).toContain(c.villain))
  })
  it('skips a city without that date', () => {
    expect(cityScores(demoNational(CITIES, at), '2030-01-01')).toEqual([])
  })
})

describe('makeProjection', () => {
  const pts = [[61, 24], [77, 37]]
  const { project, width, height } = makeProjection(pts, 340)
  it('fits the box with padding, north up', () => {
    const [x0, y0] = project([61, 37])
    const [x1, y1] = project([77, 24])
    expect([x0, y0]).toEqual([12, 12])
    expect(x1).toBeCloseTo(328, 0)
    expect(y1).toBeCloseTo(height - 12, 0)
    expect(width).toBe(340)
  })
  it('puts Karachi south-west of Lahore', () => {
    const k = project([67.0, 24.86])
    const l = project([74.36, 31.52])
    expect(k[0]).toBeLessThan(l[0])
    expect(k[1]).toBeGreaterThan(l[1])
  })
})
