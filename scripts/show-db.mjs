// Prints the EscapeForge database (read-only) for demos:  npm run db:show
import { DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'
const file = process.argv[2] ?? join(process.env.APPDATA ?? '', 'escapeforge', 'escapeforge.db')
const db = new DatabaseSync(file, { readOnly: true })
console.log('Database file:', file, '\n')
const show = (title, sql) => { console.log('== ' + title); console.table(db.prepare(sql).all()) }
show('Tables and number of rows', `SELECT 'users' AS "table", COUNT(*) AS rows FROM users UNION ALL SELECT 'runs', COUNT(*) FROM runs UNION ALL SELECT 'run_puzzles', COUNT(*) FROM run_puzzles UNION ALL SELECT 'saves', COUNT(*) FROM saves UNION ALL SELECT 'achievements', COUNT(*) FROM achievements`)
show('users (passwords are stored only as bcrypt hashes)', `SELECT id, username, substr(pass_hash, 1, 14) || '…' AS password_hash, datetime(created_at/1000, 'unixepoch') AS created FROM users`)
show('Latest games', `SELECT u.username, r.level_id, r.mode, r.won, r.stars, r.time_used AS seconds, r.hints, r.wrong FROM runs r JOIN users u ON u.id = r.user_id ORDER BY r.id DESC LIMIT 8`)
show('Leaderboard: fastest escape per level', `SELECT level_id, username, MIN(time_used) AS seconds FROM runs r JOIN users u ON u.id = r.user_id WHERE won = 1 GROUP BY level_id ORDER BY level_id`)
show('Achievements unlocked', `SELECT u.username, a.key AS achievement FROM achievements a JOIN users u ON u.id = a.user_id ORDER BY u.username LIMIT 10`)
