import { reminderIcs } from '../lib/ics.js'
import { formatTime } from '../lib/time.js'
import { useI18n } from '../lib/i18n.js'

// One tap → a calendar event "Kapre utaaro" at the bring-in time, with an
// alarm 10 minutes before. The phone's calendar does the reminding.
export function downloadIcs(text, name = 'chhat-reminder.ics') {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (ios) {
    // iOS Safari offers "Add to Calendar" when it navigates to calendar data
    window.location.href = `data:text/calendar;charset=utf-8,${encodeURIComponent(text)}`
    return
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export default function ReminderButton({ at, city, timezone, onDone, className = '' }) {
  const { t } = useI18n()
  const go = () => {
    try {
      const time = formatTime(at)
      downloadIcs(
        reminderIcs({
          title: t('remind.title', { city }),
          description: t('remind.desc', { time }),
          at,
          timezone,
        }),
      )
      onDone?.(t('remind.toast'))
    } catch {
      /* never break the page for a reminder */
    }
  }
  return (
    <button type="button" onClick={go} className={className}>
      <span aria-hidden="true">📅</span>
      {t('remind.btn')}
    </button>
  )
}
