// Which day the Today card shows, and small formatting helpers (pure).
import { dayLaundryReport } from './drying.js'
import { bestSunHours, bestVentilationHours, windAlert } from './windows.js'
import { funIndexes, funOfTheDay } from './fun.js'
import { partsInTz, toMinutes } from './time.js'

/**
 * Pick "aaj" or "kal" automatically: once today's bring-in time has passed
 * (evening), the useful card is tomorrow's. Returns both reports so the UI
 * can still switch.
 */
export function buildDayReports(forecast, multipliers = {}, at = new Date()) {
  const tz = forecast.location?.timezone ?? 'Asia/Karachi'
  const now = partsInTz(tz, at)
  const nowStamp = `${now.date}T${String(now.h).padStart(2, '0')}:${String(now.m).padStart(2, '0')}`
  const idx = Math.max(0, forecast.days.findIndex((d) => d.date === now.date))
  const today = forecast.days[idx]
  const tomorrow = forecast.days[idx + 1]
  const reports = {
    aaj: today ? dayLaundryReport(forecast.hours, today.date, multipliers, today) : null,
    kal: tomorrow ? dayLaundryReport(forecast.hours, tomorrow.date, multipliers, tomorrow) : null,
  }
  const pastBringIn = reports.aaj && toMinutes(nowStamp) >= toMinutes(reports.aaj.bringInBy)
  const auto = pastBringIn && reports.kal ? 'kal' : 'aaj'
  return { reports, auto, nowStamp }
}

/** 2.39 → "2½", 3.05 → "3", 0.4 → "½" (nearest half hour, min ½). */
export function halfHours(h) {
  const r = Math.max(0.5, Math.round(h * 2) / 2)
  const whole = Math.floor(r)
  return `${whole || ''}${r % 1 ? '½' : ''}`
}

/**
 * The small decisions for one date, all pure: khidki (AQI), dhoop, dupatta
 * (wind) and the fun line. `air` may be null (no air data → no khidki).
 */
export function dayExtras(forecast, air, date) {
  const day = forecast.days.find((d) => d.date === date)
  const fun = day ? funOfTheDay(funIndexes(forecast.hours, day), date) : null
  return {
    vent: air?.hours ? bestVentilationHours(air.hours, forecast.hours, date) : null,
    sun: bestSunHours(forecast.hours, date),
    wind: windAlert(forecast.hours, date),
    fun,
  }
}
