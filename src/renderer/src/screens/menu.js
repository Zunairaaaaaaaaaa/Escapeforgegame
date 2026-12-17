import { go } from '../core/screens'
import { esc } from '../core/esc'
import { t } from '../core/i18n'
import * as store from '../core/store'

export default function menu(el) {
  const user = store.currentUser()
  el.innerHTML = `
    <div class="userbar">
      <span>${user ? t('signedAs', { name: esc(user.username) }) : t('guest')}</span>
      <button class="btn small" id="auth">${user ? t('logout') : t('login')}</button>
    </div>
    <div class="center menu">
      <h1 class="logo">EscapeForge</h1>
      <p class="tagline">${t('tagline')}</p>
      <button class="btn primary" id="play">${t('menuPlay')}</button>
      <button class="btn" id="editor">${t('menuEditor')}</button>
      <button class="btn" id="boards">${t('menuBoards')}</button>
      <button class="btn" id="stats">${t('menuStats')}</button>
      <button class="btn" id="settings">${t('menuSettings')}</button>
      <button class="btn" id="multi">${t('menuMulti')}</button>
    </div>`
  const $ = (s) => el.querySelector(s)
  $('#play').onclick = () => go('levels')
  $('#editor').onclick = () => go('rooms')
  $('#boards').onclick = () => go('leaderboard')
  $('#stats').onclick = () => go('dashboard')
  $('#settings').onclick = () => go('settings')
  $('#multi').onclick = () => go('multiplayer')
  $('#auth').onclick = async () => {
    if (user) await store.logout()
    go('account')
  }
}
