import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { randomBytes, randomInt, scryptSync, timingSafeEqual, createHash } from 'node:crypto';

export const dir = process.env.DATA_DIR || new URL('./data/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
export const db = new DatabaseSync(`${dir}/site.db`);
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS setting(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS session(hash TEXT PRIMARY KEY, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS inbox(id INTEGER PRIMARY KEY, kind TEXT, name TEXT, contact TEXT, message TEXT, at TEXT DEFAULT CURRENT_TIMESTAMP, done INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS subscriber(email TEXT PRIMARY KEY, at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS room(id INTEGER PRIMARY KEY, code TEXT UNIQUE, title TEXT, starts TEXT, link TEXT, open INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS guest(room INTEGER REFERENCES room(id) ON DELETE CASCADE, name TEXT, at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS post(id INTEGER PRIMARY KEY, parent INTEGER REFERENCES post(id) ON DELETE CASCADE, topic TEXT, name TEXT, body TEXT, host INTEGER DEFAULT 0, live INTEGER DEFAULT 0, at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS item(id INTEGER PRIMARY KEY, kind TEXT, ref TEXT, title TEXT, url TEXT, room TEXT);
CREATE TABLE IF NOT EXISTS member(id INTEGER PRIMARY KEY, code TEXT UNIQUE, name TEXT, active INTEGER DEFAULT 1, at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS pass(hash TEXT PRIMARY KEY, member INTEGER REFERENCES member(id) ON DELETE CASCADE, expires INTEGER NOT NULL);`);
export const all = (q, ...a) => db.prepare(q).all(...a);
export const one = (q, ...a) => db.prepare(q).get(...a);
export const run = (q, ...a) => db.prepare(q).run(...a);
export const setting = k => one('SELECT value FROM setting WHERE key=?', k)?.value;
export const setSetting = (k, v) => run('INSERT INTO setting VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', k, v);

const sha = s => createHash('sha256').update(s).digest('hex');
const hashPw = (pw, salt) => scryptSync(pw, salt, 64);
export function setPassword(pw) { const salt = randomBytes(16).toString('hex'); setSetting('admin', salt + ':' + hashPw(pw, salt).toString('hex')); run('DELETE FROM session'); }
export function checkPassword(pw) { const [salt, h] = (setting('admin') || ':').split(':'); return !!h && timingSafeEqual(hashPw(pw, salt), Buffer.from(h, 'hex')); }
// A host sets the first password. Once used, it steps aside: a password she picks on her desk outlives a restart. A new value here resets it.
if (process.env.ADMIN_PASSWORD) {
  const pw = process.env.ADMIN_PASSWORD, [salt, h] = (setting('admin-env') || ':').split(':'), used = !!h && timingSafeEqual(hashPw(pw, salt), Buffer.from(h, 'hex'));
  if (!used) { if (!checkPassword(pw)) setPassword(pw); const s = randomBytes(16).toString('hex'); setSetting('admin-env', s + ':' + hashPw(pw, s).toString('hex')); }
}
else if (!setting('admin')) { const pw = randomBytes(9).toString('base64url'); setPassword(pw); writeFileSync(`${dir}/ADMIN-PASSWORD.txt`, pw + '\n', { mode: 0o600 }); console.log('Admin password saved in data/ADMIN-PASSWORD.txt'); }

export function newSession() { const t = randomBytes(32).toString('base64url'); run('DELETE FROM session WHERE expires<?', Date.now()); run('INSERT INTO session VALUES(?,?)', sha(t), Date.now() + 12 * 3600e3); return t; }
export const validSession = t => !!t && !!one('SELECT 1 FROM session WHERE hash=? AND expires>?', sha(t), Date.now());
export const endSession = t => t && run('DELETE FROM session WHERE hash=?', sha(t));
// No 0/O/1/I/L: the codes get read out over the phone.
export const newCode = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[randomInt(31)]).join('');
export function newPass(member) { const t = randomBytes(32).toString('base64url'); run('DELETE FROM pass WHERE expires<?', Date.now()); run('INSERT INTO pass VALUES(?,?,?)', sha(t), member, Date.now() + 30 * 864e5); return t; }
export const memberOf = t => t ? one('SELECT m.id, m.name, m.code FROM pass p JOIN member m ON m.id=p.member WHERE p.hash=? AND p.expires>? AND m.active=1', sha(t), Date.now()) : undefined;
export const endPass = t => t && run('DELETE FROM pass WHERE hash=?', sha(t));
