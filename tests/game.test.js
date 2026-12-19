import { describe, it, expect } from 'vitest'
import { FABRICS, hourlyDryingRate } from '../src/lib/drying.js'
import {
  LEVELS, levelHours, newGame, step, hang, takeIn, rainAlert, rainSpells, result, appAdvice,
  dryFractionPerHour, rowAt, isRainingAt, DRY_EPS, SLOTS,
} from '../src/lib/game.js'

const DT = 1 / 120
const level = (id) => LEVELS.find((l) => l.id === id)

// A player with human speed: every hang / bring-in keeps Guddu busy for
// ACT game hours (walking), actions queue up. `careful` players bring things
// in ~45 game-minutes before the rain and hang them again after it.
function play(lv, { careful, ACT = 0.3, takeAt = 0.75 }) {
  const H = levelHours(lv)
  let s = newGame(lv)
  const q = []
  let busyUntil = s.t
  const want = (type, id) => {
    if (!q.some((a) => a.id === id)) q.push({ type, id })
  }
  for (const it of s.items) want('hang', it.id)
  while (!s.over) {
    const alert = rainAlert(H, s.t)
    for (const it of s.items) {
      if (it.at === 'line' && it.wet <= DRY_EPS) want('take', it.id)
      if (careful && alert && (alert.now || alert.inHours <= takeAt) && it.at === 'line') want('take', it.id)
      if (careful && !alert && it.at === 'basket' && it.wet > DRY_EPS) want('hang', it.id)
    }
    if (q.length && s.t >= busyUntil) {
      const a = q.shift()
      s = a.type === 'hang' ? hang(s, a.id) : takeIn(s, a.id)
      busyUntil = s.t + ACT
    }
    s = step(s, H, DT)
  }
  return result(s)
}

describe('game weather', () => {
  it('builds 24 increasing hour rows for every level', () => {
    for (const lv of LEVELS) {
      const H = levelHours(lv)
      expect(H).toHaveLength(24)
      for (let i = 1; i < 24; i++) expect(H[i].time > H[i - 1].time).toBe(true)
    }
  })
  it('rain spells match the level and fog rows are damp and dim', () => {
    expect(rainSpells(levelHours(level('baarish')))).toEqual([[12, 13]])
    expect(rainSpells(levelHours(level('toofan')))).toEqual([[10, 11], [14, 15]])
    expect(rainSpells(levelHours(level('saaf')))).toEqual([])
    const fogRow = rowAt(levelHours(level('dhund')), 8.5)
    expect(fogRow.rh).toBeGreaterThanOrEqual(85)
    expect(hourlyDryingRate(fogRow).reasons).toContain('dhund')
  })
  it('uses the real drying engine, so thin clothes dry faster than jeans', () => {
    const H = levelHours(level('saaf'))
    const r = hourlyDryingRate(rowAt(H, 12.5)).rate
    expect(dryFractionPerHour(H, 12.5, 'halke')).toBeCloseTo(r / FABRICS.halke)
    expect(dryFractionPerHour(H, 12.5, 'halke')).toBeGreaterThan(dryFractionPerHour(H, 12.5, 'jeans'))
    expect(dryFractionPerHour(H, 12.5, 'jeans')).toBeGreaterThan(dryFractionPerHour(H, 8.5, 'jeans'))
  })
})

describe('rain alert', () => {
  const H = levelHours(level('baarish'))
  it('is quiet far from rain, warns 1½ hours ahead, says "now" during rain', () => {
    expect(rainAlert(H, 9)).toBeNull()
    expect(rainAlert(H, 10.4)).toBeNull()
    expect(rainAlert(H, 10.6)).toMatchObject({ now: false, start: 12 })
    expect(rainAlert(H, 11.25)).toMatchObject({ now: false, start: 12, inHours: 0.75 })
    expect(rainAlert(H, 12.5)).toMatchObject({ now: true, start: 12, end: 13 })
    expect(rainAlert(H, 13.2)).toBeNull()
  })
  it('the app advice says bring in before the afternoon rain', () => {
    for (const lv of LEVELS.filter((l) => l.rain)) {
      const a = appAdvice(lv)
      const pm = a.rain.find(([start]) => start >= 12)
      expect(a.bringInBy <= `2026-12-20T${String(pm[0]).padStart(2, '0')}:00`).toBe(true)
    }
  })
})

describe('game rules', () => {
  const lv = level('baarish')
  const H = levelHours(lv)
  it('hangs into free slots and takes things in', () => {
    let s = newGame(lv)
    s = hang(s, 'kurta')
    s = hang(s, 'jeans')
    expect(s.items.find((i) => i.id === 'kurta')).toMatchObject({ at: 'line', slot: 0 })
    expect(s.items.find((i) => i.id === 'jeans').slot).toBe(1)
    s = takeIn(s, 'kurta')
    expect(s.items.find((i) => i.id === 'kurta')).toMatchObject({ at: 'basket', slot: null })
    expect(hang(s, 'nope')).toBe(s)
    expect(SLOTS).toBe(3)
  })
  it('only clothes on the line dry, and rain soaks them again', () => {
    let s = hang(newGame(lv), 'kurta')
    while (s.t < 12) s = step(s, H, DT)
    const kurta = s.items.find((i) => i.id === 'kurta')
    const towel = s.items.find((i) => i.id === 'tauliya')
    expect(kurta.wet).toBeLessThan(0.5)
    expect(towel.wet).toBe(1)
    expect(isRainingAt(H, s.t)).toBe(true)
    while (s.t < 12.4) s = step(s, H, DT)
    const soaked = s.items.find((i) => i.id === 'kurta')
    expect(soaked.wet).toBe(1)
    expect(soaked.soaked).toBe(1)
  })
  it('cannot hang something that is already dry; ends early when all are in dry', () => {
    let s = newGame(level('saaf'))
    s = { ...s, items: s.items.map((i) => ({ ...i, wet: 0 })) }
    expect(hang(s, 'kurta')).toBe(s)
    s = { ...s, items: s.items.map((i, k) => (k === 0 ? { ...i, at: 'line', slot: 0 } : i)) }
    s = takeIn(s, 'kurta')
    expect(s.over).toBe(true)
    expect(result(s)).toMatchObject({ stars: 3, perfect: true })
  })
  it('a bring-in already under way still counts after the day ends', () => {
    const sv = level('saaf')
    let s = newGame(sv)
    s = { ...s, over: true, t: sv.end, items: s.items.map((i, k) => (k === 0 ? { ...i, at: 'line', slot: 0, wet: 0 } : i)) }
    expect(takeIn(s, 'kurta').items[0].at).toBe('basket')
    expect(hang(s, 'tauliya')).toBe(s) // but nothing new goes on the line
  })
  it('the day ends at the level end', () => {
    const sv = level('saaf')
    let s = newGame(sv)
    while (!s.over) s = step(s, levelHours(sv), 0.25)
    expect(s.t).toBeGreaterThanOrEqual(sv.end)
    expect(result(s).stars).toBe(0) // nothing was hung
  })
})

describe('game balance', () => {
  it('a careful player can get 3 stars on every level', () => {
    for (const lv of LEVELS) expect(play(lv, { careful: true })).toMatchObject({ stars: 3, soaked: 0 })
  })
  it('ignoring the rain alert costs stars on every rainy level', () => {
    for (const lv of LEVELS.filter((l) => l.rain)) {
      const r = play(lv, { careful: false })
      expect(r.stars).toBeLessThan(3)
      expect(r.soaked).toBeGreaterThan(0)
    }
  })
})
