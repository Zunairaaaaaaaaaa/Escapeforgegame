import { esc } from './esc'
import { t } from './i18n'

// Small chat box shared by lobby and game. Messages are inserted as escaped text.
export function mountChat(container, net) {
  container.innerHTML = `<div class="chat"><div class="chat-log" id="clog" aria-live="polite"></div>
    <form class="chat-form"><input id="cin" maxlength="200" placeholder="${esc(t('mpTypeMsg'))}" autocomplete="off" />
    <button class="btn small" type="submit">${t('mpSend')}</button></form></div>`
  const log = container.querySelector('#clog')
  const add = (m) => {
    const row = document.createElement('div')
    row.className = 'chat-row' + (m.id === net.you?.id ? ' mine' : '') + (m.system ? ' sys' : '')
    if (m.system) row.textContent = m.text
    else {
      const b = document.createElement('b')
      b.textContent = m.from + ': '
      row.append(b, document.createTextNode(m.text))
    }
    log.appendChild(row)
    log.scrollTop = log.scrollHeight
  }
  net.chatLog.forEach(add)
  const off = net.on('chat', add)
  container.querySelector('form').onsubmit = (e) => {
    e.preventDefault()
    const inp = container.querySelector('#cin')
    if (inp.value.trim()) net.send('chat', { text: inp.value })
    inp.value = ''
  }
  return { system: (text) => add({ system: true, text }), destroy: off }
}
