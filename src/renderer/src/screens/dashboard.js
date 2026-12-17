import { Chart, BarController, LineController, BarElement, LineElement, PointElement, CategoryScale, LinearScale, Tooltip } from 'chart.js'
import { go } from '../core/screens'
import { esc } from '../core/esc'
import { t } from '../core/i18n'
import { allLevels } from '../levels'
import * as store from '../core/store'

Chart.register(BarController, LineController, BarElement, LineElement, PointElement, CategoryScale, LinearScale, Tooltip)

const title = (id) => allLevels.find((l) => l.id === id)?.title ?? id
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`

export default function dashboard(el) {
  const charts = []
  let alive = true
  const user = store.currentUser()
  el.innerHTML = `<div class="page"><button class="btn small" id="back">${t('back')}</button><h1>${t('stats')}</h1>
    <div id="body"><p class="hint-text">${user ? t('loading') : t('loginNeeded')}</p></div></div>`
  el.querySelector('#back').onclick = () => go('menu')
  if (user) load()
  return { destroy: () => ((alive = false), charts.forEach((c) => c.destroy())) }

  async function load() {
    const [stats, achievements] = await Promise.all([store.getStats(), store.getAchievements()])
    if (!alive) return
    const body = el.querySelector('#body')
    const runs = stats.runs
    const css = getComputedStyle(document.documentElement)
    const v = (n) => css.getPropertyValue(n).trim()
    const series = v('--series-1')

    // ---- numbers --------------------------------------------------------------------------
    const won = runs.filter((r) => r.won)
    const bestTime = {}, bestStars = {}
    for (const r of won) {
      bestTime[r.levelId] = Math.min(bestTime[r.levelId] ?? Infinity, r.timeUsed)
      bestStars[r.levelId] = Math.max(bestStars[r.levelId] ?? 0, r.stars)
    }
    const order = allLevels.map((l) => l.id).filter((id) => id in bestTime)
    const tiles = [
      [t('runs'), runs.length],
      [t('winRate'), runs.length ? Math.round((won.length / runs.length) * 100) + '%' : '–'],
      [t('totalStars'), Object.values(bestStars).reduce((a, b) => a + b, 0)],
      [t('avgTime'), won.length ? fmtTime(won.reduce((s, r) => s + r.timeUsed, 0) / won.length) : '–']
    ]
    const puzzles = [...stats.puzzles].filter((p) => p.opened > 0)
    const hard = puzzles.map((p) => ({ label: t('p_' + p.kind), value: +(p.wrong / p.opened).toFixed(2) })).sort((a, b) => b.value - a.value)
    const slow = puzzles.filter((p) => p.avgSeconds != null).map((p) => ({ label: t('p_' + p.kind), value: Math.round(p.avgSeconds) })).sort((a, b) => b.value - a.value)
    const recent = runs.slice(-30)

    body.innerHTML = `
      <div class="tiles">${tiles.map(([k, val]) => `<div class="tile"><span>${k}</span><b>${val}</b></div>`).join('')}</div>
      ${runs.length ? '<div class="charts" id="charts"></div>' : `<p class="hint-text">${t('noData')}</p>`}
      <h2>${t('achievements')}</h2>
      <div class="ach">${achievements
        .map(
          (a) => `<div class="ach-card ${a.unlockedAt ? 'on' : ''}"><span class="ach-ico">${a.unlockedAt ? '🏆' : '🔒'}</span>
            <div><b>${t('ach_' + a.key)}</b><small>${t('ach_' + a.key + '_d')}</small></div></div>`
        )
        .join('')}</div>`
    if (!runs.length) return

    const box = el.querySelector('#charts')
    const card = (name, labels, values, { type = 'bar', fmt = String, max, step } = {}) => {
      if (!values.length) return
      const div = document.createElement('section')
      div.className = 'chart-card'
      div.innerHTML = `<header><h3>${esc(name)}</h3><button class="btn small" data-toggle>${t('viewTable')}</button></header>
        <div class="chart-wrap"><canvas role="img" aria-label="${esc(name)}"></canvas></div>
        <table class="tbl hidden"><tbody>${labels.map((l, i) => `<tr><td>${esc(l)}</td><td>${esc(fmt(values[i]))}</td></tr>`).join('')}</tbody></table>`
      box.appendChild(div)
      const wrap = div.querySelector('.chart-wrap')
      const table = div.querySelector('table')
      const btn = div.querySelector('[data-toggle]')
      btn.onclick = () => {
        const showTable = table.classList.contains('hidden')
        table.classList.toggle('hidden', !showTable)
        wrap.classList.toggle('hidden', showTable)
        btn.textContent = showTable ? t('viewChart') : t('viewTable')
      }
      const isBar = type === 'bar'
      charts.push(
        new Chart(div.querySelector('canvas'), {
          type,
          data: {
            labels,
            datasets: [
              {
                data: values,
                backgroundColor: series,
                borderColor: series,
                ...(isBar
                  ? { borderRadius: { topLeft: 4, topRight: 4 }, borderSkipped: 'bottom', maxBarThickness: 34 }
                  : { borderWidth: 2, tension: 0, pointRadius: 4, pointHoverRadius: 6, pointBorderColor: v('--panel'), pointBorderWidth: 2 })
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 300 },
            interaction: { mode: isBar ? 'nearest' : 'index', intersect: isBar },
            plugins: {
              legend: { display: false }, // one series: no legend
              tooltip: { callbacks: { label: (c) => fmt(c.parsed.y) } }
            },
            scales: {
              x: { grid: { display: false }, border: { color: v('--line') }, ticks: { color: v('--muted'), maxRotation: 40 } },
              y: {
                beginAtZero: true, max, grid: { color: v('--grid') }, border: { display: false },
                ticks: { color: v('--muted'), stepSize: step, precision: 0 }
              }
            }
          }
        })
      )
    }
    card(t('chartBest'), order.map(title), order.map((id) => bestTime[id]), { fmt: fmtTime })
    card(t('chartStars'), order.map(title), order.map((id) => bestStars[id]), { max: 3, step: 1 })
    card(t('chartHints'), recent.map((_, i) => '#' + (runs.length - recent.length + i + 1)), recent.map((r) => r.hints), { type: 'line', max: 3, step: 1 })
    card(t('chartHard'), hard.map((h) => h.label), hard.map((h) => h.value), { fmt: (x) => x.toFixed(2) })
    card(t('chartSolve'), slow.map((h) => h.label), slow.map((h) => h.value), { fmt: (x) => x + ' s' })
  }
}
