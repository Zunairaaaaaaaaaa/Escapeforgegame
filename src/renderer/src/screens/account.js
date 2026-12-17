import { go } from '../core/screens'
import { esc } from '../core/esc'
import { t } from '../core/i18n'
import * as store from '../core/store'

// same rules the database enforces, checked first so the player gets instant, clear feedback
const USER_RE = /^(?! )(?!.* {2})(?!.* $)[A-Za-z0-9_. -]{3,20}$/

export default function account(el) {
  let mode = 'login' // 'login' | 'signup'
  let username = ''
  let error = ''
  let canSwitch = false // offer "Log in instead" after "name already taken"
  let busy = false
  render()

  function render() {
    const signup = mode === 'signup'
    el.innerHTML = `
      <div class="center auth">
        <h1 class="logo small">EscapeForge</h1>
        <p class="tagline">${t('welcome')}</p>
        <div class="tabs auth-tabs">
          <button type="button" class="tab ${signup ? '' : 'sel'}" data-mode="login">${t('login')}</button>
          <button type="button" class="tab ${signup ? 'sel' : ''}" data-mode="signup">${t('signup')}</button>
        </div>
        <form id="form" class="panel auth-form" autocomplete="off" novalidate>
          <label>${t('username')}<input id="u" maxlength="20" autocomplete="username" value="${esc(username)}" /></label>
          ${signup ? `<small class="hint-text">${t('usernameHint')}</small>` : ''}
          <label>${t('password')}<input id="p" type="password" maxlength="72" autocomplete="${signup ? 'new-password' : 'current-password'}" /></label>
          ${signup ? `<small class="hint-text">${t('passwordHint')}</small>
          <label>${t('confirmPassword')}<input id="p2" type="password" maxlength="72" autocomplete="new-password" /></label>` : ''}
          <label class="chk"><input type="checkbox" id="show" /> ${t('showPassword')}</label>
          ${error ? `<div class="banner error" role="alert">⚠ ${esc(error)}${canSwitch ? ` <button type="button" class="btn small" id="switch">${t('loginInstead')}</button>` : ''}</div>` : ''}
          <button class="btn primary" type="submit" id="go" ${busy ? 'disabled' : ''}>${busy ? t('working') : signup ? t('createAccount') : t('login')}</button>
        </form>
        <button class="btn" id="guest">${t('guestBtn')}</button>
        <p class="hint-text narrow">${t('guestNote')}</p>
      </div>`
    const $ = (s) => el.querySelector(s)
    el.querySelectorAll('[data-mode]').forEach((b) => {
      b.onclick = () => {
        username = $('#u').value
        mode = b.dataset.mode
        error = ''
        canSwitch = false
        render()
      }
    })
    $('#show').onchange = (e) => el.querySelectorAll('#p, #p2').forEach((i) => (i.type = e.target.checked ? 'text' : 'password'))
    $('#guest').onclick = () => go('menu')
    $('#switch')?.addEventListener('click', () => {
      mode = 'login'
      error = ''
      canSwitch = false
      render()
    })
    $('#form').onsubmit = async (e) => {
      e.preventDefault()
      username = $('#u').value.trim()
      const pw = $('#p').value
      if (signup) {
        if (!USER_RE.test(username)) return fail(t('usernameHint'))
        if (pw.length < 6) return fail(t('passwordHint'))
        if (pw !== $('#p2').value) return fail(t('passwordsDiffer'))
      } else if (!username || !pw) return fail(t('username') + ' / ' + t('password'))
      busy = true
      error = ''
      render()
      const r = await (signup ? store.signup : store.login)(username, pw)
      if (r.ok) return go('menu')
      busy = false
      canSwitch = signup && /already taken/i.test(r.error)
      fail(r.error)
    }
    ;($('#u').value ? $('#p') : $('#u')).focus()
  }

  function fail(msg) {
    error = msg
    render()
  }
}
