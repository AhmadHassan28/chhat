import { describe, it, expect } from 'vitest'
import { STRINGS } from '../src/lib/i18n.js'
import { FABRIC_ORDER } from '../src/lib/drying.js'
import tests from '../src/data/rooftop-tests.json'

describe('rooftop-tests.json', () => {
  it('has at least 3 rows with all columns', () => {
    expect(tests.rows.length).toBeGreaterThanOrEqual(3)
    for (const r of tests.rows) {
      expect(Object.keys(r).sort()).toEqual(['actual', 'city', 'date', 'estimate', 'fabric'])
      if (r.fabric) expect(FABRIC_ORDER).toContain(r.fabric)
    }
  })
})

describe('i18n', () => {
  it('ur and en have the same keys', () => {
    const ur = Object.keys(STRINGS.ur).sort()
    const en = Object.keys(STRINGS.en).sort()
    expect(ur.filter((k) => !(k in STRINGS.en))).toEqual([])
    expect(en.filter((k) => !(k in STRINGS.ur))).toEqual([])
  })
  it('science fabric times exist for every fabric', () => {
    for (const f of FABRIC_ORDER) expect(STRINGS.ur[`sci.fabric.t.${f}`]).toBeTruthy()
  })
})
