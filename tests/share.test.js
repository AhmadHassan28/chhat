import { describe, expect, it } from 'vitest'
import { canShareFile, dayWord, shareFileName, shareSummary, shareText, spokenTime } from '../src/lib/share.js'
import { translate } from '../src/lib/i18n.js'

const tUr = (k, v) => translate('ur', k, v)
const tEn = (k, v) => translate('en', k, v)

const report = {
  date: '2026-12-20',
  score: 8,
  band: 'high',
  bestWindow: { start: '2026-12-20T11:00', end: '2026-12-20T14:10' },
  bringInBy: '2026-12-20T15:30',
}

function summary(over = {}, t = tUr, lang = 'ur') {
  return shareSummary({
    report,
    cityName: 'Lahore',
    razai: { date: '2026-12-22' },
    todayISO: '2026-12-20',
    lang,
    t,
    headline: 'abhi daal do!',
    personaLabel: t('persona.says.ammi'),
    ...over,
  })
}

describe('share text', () => {
  it('matches the CLAUDE.md family-group format exactly', () => {
    const s = summary({ extras: { khidki: '1–2 baje kholo', fun: 'Pakoray: aaj nahi' } })
    expect(shareText(s, tUr)).toBe(
      [
        '🧺 Chhat · Lahore · 20 Dec',
        'Dhulai: 8/10 ☀️ 11 baje daalo, 3:30 tak utaaro',
        '🛏️ Razai ka din: Mangal',
        '🌫️ Khidki: 1–2 baje kholo',
        '😋 Pakoray: aaj nahi',
        'Ammi kehti hain: abhi daal do!',
        'chhat-kappa.vercel.app',
      ].join('\n'),
    )
  })

  it('skips the optional lines it does not have', () => {
    const text = shareText(summary(), tUr)
    expect(text).not.toContain('Khidki')
    expect(text).not.toContain('😋')
    expect(text.split('\n')).toHaveLength(5)
  })

  it('handles a day with no drying window and no razai day', () => {
    const s = summary({ report: { ...report, score: 0, band: 'none', bestWindow: null }, razai: null })
    const text = shareText(s, tUr)
    expect(text).toContain('Dhulai: 0/10 🌧️ aaj andar hi sukhao')
    expect(text).toContain('Razai ka din: is hafte nahi')
  })

  it('has an English version', () => {
    const text = shareText(summary({}, tEn, 'en'), tEn)
    expect(text).toContain('Laundry: 8/10 ☀️ hang at 11, bring in by 3:30')
    expect(text).toContain('Razai day: Tue')
  })
})

describe('share helpers', () => {
  it('speaks times like people do', () => {
    expect(spokenTime('2026-12-20T11:00')).toBe('11')
    expect(spokenTime('2026-12-20T15:30')).toBe('3:30')
    expect(spokenTime('2026-12-20T12:05')).toBe('12:05')
    expect(spokenTime('2026-12-20T00:00')).toBe('12')
  })

  it('names the razai day relative to today', () => {
    expect(dayWord('2026-12-20', '2026-12-20', 'ur', tUr)).toBe('Aaj')
    expect(dayWord('2026-12-21', '2026-12-20', 'ur', tUr)).toBe('Kal')
    expect(dayWord('2026-12-22', '2026-12-20', 'ur', tUr)).toBe('Mangal')
    expect(dayWord('2027-01-01', '2026-12-31', 'en', tEn)).toBe('Tomorrow')
    expect(dayWord(null, '2026-12-20', 'ur', tUr)).toBeNull()
  })

  it('makes safe file names', () => {
    expect(shareFileName('Lahore', '2026-12-20')).toBe('chhat-lahore-2026-12-20.png')
    expect(shareFileName('Meri location', '2026-12-20')).toBe('chhat-meri-location-2026-12-20.png')
    expect(shareFileName('لاہور', '2026-12-20')).toBe('chhat-shehar-2026-12-20.png')
  })

  it('detects file sharing safely', () => {
    const file = {}
    expect(canShareFile(undefined, file)).toBe(false)
    expect(canShareFile({ share() {} }, file)).toBe(false)
    expect(canShareFile({ share() {}, canShare: () => true }, file)).toBe(true)
    expect(canShareFile({ share() {}, canShare: () => { throw new Error('x') } }, file)).toBe(false)
  })
})
