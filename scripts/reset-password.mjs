// Sets a new password for a LOCAL account:  npm run db:reset -- <username> <newPassword>
// Close the game first. Passwords are bcrypt hashes and cannot be recovered, only replaced.
import { DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'
import bcrypt from 'bcryptjs'
const [user, pass] = process.argv.slice(2)
if (!user || !pass || pass.length < 6) { console.log('Usage: npm run db:reset -- <username> <newPassword (6+ chars)>'); process.exit(1) }
const file = join(process.env.APPDATA ?? '', 'escapeforge', 'escapeforge.db')
const db = new DatabaseSync(file)
const r = db.prepare('UPDATE users SET pass_hash = ? WHERE username = ?').run(await bcrypt.hash(pass, 10), user)
console.log(r.changes ? `Password for "${user}" updated.` : `No account named "${user}".`)
