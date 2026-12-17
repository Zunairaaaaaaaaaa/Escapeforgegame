import { go } from '../core/screens'
import { esc } from '../core/esc'
import { t } from '../core/i18n'
import { chapters, allLevels } from '../levels'
import { getMode, setMode } from '../core/progress'
import { suggest } from '../core/suggest'
import * as store from '../core/store'

export default function levels(el) {
  let alive = true
  el.innerHTML = `<div class="page"><p class="hint-text">${t('loading')}</p></div>`
  render()
  return { destroy: () => (alive = false) }

  async function render() {
    const [progress, saves, stats] = await Promise.all([store.getProgress(), store.listSaves(), store.getStats()])
    if (!alive) return
    const savedIds = new Set(saves.map((s) => s.levelId))
    let prevDone = true // a level unlocks when the previous one is completed
    const html = chapters
      .map((ch) => {
        const cards = ch.levels
          .map((lvl, i) => {
            if (!lvl) {
              prevDone = false
              return `<div class="card locked"><b>${i + 1}</b><small>${t('soon')}</small></div>`
            }
            const done = progress[lvl.id]
            const unlocked = prevDone
            prevDone = !!done
            const stars = done ? '★'.repeat(done.stars) + '☆'.repeat(3 - done.stars) : ''
            const sub = !unlocked ? t('locked') : savedIds.has(lvl.id) ? t('inProgress') : stars || t('newLevel')
            return `<button class="card ${unlocked ? '' : 'locked'}" data-id="${esc(lvl.id)}" ${unlocked ? '' : 'disabled'}>
              <b>${i + 1}. ${esc(lvl.title)}</b><small>${sub}</small></button>`
          })
          .join('')
        return `<h2>${t(ch.name)}</h2><div class="cards">${cards}</div>`
      })
      .join('')

    const mode = getMode()
    el.innerHTML = `<div class="page"><button class="btn small" id="back">${t('back')}</button>
      <h1>${t('campaign')}</h1>
      <div class="modes">${t('difficulty')}: ${['easy', 'normal', 'hard']
        .map((m) => `<button class="btn small mode ${m === mode ? 'sel' : ''}" data-mode="${m}">${t(m)}</button>`)
        .join('')}</div>
      <div id="sug"></div>${html}</div>`
    const $ = (s) => el.querySelector(s)
    $('#back').onclick = () => go('menu')
    el.querySelectorAll('.mode').forEach((b) => {
      b.onclick = async () => {
        await store.saveSettings({ mode: b.dataset.mode })
        render()
      }
    })
    el.querySelectorAll('[data-id]').forEach((b) => {
      b.onclick = async () => {
        const lvl = allLevels.find((l) => l.id === b.dataset.id)
        if (savedIds.has(lvl.id)) {
          const save = await store.getSave(lvl.id)
          if (save) return askResume(lvl, save)
        }
        go('game', { level: lvl })
      }
    })
    showSuggestions(progress, stats, mode)
  }

  function askResume(level, save) {
    const m = document.createElement('div')
    m.className = 'modal'
    m.innerHTML = `<div class="panel"><h3>${esc(level.title)}</h3><p>${t('resumeTitle')}</p>
      <div class="row center-row"><button class="btn primary" id="res">${t('resume')}</button>
      <button class="btn" id="new">${t('restart')}</button></div></div>`
    el.appendChild(m)
    m.querySelector('#res').onclick = () => go('game', { level, resume: save })
    m.querySelector('#new').onclick = () => go('game', { level })
    m.onclick = (e) => e.target === m && m.remove()
  }

  function showSuggestions(progress, stats, mode) {
    const s = suggest({ progress, stats, levels: allLevels, mode })
    const cards = []
    if (s.next) {
      const kinds = s.next.kinds?.length ? `<small>${t('containsPuzzles', { list: s.next.kinds.map((k) => t('p_' + k)).join(', ') })}</small>` : ''
      cards.push(`<div class="sug"><b>${t('nextRoom')}</b><p>${esc(t(s.next.key, s.next.vars))}</p>${kinds}
        ${s.next.level ? `<button class="btn small primary" data-sug-play="${esc(s.next.level.id)}">${t('play')}</button>` : ''}</div>`)
    }
    if (s.practice) {
      const kind = t('p_' + s.practice.kind)
      cards.push(`<div class="sug"><b>${t('practise')}: ${kind}</b><p>${esc(t(s.practice.key, { ...s.practice.vars, kind }))}</p>
        <button class="btn small" data-sug-practice="${esc(s.practice.kind)}">${t('practiseNow')}</button></div>`)
    }
    if (s.difficulty) {
      cards.push(`<div class="sug"><b>${t('difficulty')}</b><p>${esc(t(s.difficulty.key, { ...s.difficulty.vars, mode: t(s.difficulty.mode) }))}</p>
        <button class="btn small" data-sug-mode="${s.difficulty.mode}">${t('useMode', { mode: t(s.difficulty.mode) })}</button></div>`)
    }
    const box = el.querySelector('#sug')
    box.innerHTML = `<h2>${t('forYou')}</h2><div class="cards">${cards.join('')}</div>`
    box.querySelector('[data-sug-play]')?.addEventListener('click', (e) =>
      el.querySelector(`[data-id="${e.target.dataset.sugPlay}"]`)?.click()
    )
    box.querySelector('[data-sug-practice]')?.addEventListener('click', (e) => go('practice', { kind: e.target.dataset.sugPractice }))
    box.querySelector('[data-sug-mode]')?.addEventListener('click', async (e) => {
      await store.saveSettings({ mode: e.target.dataset.sugMode })
      go('levels')
    })
  }
}
