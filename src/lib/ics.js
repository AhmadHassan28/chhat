// "Utaarne ka yaad dilao": a one-event calendar file (.ics) the phone's own
// calendar can import. No server, no permission prompt, no notifications API.
// Pure functions; the page only turns the text into a download.

const pad = (n) => String(n).padStart(2, '0')

// Offset of an IANA time zone at a given UTC instant, in minutes (PKT = +300).
export function tzOffsetMinutes(timezone, utcMs) {
  try {
    const f = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    })
    const p = Object.fromEntries(f.formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]))
    const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second)
    return Math.round((asUtc - utcMs) / 60000)
  } catch {
    return 300 // Pakistan has no DST: a safe fallback
  }
}

// Local wall-clock stamp "YYYY-MM-DDTHH:MM" in `timezone` → UTC milliseconds.
export function localToUtcMs(stamp, timezone) {
  const [d, t = '00:00'] = stamp.split('T')
  const [y, mo, da] = d.split('-').map(Number)
  const [h, mi] = t.split(':').map(Number)
  const guess = Date.UTC(y, mo - 1, da, h, mi)
  const off = tzOffsetMinutes(timezone, guess)
  // second pass settles the rare case where the guess sits across a DST jump
  const off2 = tzOffsetMinutes(timezone, guess - off * 60000)
  return guess - off2 * 60000
}

const icsStamp = (ms) => {
  const d = new Date(ms)
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`
}
// RFC 5545 text escaping
const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

/**
 * Calendar text for one reminder.
 * @param {{ title: string, description?: string, at: string, timezone: string,
 *           minutes?: number, alarmBefore?: number, uid?: string, now?: number }} o
 */
export function reminderIcs({ title, description = '', at, timezone, minutes = 15, alarmBefore = 10, uid, now = Date.now() }) {
  const start = localToUtcMs(at, timezone)
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Chhat//Ghar ka mausam//UR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid || `chhat-${start}@chhat`}`,
    `DTSTAMP:${icsStamp(now)}`,
    `DTSTART:${icsStamp(start)}`,
    `DTEND:${icsStamp(start + minutes * 60000)}`,
    `SUMMARY:${esc(title)}`,
    ...(description ? [`DESCRIPTION:${esc(description)}`] : []),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(title)}`,
    `TRIGGER:-PT${Math.max(0, Math.round(alarmBefore))}M`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.join('\r\n') + '\r\n'
}
