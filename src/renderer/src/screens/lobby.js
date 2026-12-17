import { go } from '../core/screens'
import { esc } from '../core/esc'
import { t } from '../core/i18n'
import { getNet } from '../core/net'
import { mountChat } from '../core/chatPanel'
import { allLevels } from '../levels'

export default function lobby(el, { notice = '' } = {}) {
  const net = getNet()
  if (!net?.socket) {
    go('multiplayer')
    return
  }
  const host = net.you.host
  el.innerHTML = `<div class="page"><div class="row"><button class="btn small" id="leave">${t('mpLeave')}</button>
      <span class="status">● ${t('mpConnected')} — ${esc(net.you.name)}${host ? ' (' + t('mpHostTag') + ')' : ''}</span></div>
    <h1>${t('mpLobby')}</h1>
    ${notice ? `<p class="error big">${esc(notice)}</p>` : ''}
    ${
      net.hostInfo
        ? `<div class="share panel"><span>${t('mpShare')}</span>
        ${net.hostInfo.ips.length ? net.hostInfo.ips.map((ip) => `<b class="ip">${esc(ip)}:${net.hostInfo.port}</b>`).join('') : `<b class="ip">127.0.0.1:${net.hostInfo.port}</b>`}</div>`
        : ''
    }
    <div class="lobby-grid">
      <section><h3>${t('mpPlayers')}</h3><div id="players"></div>
        <h3>${t('mpMode')}</h3><div id="mode"></div>
        <h3>${t('mpRoom')}</h3><div id="level"></div>
        <h3>${t('difficulty')}</h3><div id="diff"></div>
        <div class="row" id="actions"></div></section>
      <section><h3>${t('mpChat')}</h3><div id="chatbox"></div></section>
    </div></div>`
  const $ = (s) => el.querySelector(s)
  const chat = mountChat($('#chatbox'), net)
  const offs = [chat.destroy]

  const seg = (name, opts, cur, enabled) =>
    `<div class="seg">${opts.map(([v, l]) => `<button class="btn small mode ${v === cur ? 'sel' : ''}" data-cfg="${name}" data-v="${esc(v)}" ${enabled ? '' : 'disabled'}>${l}</button>`).join('')}</div>`

  function render() {
    const l = net.lobby
    if (!l) return
    $('#players').innerHTML =
      l.players.map((p) => `<div class="player"><b>${esc(p.name)}</b>${p.host ? ` <small>${t('mpHostTag')}</small>` : ''}
        <span class="${p.host || p.ready ? 'ready' : 'notready'}">${p.host || p.ready ? '✔ ' + t('mpReady') : t('mpNotReady')}</span></div>`).join('') +
      (l.players.length < 2 ? `<p class="hint-text">${t('mpWaiting')}</p>` : '')
    $('#mode').innerHTML = seg('mode', [['race', '🏁 ' + t('mpRace')], ['coop', '🤝 ' + t('mpCoop')]], l.mode, host) +
      `<p class="hint-text">${l.mode === 'race' ? t('mpRaceDesc') : t('mpCoopDesc')}</p>`
    $('#level').innerHTML = host
      ? `<select id="levelsel" class="select">${allLevels.map((x) => `<option value="${esc(x.id)}" ${x.id === l.levelId ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select>`
      : `<b>${esc(allLevels.find((x) => x.id === l.levelId)?.title ?? l.levelId)}</b>`
    $('#diff').innerHTML = seg('difficulty', ['easy', 'normal', 'hard'].map((m) => [m, t(m)]), l.difficulty, host)
    const guest = l.players.find((p) => !p.host)
    const me = l.players.find((p) => p.id === net.you.id)
    $('#actions').innerHTML = host
      ? `<button class="btn primary" id="start" ${l.players.length === 2 && guest?.ready ? '' : 'disabled'}>${t('mpStart')}</button>`
      : `<button class="btn ${me?.ready ? '' : 'primary'}" id="ready">${me?.ready ? t('mpNotReady') : t('mpReadyBtn')}</button>`
    $('#actions').querySelector('#start')?.addEventListener('click', () => net.send('start'))
    $('#actions').querySelector('#ready')?.addEventListener('click', () => net.send('ready', { ready: !me?.ready }))
    el.querySelectorAll('[data-cfg]').forEach(
      (b) => (b.onclick = () => net.send('config', { ...l, [b.dataset.cfg]: b.dataset.v }))
    )
    $('#levelsel')?.addEventListener('change', (e) => net.send('config', { ...l, levelId: e.target.value }))
  }
  render()

  offs.push(net.on('lobby', render))
  offs.push(net.on('peer-left', (p) => chat.system(t('mpPeerLeft', { name: p.name }))))
  offs.push(
    net.on('start', (s) => {
      const level = allLevels.find((l) => l.id === s.levelId)
      if (!level) return chat.system('Unknown room: ' + s.levelId)
      go('game', { level, mp: { net, mode: s.mode, seed: s.seed, difficulty: s.difficulty, players: s.players } })
    })
  )
  const lost = (msg) => () => {
    net.close()
    go('multiplayer', { notice: msg })
  }
  offs.push(net.on('host-left', lost(t('mpHostLeft'))))
  offs.push(net.on('disconnect', lost(t('mpLost'))))

  $('#leave').onclick = () => {
    offs.forEach((f) => f())
    net.close()
    go('multiplayer')
  }
  return { destroy: () => offs.forEach((f) => f()) }
}
