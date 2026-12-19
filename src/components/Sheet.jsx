import { useEffect, useRef } from 'react'

// Reusable bottom sheet on native <dialog>: focus trap, Esc to close,
// tap on the backdrop closes, slides up (see dialog.sheet in index.css).
export default function Sheet({ title, titleId, onClose, closeLabel, children, footer }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    const onCancel = (e) => {
      e.preventDefault()
      onClose()
    }
    d?.addEventListener('cancel', onCancel)
    return () => d?.removeEventListener('cancel', onCancel)
  }, [onClose])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClick={(e) => e.target === ref.current && onClose()}
      className="sheet m-0 mt-auto max-h-[90dvh] w-full max-w-none bg-transparent p-0 backdrop:bg-ink/45 sm:mx-auto sm:max-w-md"
    >
      <div className="flex max-h-[90dvh] flex-col rounded-t-[28px] bg-paper shadow-2xl">
        <div className="px-5 pt-3">
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-ink/15" aria-hidden="true" />
          <div className="flex items-center justify-between">
            <h2 id={titleId} className="text-xl font-extrabold">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="tap -mr-2 grid place-items-center rounded-full text-ink-soft hover:text-ink"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pt-2 pb-4">{children}</div>
        {footer && <div className="border-t border-ink/10 px-5 pt-3 pb-[max(env(safe-area-inset-bottom),16px)]">{footer}</div>}
      </div>
    </dialog>
  )
}
