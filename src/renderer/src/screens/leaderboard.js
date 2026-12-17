import { go } from '../core/screens'
import { esc } from '../core/esc'
import { t } from '../core/i18n'
import { chapters } from '../levels'
import * as store from '../core/store'

const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function leaderboard(el, { levelId = 'tutorial', mode = '' } = {}) {
  let alive = true
  const me = store.currentUser()?.username
  const tabs = chapters
    .map(
      (ch) =>
        `<div class="lb-chapter"><small>${t(ch.name)}</small>${ch.levels
          .filter(Boolean)
          .map((l) => `<button class="btn small mode ${l.id === levelId ? 'sel' : ''}" data-level="${esc(l.id)}">${esc(l.title)}</button>`)
          .join('')}</div>`
    )
    .join('')
  el.innerHTML = `<div class="page"><button class="btn small" id="back">${t('back')}</button>
    <h1>${t('boards')}</h1>
    <div class="lb-tabs">${tabs}</div>
    <div class="modes">${t('mode')}: ${[['', t('all')], ['easy', t('easy')], ['normal', t('normal')], ['hard', t('hard')]]
      .map(([m, l]) => `<button class="btn small mode ${m === mode ? 'sel' : ''}" data-mode="${m}">${l}</button>`)
      .join('')}</div>
    <div id="table"><p class="hint-text">${t('loading')}</p></div></div>`
  el.querySelector('#back').onclick = () => go('menu')
  el.querySelectorAll('[data-level]').forEach((b) => (b.onclick = () => go('leaderboard', { levelId: b.dataset.level, mode })))
  el.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => go('leaderboard', { levelId, mode: b.dataset.mode })))

  store.leaderboard(levelId, mode || null).then((rows) => {
    if (!alive) return
    el.querySelector('#table').innerHTML = rows.length
      ? `<table class="tbl"><thead><tr><th>#</th><th>${t('player')}</th><th>${t('time')}</th><th>${t('stars')}</th><th>${t('hints')}</th><th>${t('mode')}</th></tr></thead><tbody>${rows
          .map(
            (r) => `<tr class="${r.username === me ? 'me' : ''}"><td>${r.rank}</td><td>${esc(r.username)}</td><td>${fmt(r.timeUsed)}</td><td>${'★'.repeat(r.stars)}</td><td>${r.hints}</td><td>${t(r.mode)}</td></tr>`
          )
          .join('')}</tbody></table>`
      : `<p class="hint-text">${t('boardEmpty')}</p>`
  })
  return { destroy: () => (alive = false) }
}
