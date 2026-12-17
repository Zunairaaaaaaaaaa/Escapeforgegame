import gsap from 'gsap'
import { go } from '../core/screens'
import { t } from '../core/i18n'
import { sfx } from '../core/audio'
import '../puzzles'

const WORDS = ['OPEN', 'DOOR', 'LOCK', 'MAZE', 'GEAR', 'CLUE']
const pick = (a) => a[Math.floor(Math.random() * a.length)]

// Free practice for one puzzle type: no timer, no score, just repeat until you are comfortable.
export default function practice(el, { kind = 'keypad' } = {}) {
  el.innerHTML = `<div class="center">
    <h2>${t('practiceTitle', { kind: t('p_' + kind) })}</h2>
    <div class="panel"><div id="slot"></div></div>
    <p id="msg" class="status big"></p>
    <div class="row center-row"><button class="btn" id="another">${t('another')}</button>
    <button class="btn" id="back">${t('back')}</button></div></div>`
  const $ = (s) => el.querySelector(s)
  const config = () => ({
    kind,
    code: String(Math.floor(1000 + Math.random() * 9000)),
    word: pick(WORDS),
    length: 4,
    size: 3
  })
  function load() {
    $('#msg').textContent = ''
    const pz = document.createElement(`${kind}-puzzle`)
    const cfg = config()
    pz.config = cfg
    if (kind === 'keypad') $('#msg').textContent = `${cfg.code}`
    if (kind === 'cipher') $('#msg').textContent = `${cfg.word}`
    pz.addEventListener('solved', () => {
      sfx('solve')
      $('#msg').textContent = '✔ ' + t('solved')
    })
    pz.addEventListener('wrong', () => {
      sfx('wrong')
      const panel = $('.panel')
      panel.classList.remove('shake')
      void panel.offsetWidth
      panel.classList.add('shake')
    })
    $('#slot').replaceChildren(pz)
    gsap.fromTo(pz, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 })
  }
  $('#another').onclick = load
  $('#back').onclick = () => go('levels')
  load()
}
