import { go } from '../core/screens'
import { esc } from '../core/esc'
import { t } from '../core/i18n'
import { Net, setNet, getNet, hostUrl } from '../core/net'
import * as store from '../core/store'

const NAME_KEY = 'escapeforge.mpname'

export default function multiplayer(el, { notice = '' } = {}) {
  getNet()?.close() // arriving here always means "not in a session"
  setNet(null)
  const defaultName = localStorage.getItem(NAME_KEY) || store.currentUser()?.username || 'Player'
  el.innerHTML = `<div class="page narrow-page"><button class="btn small" id="back">${t('back')}</button>
    <h1>${t('mpTitle')}</h1>
    ${notice ? `<p class="error big">${esc(notice)}</p>` : ''}
    <label class="field">${t('mpName')}<input id="name" maxlength="20" value="${esc(defaultName)}" /></label>
    <div class="mp-grid">
      <section class="panel mp-card"><h3>${t('mpHost')}</h3>
        <p class="hint-text">${t('mpFirewall')}</p>
        <button class="btn primary" id="host">${t('mpHost')}</button></section>
      <section class="panel mp-card"><h3>${t('mpJoin')}</h3>
        <label class="field">${t('mpIp')}<input id="ip" placeholder="192.168.1.20" maxlength="100" /></label>
        <label class="field">${t('mpPort')}<input id="port" type="number" value="3737" min="1" max="65535" /></label>
        <button class="btn primary" id="join">${t('mpConnect')}</button></section>
    </div>
    <p id="err" class="error" role="alert"></p></div>`
  const $ = (s) => el.querySelector(s)
  const name = () => {
    const n = $('#name').value.trim().slice(0, 20) || 'Player'
    localStorage.setItem(NAME_KEY, n)
    return n
  }
  const busy = (on) => el.querySelectorAll('button').forEach((b) => (b.disabled = on))
  const fail = (e) => {
    busy(false)
    $('#err').textContent = e.message ?? String(e)
  }
  $('#back').onclick = () => go('menu')

  $('#host').onclick = async () => {
    $('#err').textContent = ''
    busy(true)
    try {
      if (!window.api?.lan) throw new Error('Hosting needs the desktop app.')
      const r = await window.api.lan('host')
      if (!r.ok) throw new Error(r.error)
      const net = new Net()
      net.hostInfo = { ips: r.ips, port: r.port }
      setNet(net)
      await net.connect(`http://127.0.0.1:${r.port}`, { name: name(), token: r.token })
      go('lobby')
    } catch (e) {
      getNet()?.close()
      setNet(null)
      window.api?.lan('stop')
      fail(e)
    }
  }

  $('#join').onclick = async () => {
    $('#err').textContent = ''
    busy(true)
    $('#err').textContent = t('mpConnecting')
    try {
      const net = new Net()
      setNet(net)
      await net.connect(hostUrl($('#ip').value, $('#port').value), { name: name() })
      go('lobby')
    } catch (e) {
      setNet(null)
      fail(e)
    }
  }
}
