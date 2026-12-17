import { go } from '../core/screens'
import { esc } from '../core/esc'
import { t } from '../core/i18n'
import { getNet } from '../core/net'

const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function mpresult(el, { result }) {
  const net = getNet()
  let title, sub = ''
  if (result.mode === 'coop') {
    title = result.won ? t('mpTogether') : t('mpCoopLost')
    if (result.won) sub = `<div class="stars">${'★'.repeat(result.stars)}${'☆'.repeat(3 - result.stars)}</div><p>${t('time')}: ${mmss(result.timeUsed)}</p>`
  } else if (result.winnerId === null) title = t('mpDraw')
  else if (result.winnerId === net?.you?.id) {
    title = t('mpWin')
    sub = `<p>${t('time')}: ${mmss(result.times?.[result.winnerId] ?? 0)}</p>`
  } else title = t('mpLose', { name: esc(result.winnerName) })
  el.innerHTML = `<div class="center"><h1>${title}</h1>${sub}
    <button class="btn primary" id="lobby">${t('mpBackLobby')}</button></div>`
  const off = net ? [net.on('host-left', () => go('multiplayer', { notice: t('mpHostLeft') })), net.on('disconnect', () => go('multiplayer', { notice: t('mpLost') }))] : []
  el.querySelector('#lobby').onclick = () => go(net?.socket ? 'lobby' : 'multiplayer')
  return { destroy: () => off.forEach((f) => f()) }
}
