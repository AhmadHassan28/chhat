import { describe, it, expect } from 'vitest'
import { frameAt, replayDay, REPLAY_ITEMS } from '../src/lib/replay.js'
import { simulateDrying } from '../src/lib/drying.js'
import { toMinutes } from '../src/lib/time.js'

const D = '2026-12-19'
const pad = (n) => String(n).padStart(2, '0')
function day(over = () => ({})) {
  return Array.from({ length: 24 }, (_, i) => {
    const h = i + 1 // row hh describes (hh-1 → hh)
    const day = h >= 8 && h <= 17
    return {
      time: h === 24 ? '2026-12-20T00:00' : `${D}T${pad(h)}:00`,
      et0: day ? 0.3 : 0.02, isDay: day ? 1 : 0, rh: 45, wind: 10, radiation: day ? 500 : 0,
      rainProb: 0, rain: 0, cloud: 10, ...over(h),
    }
  })
}

describe('replayDay', () => {
  const r = replayDay(day(), D, `${D}T11:00`)
  it('has 61 frames from 08:00 to 18:00', () => {
    expect(r.frames).toHaveLength(61)
    expect(r.frames[0].time).toBe(`${D}T08:00`)
    expect(r.frames.at(-1).time).toBe(`${D}T18:00`)
  })
  it('nothing dries before it is hung; dryness never goes down', () => {
    for (const f of r.frames.filter((f) => f.time <= `${D}T11:00`)) expect(f.dry.kurta).toBe(0)
    for (const { id } of REPLAY_ITEMS) {
      for (let i = 1; i < r.frames.length; i++) expect(r.frames[i].dry[id]).toBeGreaterThanOrEqual(r.frames[i - 1].dry[id])
    }
  })
  it('agrees with simulateDrying: reaches 1 at the finish time, not before', () => {
    const fin = simulateDrying(day(), `${D}T11:00`, 'halke').finishTime
    expect(r.finish.kurta).toBe(fin)
    for (const f of r.frames) {
      if (toMinutes(f.time) < toMinutes(fin) - 1) expect(f.dry.kurta).toBeLessThan(1)
      if (toMinutes(f.time) >= toMinutes(fin)) expect(f.dry.kurta).toBe(1)
    }
  })
  it('kurta dries first, kambal not today', () => {
    expect(r.first.id).toBe('kurta')
    expect(r.finish.kambal).toBeNull()
  })
  it('rain hours show rain and stop drying', () => {
    const wet = replayDay(day((h) => (h >= 13 && h <= 15 ? { rainProb: 80, rain: 2 } : {})), D, `${D}T11:00`)
    const at = (t) => wet.frames.find((f) => f.time === `${D}T${t}`)
    expect(at('13:00').sky).toBe('rain')
    expect(at('14:50').dry.jeans).toBe(at('12:00').dry.jeans)
  })
  it('foggy morning shows fog', () => {
    const fog = replayDay(day((h) => (h <= 10 ? { rh: 95, wind: 2, radiation: 40, isDay: 1 } : {})), D, `${D}T11:00`)
    expect(fog.frames[0].sky).toBe('fog')
  })
})

describe('frameAt', () => {
  const r = replayDay(day(), D, `${D}T11:00`)
  it('interpolates between frames and clamps', () => {
    expect(frameAt(r, 0).time).toBe(`${D}T08:00`)
    expect(frameAt(r, 1).time).toBe(`${D}T18:00`)
    expect(frameAt(r, 2).time).toBe(`${D}T18:00`)
    const mid = frameAt(r, 0.5)
    expect(mid.time).toBe(`${D}T13:00`)
    expect(mid.dry.kurta).toBeGreaterThan(0)
  })
})
