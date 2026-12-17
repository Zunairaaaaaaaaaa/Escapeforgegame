// Device settings (language, theme). Mirrored to the database for signed-in players (see store.js).
import { setLang } from './i18n'

const KEY = 'escapeforge.settings'
const THEMES = ['night', 'parchment', 'contrast']

export function getSettings() {
  try {
    return { lang: 'en', theme: 'night', ...JSON.parse(localStorage.getItem(KEY)) }
  } catch {
    return { lang: 'en', theme: 'night' }
  }
}

export function applySettings() {
  const s = getSettings()
  setLang(s.lang)
  const root = document.documentElement
  root.lang = s.lang
  root.dir = s.lang === 'ur' ? 'rtl' : 'ltr'
  root.dataset.theme = THEMES.includes(s.theme) ? s.theme : 'night'
}

export function updateSettings(patch) {
  localStorage.setItem(KEY, JSON.stringify({ ...getSettings(), ...patch }))
  applySettings()
}
