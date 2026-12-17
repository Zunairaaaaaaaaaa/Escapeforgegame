import { go } from '../core/screens'
import { t } from '../core/i18n'

export default function result(el, { level, test, won, stars, timeLeft, hints, rank, achievements = [] }) {
  const mmss = `${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, '0')}`
  el.innerHTML = `
    <div class="center">
      <h1>${won ? t('escaped') : t('timeUp')}</h1>
      ${
        won
          ? `<div class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
      <p>${t('timeLeft')} ${mmss} · ${t('hintsUsed')} ${hints}</p>
      ${rank ? `<p class="status big">${t('rank', { n: rank })}</p>` : ''}`
          : `<p>${t('timeUpText')}</p>`
      }
      <div class="ach-row">${achievements.map((k) => `<div class="ach-toast">🏆 ${t('newAch')}: <b>${t('ach_' + k)}</b><small>${t('ach_' + k + '_d')}</small></div>`).join('')}</div>
      <button class="btn primary" id="retry">${t('playAgain')}</button>
      <button class="btn" id="levels">${test ? t('backEditor') : t('levels')}</button>
    </div>`
  el.querySelector('#retry').onclick = () => go('game', { level, test })
  el.querySelector('#levels').onclick = () => (test ? go(test.back, test.params) : go('levels'))
}
