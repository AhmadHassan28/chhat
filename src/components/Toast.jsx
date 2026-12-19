import { useCallback, useEffect, useRef, useState } from 'react'

// One small message above the bottom nav ("Copy ho gaya…"). aria-live so
// screen readers hear it; disappears on its own.
export function useToast(ms = 2800) {
  const [msg, setMsg] = useState(null)
  const timer = useRef(null)
  const show = useCallback(
    (text) => {
      clearTimeout(timer.current)
      setMsg({ text, id: Date.now() })
      timer.current = setTimeout(() => setMsg(null), ms)
    },
    [ms],
  )
  useEffect(() => () => clearTimeout(timer.current), [])
  return [msg, show]
}

export default function Toast({ msg }) {
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex justify-center px-4">
      {msg && (
        <p key={msg.id} className="toast max-w-sm rounded-2xl bg-ink px-4 py-3 text-center text-sm font-bold text-paper shadow-xl">
          {msg.text}
        </p>
      )}
    </div>
  )
}
