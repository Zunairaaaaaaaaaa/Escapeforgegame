import './style.css'
import { register, go } from './core/screens'
import menu from './screens/menu'
import levels from './screens/levels'
import game from './screens/game'
import result from './screens/result'
import rooms from './screens/rooms'
import editor from './screens/editor'
import account from './screens/account'
import settings from './screens/settings'
import leaderboard from './screens/leaderboard'
import dashboard from './screens/dashboard'
import practice from './screens/practice'
import multiplayer from './screens/multiplayer'
import lobby from './screens/lobby'
import mpresult from './screens/mpresult'
import { applySettings } from './core/settings'
import * as store from './core/store'

register('menu', menu)
register('levels', levels)
register('game', game)
register('result', result)
register('rooms', rooms)
register('editor', editor)
register('account', account)
register('settings', settings)
register('leaderboard', leaderboard)
register('dashboard', dashboard)
register('practice', practice)
register('multiplayer', multiplayer)
register('lobby', lobby)
register('mpresult', mpresult)

applySettings()
store.init().then(() => go(store.currentUser() ? 'menu' : 'account'))
