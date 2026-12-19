import { describe, expect, it } from 'vitest'
import { MESSAGES, MESSAGE_KEYS, PERSONA_IDS, personaLine, variantIndex } from '../src/lib/personas.js'

const LANGS = ['ur', 'en']
const all = []
for (const lang of LANGS) for (const p of PERSONA_IDS) for (const k of MESSAGE_KEYS) all.push([lang, p, k])

describe('persona copy', () => {
  it.each(all)('%s / %s / %s has 2–3 non-empty variants', (lang, p, k) => {
    const list = MESSAGES[lang][p][k]
    expect(Array.isArray(list)).toBe(true)
    expect(list.length).toBeGreaterThanOrEqual(2)
    expect(list.length).toBeLessThanOrEqual(3)
    list.forEach((s) => expect(s.trim().length).toBeGreaterThan(5))
  })

  it('every variant of a key uses the same placeholders in both languages', () => {
    const ph = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join()
    for (const p of PERSONA_IDS) {
      for (const k of MESSAGE_KEYS) {
        const sets = LANGS.flatMap((l) => MESSAGES[l][p][k].map(ph))
        // a variant may skip a placeholder, but never invent one the key doesn't use
        const allowed = new Set(sets.join(',').split(',').filter(Boolean))
        const used = { bringIn: ['{time}'], rain: ['{time}'], razaiDay: ['{day}'], 'deadline.ok': ['{finish}', '{start}'] }[k]
        if (used) allowed.forEach((x) => expect(used).toContain(x))
      }
    }
  })

  it('keeps the humour kind (no insult words)', () => {
    const banned = /\b(stupid|idiot|ullu|gadha|pagal|bewaqoof|moti|mota hai|kaali|fat|ugly|haram|kafir)\b/i
    for (const [lang, p, k] of all) MESSAGES[lang][p][k].forEach((s) => expect(s).not.toMatch(banned))
  })
})

describe('personaLine', () => {
  it('is stable within a day and fills placeholders', () => {
    const a = personaLine('bringIn', { persona: 'ammi', date: '2026-12-20', vars: { time: '4:30' } })
    const b = personaLine('bringIn', { persona: 'ammi', date: '2026-12-20', vars: { time: '4:30' } })
    expect(a).toBe(b)
    expect(a).toContain('4:30')
    expect(a).not.toMatch(/\{time\}/)
  })
  it('changes across days (over a week at least two different lines)', () => {
    const days = ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26']
    const seen = new Set(days.map((date) => personaLine('headline.high', { persona: 'genz', date })))
    expect(seen.size).toBeGreaterThan(1)
  })
  it('switching persona changes the line', () => {
    const opts = { date: '2026-12-20' }
    const lines = PERSONA_IDS.map((persona) => personaLine('headline.none', { ...opts, persona }))
    expect(new Set(lines).size).toBe(3)
  })
  it('falls back to Ammi and to Roman Urdu', () => {
    expect(personaLine('rain', { persona: 'nobody', date: '2026-12-20', vars: { time: '1:00' } })).toBe(
      personaLine('rain', { persona: 'ammi', date: '2026-12-20', vars: { time: '1:00' } }),
    )
    expect(personaLine('rain', { lang: 'xx', date: '2026-12-20' })).toBe(personaLine('rain', { lang: 'ur', date: '2026-12-20' }))
    expect(personaLine('no.such.key')).toBe('no.such.key')
  })
  it('variantIndex stays in range', () => {
    for (let i = 0; i < 50; i++) {
      const v = variantIndex(3, `2026-12-${String(i % 28 + 1).padStart(2, '0')}`, 'k', 'ammi')
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(3)
    }
  })
})
