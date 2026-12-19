import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { readPref, writePref } from '../lib/prefs.js'
import {
  accuracy, activeAttempt, addAttempt, answerAttempt, multipliersFrom, pendingFeedback, sanitizeAttempts,
} from '../lib/feedback.js'

// Feedback history lives only in this phone's localStorage (CLAUDE.md §2.4).
const KEY = 'feedback.v1'
const FeedbackContext = createContext(null)

export function FeedbackProvider({ children }) {
  const [attempts, setAttempts] = useState(() => sanitizeAttempts(readPref(KEY, [])))
  const save = useCallback((fn) => {
    setAttempts((prev) => {
      const next = fn(prev)
      writePref(KEY, next)
      return next
    })
  }, [])

  const value = useMemo(
    () => ({
      attempts,
      multipliers: multipliersFrom(attempts),
      accuracy: accuracy(attempts),
      hung: (a) => save((prev) => addAttempt(prev, a)),
      answer: (id, ans) => save((prev) => answerAttempt(prev, id, ans)),
      active: (fabric) => activeAttempt(attempts, fabric),
      pending: (nowStamp) => pendingFeedback(attempts, nowStamp),
      clear: () => save(() => []),
    }),
    [attempts, save],
  )
  return <FeedbackContext.Provider value={value}>{children}</FeedbackContext.Provider>
}

export function useFeedback() {
  const ctx = useContext(FeedbackContext)
  if (!ctx) throw new Error('useFeedback must be used inside <FeedbackProvider>')
  return ctx
}
