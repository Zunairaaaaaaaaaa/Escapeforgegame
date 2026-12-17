import { go } from '../core/screens'
import { esc } from '../core/esc'
import { t, getLang } from '../core/i18n'
import { getSettings } from '../core/settings'
import { getMode } from '../core/progress'
import { getVolume, setVolume, isMuted, setMuted, getMusicMode, setMusicMode, getMusicVolume, setMusicVolume } from '../core/audio'
import * as store from '../core/store'

export default function settings(el) {
  let alive = true
  window.api?.music?.('list').then((files) => alive && render(el, files ?? []))
  if (!window.api?.music) render(el, [])
  return { destroy: () => (alive = false) }
}

function render(el, files) {
  const s = getSettings()
  const mmode = getMusicMode()
  const seg = (name, options, current) =>
    `<div class="seg">${options.map(([v, label]) => `<button class="btn small mode ${v === current ? 'sel' : ''}" data-set="${name}" data-v="${v}">${label}</button>`).join('')}</div>`

  el.innerHTML = `<div class="page narrow-page"><button class="btn small" id="back">${t('back')}</button>
    <h1>${t('settings')}</h1>
    <div class="set-row"><span>${t('language')}</span>${seg('lang', [['en', 'English'], ['ur', 'اردو']], getLang())}</div>
    <p class="hint-text">${t('langNote')}</p>
    <div class="set-row"><span>${t('theme')}</span>${seg('theme', [['night', t('themeNight')], ['parchment', t('themeParchment')], ['contrast', t('themeContrast')]], s.theme)}</div>
    <div class="set-row"><span>${t('defaultMode')}</span>${seg('mode', ['easy', 'normal', 'hard'].map((m) => [m, t(m)]), getMode())}</div>
    <div class="set-row"><span>${t('sound')}</span>
      <input id="vol" type="range" min="0" max="1" step="0.05" value="${getVolume()}" aria-label="${t('volume')}" />
      <label class="chk"><input type="checkbox" id="mute" ${isMuted() ? 'checked' : ''} /> ${t('mute')}</label></div>
    <div class="set-row"><span>${t('musicTitle')}</span>${seg('music', [['nature', t('musicNature')], ['playlist', t('musicPlaylist')], ['off', t('musicOff')]], mmode)}</div>
    <div class="set-row"><span>${t('musicVolume')}</span>
      <input id="mvol" type="range" min="0" max="1" step="0.05" value="${getMusicVolume()}" aria-label="${t('musicVolume')}" /></div>
    ${
      mmode === 'playlist'
        ? `<div class="set-row"><span></span><button class="btn small" id="pick">${t('musicPick')}</button>
      <small class="hint-text">${files.length ? esc(t('musicFiles', { n: files.length })) : t('musicNone')}</small>
      ${files.length ? `<button class="btn small danger" id="clear">${t('musicClear')}</button>` : ''}</div>`
        : ''
    }
    <p class="hint-text">${t('musicNote')}</p>
  </div>`
  const $ = (q) => el.querySelector(q)
  $('#back').onclick = () => go('menu')
  el.querySelectorAll('[data-set]').forEach((b) => {
    b.onclick = async () => {
      if (b.dataset.set === 'music') {
        setMusicMode(b.dataset.v)
        return go('settings')
      }
      await store.saveSettings({ [b.dataset.set]: b.dataset.v })
      go('settings') // redraw (language / theme change)
    }
  })
  $('#vol').oninput = (e) => setVolume(+e.target.value)
  $('#mute').onchange = (e) => setMuted(e.target.checked)
  $('#mvol').oninput = (e) => setMusicVolume(+e.target.value)
  $('#pick')?.addEventListener('click', async () => {
    if (await window.api.music('pick')) {
      setMusicMode('nature') // restart the playlist so the new files are used
      setMusicMode('playlist')
      go('settings')
    }
  })
  $('#clear')?.addEventListener('click', async () => {
    await window.api.music('clear')
    go('settings')
  })
}
