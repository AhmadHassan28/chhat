// Share helpers (pure). The text forward for WhatsApp family groups and the
// small facts both share formats need. Strings come in through `t`, so this
// file stays testable without React (CLAUDE.md §3 P0-4).

import { addMinutes, parseLocal, shortDate, weekdayName } from './time.js'

/** Shown on the card and at the end of the forwarded text. Update at deploy. */
export const APP_URL = 'chhat.vercel.app'

export const BAND_EMOJI = { high: '☀️', mid: '⛅', low: '🌥️', none: '🌧️' }

/** "11:00" → "11", "15:30" → "3:30" (12-hour, as people say it). */
export function spokenTime(stamp) {
  const { h, m } = parseLocal(stamp)
  const h12 = h % 12 === 0 ? 12 : h % 12
  return m === 0 ? String(h12) : `${h12}:${String(m).padStart(2, '0')}`
}

/** Day word for the razai line: "Aaj", "Kal" or a weekday name. */
export function dayWord(dateISO, todayISO, lang, t) {
  if (!dateISO) return null
  if (dateISO === todayISO) return t('share.today')
  if (dateISO === addMinutes(`${todayISO}T00:00`, 24 * 60).slice(0, 10)) return t('share.tomorrow')
  return weekdayName(dateISO, lang)
}

/**
 * Everything both share formats show, from one day report.
 * extras: { khidki, fun } — optional one-liners (filled in by Prompt 7).
 */
export function shareSummary({ report, cityName, razai, todayISO, lang, t, headline, personaLabel, extras = {} }) {
  const w = report.bestWindow
  return {
    city: cityName,
    date: report.date,
    dateLabel: shortDate(report.date),
    score: report.score,
    band: report.band,
    emoji: BAND_EMOJI[report.band],
    daalo: w ? spokenTime(w.start) : null,
    utaaro: w ? spokenTime(report.bringInBy) : null,
    razaiDay: razai ? dayWord(razai.date, todayISO, lang, t) : null,
    khidki: extras.khidki ?? null,
    fun: extras.fun ?? null,
    headline,
    personaLabel,
  }
}

/** The family-group text, exactly in the CLAUDE.md §3 P0-4 format. */
export function shareText(s, t, url = APP_URL) {
  const plan = s.daalo
    ? t('share.plan', { start: s.daalo, end: s.utaaro })
    : t('share.noPlan')
  const lines = [
    `🧺 ${t('app.name')} · ${s.city} · ${s.dateLabel}`,
    `${t('share.dhulai')}: ${s.score}/10 ${s.emoji} ${plan}`,
    `🛏️ ${t('share.razai')}: ${s.razaiDay ?? t('share.razaiNone')}`,
  ]
  if (s.khidki) lines.push(`🌫️ ${t('share.khidki')}: ${s.khidki}`)
  if (s.fun) lines.push(`😋 ${s.fun}`)
  lines.push(`${s.personaLabel}: ${s.headline}`)
  lines.push(url)
  return lines.join('\n')
}

/** "chhat-lahore-2026-12-20.png" */
export function shareFileName(city, date) {
  const slug = String(city)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `chhat-${slug || 'shehar'}-${date}.png`
}

/** Can this browser share a file through the native share sheet? */
export function canShareFile(nav, file) {
  try {
    return Boolean(nav?.share && nav?.canShare && nav.canShare({ files: [file] }))
  } catch {
    return false
  }
}
