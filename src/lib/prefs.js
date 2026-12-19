// Tiny safe wrapper around localStorage for user preferences.
// Private mode / disabled storage must never crash the app.
const PREFIX = 'chhat.'

export function readPref(key, fallback = null) {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function writePref(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* storage full or blocked — preferences just won't persist */
  }
}
