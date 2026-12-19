import { describe, it, expect } from 'vitest'
import {
  accuracy, activeAttempt, addAttempt, answerAttempt, MULT_MAX, MULT_MIN, multipliersFrom,
  nextMultiplier, pendingFeedback, sanitizeAttempts,
} from '../src/lib/feedback.js'
import { simulateDrying } from '../src/lib/drying.js'

const at = (fabric, start, fin, answer, answeredAt) => ({
  id: `${fabric}-${start}`, fabric, start, predictedFinish: fin, city: 'Lahore', createdAt: 0,
  ...(answer ? { answer, answeredAt } : {}),
})

describe('nextMultiplier', () => {
  it('geela slows by 8%, pehle speeds by 8%, haan keeps', () => {
    expect(nextMultiplier(1, 'geela')).toBe(1.08)
    expect(nextMultiplier(1, 'pehle')).toBe(0.92)
    expect(nextMultiplier(1.2, 'haan')).toBe(1.2)
  })
  it('stays within 0.6–1.6 however many answers', () => {
    let hi = 1
    let lo = 1
    for (let i = 0; i < 40; i++) {
      hi = nextMultiplier(hi, 'geela')
      lo = nextMultiplier(lo, 'pehle')
    }
    expect(hi).toBe(MULT_MAX)
    expect(lo).toBe(MULT_MIN)
  })
  it('repairs a bad stored value', () => {
    expect(nextMultiplier(NaN, 'haan')).toBe(1)
    expect(nextMultiplier(-3, 'geela')).toBe(1.08)
  })
})

describe('multipliersFrom', () => {
  it('folds answers per fabric in answer order, ignores unanswered', () => {
    const list = [
      at('halke', '2026-12-19T11:00', '2026-12-19T13:20', 'geela', 2),
      at('halke', '2026-12-18T11:00', '2026-12-18T13:20', 'geela', 1),
      at('jeans', '2026-12-19T11:00', '2026-12-19T15:40', 'pehle', 3),
      at('mota', '2026-12-19T11:00', '2026-12-19T14:10'),
    ]
    expect(multipliersFrom(list)).toEqual({ halke: 1.166, jeans: 0.92 })
  })
  it('a "geela" multiplier makes the next estimate later', () => {
    const hours = Array.from({ length: 10 }, (_, i) => ({
      time: `2026-12-19T${String(9 + i).padStart(2, '0')}:00`, et0: 0.3, isDay: 1, rh: 40, wind: 10,
    }))
    const base = simulateDrying(hours, '2026-12-19T09:00', 'halke', {})
    const slow = simulateDrying(hours, '2026-12-19T09:00', 'halke', { halke: 1.08 })
    expect(slow.hoursNeeded).toBeGreaterThan(base.hoursNeeded)
  })
})

describe('attempts', () => {
  it('a new attempt replaces the unanswered one for the same fabric', () => {
    let list = addAttempt([], { fabric: 'halke', start: '2026-12-19T10:00', predictedFinish: '2026-12-19T12:00', city: 'Lahore' })
    list = addAttempt(list, { fabric: 'halke', start: '2026-12-19T11:00', predictedFinish: '2026-12-19T13:00', city: 'Lahore' })
    list = addAttempt(list, { fabric: 'jeans', start: '2026-12-19T11:00', predictedFinish: '2026-12-19T15:00', city: 'Lahore' })
    expect(list).toHaveLength(2)
    expect(activeAttempt(list, 'halke').start).toBe('2026-12-19T11:00')
  })
  it('rejects unknown fabrics and missing times', () => {
    expect(addAttempt([], { fabric: 'silk', start: 'x', predictedFinish: 'y' })).toEqual([])
    expect(addAttempt([], { fabric: 'halke', start: '2026-12-19T10:00', predictedFinish: null })).toEqual([])
  })
  it('asks only after the predicted finish, oldest first, within 36 h', () => {
    const list = [
      at('jeans', '2026-12-19T11:00', '2026-12-19T15:40'),
      at('halke', '2026-12-19T11:00', '2026-12-19T13:20'),
      at('mota', '2026-12-16T11:00', '2026-12-16T14:00'), // too old
    ]
    expect(pendingFeedback(list, '2026-12-19T13:00')).toBeNull()
    expect(pendingFeedback(list, '2026-12-19T16:00').fabric).toBe('halke')
    const answered = answerAttempt(list, 'halke-2026-12-19T11:00', 'haan', 5)
    expect(pendingFeedback(answered, '2026-12-19T16:00').fabric).toBe('jeans')
    expect(activeAttempt(answered, 'halke')).toBeNull()
  })
  it('ignores unknown answers and never re-answers', () => {
    const list = [at('halke', '2026-12-19T11:00', '2026-12-19T13:20')]
    expect(answerAttempt(list, list[0].id, 'maybe')).toEqual(list)
    const once = answerAttempt(list, list[0].id, 'geela', 1)
    expect(answerAttempt(once, list[0].id, 'haan', 2)[0].answer).toBe('geela')
  })
})

describe('accuracy', () => {
  it('is not ready before 3 answers', () => {
    const a = accuracy([at('halke', 'a', 'b', 'haan', 1), at('mota', 'a', 'b', 'geela', 2)])
    expect(a).toMatchObject({ total: 2, correct: 1, ready: false })
  })
  it('12 answers, 2 still wet → 83% (10 of 12)', () => {
    const list = Array.from({ length: 12 }, (_, i) =>
      at('halke', `s${i}`, `f${i}`, i < 2 ? 'geela' : i % 2 ? 'pehle' : 'haan', i),
    )
    expect(accuracy(list)).toEqual({ total: 12, correct: 10, pct: 83, ready: true })
  })
  it('empty history', () => {
    expect(accuracy([])).toEqual({ total: 0, correct: 0, pct: null, ready: false })
  })
})

describe('sanitizeAttempts', () => {
  it('drops junk from storage', () => {
    expect(sanitizeAttempts('nope')).toEqual([])
    const good = at('halke', '2026-12-19T11:00', '2026-12-19T13:20')
    expect(sanitizeAttempts([good, null, { fabric: 'silk' }, { ...good, answer: 'lol' }])).toEqual([good])
  })
})
