import { useI18n } from '../lib/i18n.js'

// "Family group ke liye copy karo": copies the forward text (lib/share.js).
// Clipboard API first; the old textarea trick for browsers without it.
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
    document.body.appendChild(ta)
    ta.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    }
    ta.remove()
    return ok
  }
}

export default function TextForward({ text, onDone }) {
  const { t } = useI18n()
  return (
    <button
      type="button"
      className="btn btn-ghost w-full px-4 text-[0.95rem] whitespace-nowrap"
      onClick={async () => onDone(t((await copyText(text)) ? 'share.copied' : 'share.copyFail'))}
    >
      <span aria-hidden="true">📋</span>
      {t('share.copy')}
    </button>
  )
}
