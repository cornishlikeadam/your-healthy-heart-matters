// Events, and the community (Heart to heart). The words people see are here and in pages.js; the saving is in server.js.
import { createHash, randomBytes } from 'node:crypto';
import { all, one, run, db, setting } from './db.js';
import { rules } from './brain.js';

export const TOPICS = ['Blood pressure', 'Food', 'Medicine', 'After a stroke', 'After a scare', 'Caring for someone', 'Just talking'];
export const EVENT_KINDS = ['In person', 'Online', 'Church or group', 'Health screening'];
export const MEDIA_KINDS = ['Watch', 'Listen', 'Read'];
// First words for people who find it hard to start. Tap one and it's typed for you.
export const STARTERS = ['Does anyone else', 'What helped me was', 'I’m scared about', 'How do you deal with', 'I just found out'];
export const RULES = ['Talk about your own life. What worked for you may not be right for someone else.', 'Leave out your last name, address, phone number and doctor’s name. Anyone can read this page.', 'Don’t tell anyone to stop, start or change a medicine.', 'Be kind. No selling and no asking for money.'];
// The same dates every year, each from the group that runs it. [month, day or 0 for all month, name, what to do, source]
export const YEAR = [
  [2, 0, 'American Heart Month', 'Take your pressure on the first and the last day. Compare.', ['American Heart Association', 'https://www.goredforwomen.org/wearredday']],
  [5, 0, 'American Stroke Month and High Blood Pressure Education Month', 'Teach one person the signs of a stroke.', ['CDC', 'https://www.cdc.gov/mmwr/preview/mmwrhtml/mm6418a8.htm']],
  [9, 29, 'World Heart Day', 'Walk with somebody.', ['World Heart Federation', 'https://world-heart-federation.org/wp-content/uploads/WHD-history.pdf']],
  [10, 29, 'World Stroke Day', 'Practice the stroke steps out loud, at home.', ['World Stroke Organization', 'https://www.world-stroke.org/world-stroke-day-campaign']],
];

const addCol = (t, c) => { if (!all(`PRAGMA table_info(${t})`).some(x => x.name === c.split(' ')[0])) db.exec(`ALTER TABLE ${t} ADD COLUMN ${c}`); };
addCol('post', 'title TEXT'); addCol('post', 'mine TEXT'); addCol('post', 'pin INTEGER DEFAULT 0');
db.exec(`CREATE TABLE IF NOT EXISTS cheer(post INTEGER REFERENCES post(id) ON DELETE CASCADE, who TEXT, PRIMARY KEY(post, who));
CREATE TABLE IF NOT EXISTS event(id INTEGER PRIMARY KEY, title TEXT, kind TEXT, day TEXT, start TEXT, finish TEXT, place TEXT, body TEXT, link TEXT);`);

/* Times are Veola's: St. Louis, which is Central. */
const ZONE = 'America/Chicago';
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: ZONE });
export const isDay = s => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
export const isTime = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const utc = (day, time) => { const guess = new Date(`${day}T${time}:00Z`), there = new Date(guess.toLocaleString('en-US', { timeZone: ZONE }) + ' UTC'); return new Date(+guess + (guess - there)); };
export const longDay = d => new Date(d + 'T12:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
export const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'a.m.' : 'p.m.'}`; };
export const events = () => { const l = all('SELECT * FROM event ORDER BY day, start'), t = today(); return { next: l.filter(e => e.day >= t), past: l.filter(e => e.day < t).reverse().slice(0, 12) }; };
export const event = id => one('SELECT * FROM event WHERE id=?', id);
export function ics(ev) {
  const s = utc(ev.day, ev.start), f = ev.finish > ev.start ? utc(ev.day, ev.finish) : new Date(+s + 36e5), at = d => d.toISOString().replace(/[-:]|\.\d+/g, ''), t = x => String(x || '').replace(/[\;,]/g, '\\$&').replace(/\n/g, '\\n');
  const fold = l => { let out = '', n = 0; for (const c of l) { const b = Buffer.byteLength(c); if (n + b > 73) { out += '\r\n '; n = 1; } out += c; n += b; } return out; };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Your Healthy Heart Matters//EN', 'BEGIN:VEVENT', `UID:event-${ev.id}@yourhealthyheartmatters.com`, `DTSTAMP:${at(new Date())}`, `DTSTART:${at(s)}`, `DTEND:${at(f)}`, `SUMMARY:${t(ev.title)}`, `LOCATION:${t(ev.place)}`, `DESCRIPTION:${t([ev.body, ev.link].filter(Boolean).join('\n'))}`, 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${t('Tomorrow: ' + ev.title)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n');
}

/* The community has no accounts. A random cookie lets this browser find its own posts again; only a scrambled copy is stored. */
export const newVisitor = () => randomBytes(24).toString('base64url');
export const scramble = t => t ? createHash('sha256').update('visitor' + t).digest('hex') : '';
export const urgent = text => { const r = rules(text); return !!r?.alarm; };
const COUNTS = '(SELECT count(*) FROM post r WHERE r.parent=p.id AND r.live=1) AS answers, (SELECT max(id) FROM post r WHERE r.parent=p.id AND r.live=1) AS newest, (SELECT count(*) FROM cheer c WHERE c.post=p.id) AS same, (SELECT count(*) FROM cheer c WHERE c.post=p.id AND c.who=?) AS did';
export const board = (me, { topic = '', show = '', q = '' } = {}) => {
  const list = all(`SELECT p.*, ${COUNTS} FROM post p WHERE parent IS NULL AND live=1 ORDER BY max(p.id, coalesce((SELECT max(id) FROM post r WHERE r.parent=p.id AND r.live=1),0)) DESC`, me), n = q.toLowerCase();
  if (show === 'new') list.sort((a,b) => b.id - a.id);
  if (show === 'popular') list.sort((a,b) => b.answers - a.answers || b.same - a.same);
  return { asks: list.find(p => p.pin), list: list.filter(p => !p.pin && (!topic || p.topic === topic) && (show !== 'waiting' || !p.answers) && (!n || `${p.title || ''} ${p.body} ${p.name}`.toLowerCase().includes(n) || one("SELECT 1 FROM post WHERE parent=? AND live=1 AND instr(lower(body), ?)", p.id, n))), any: list.some(p => !p.pin), waiting: list.filter(p => !p.pin && !p.answers).length, mine: me ? all(`SELECT p.*, ${COUNTS} FROM post p WHERE p.parent IS NULL AND (p.mine=? OR (p.live=1 AND EXISTS (
    SELECT 1 FROM post r WHERE r.parent=p.id AND r.mine=? AND r.live=1
  ))) ORDER BY max(p.id, coalesce((SELECT max(id) FROM post r WHERE r.parent=p.id AND r.live=1),0)) DESC LIMIT 8`, me, me, me) : [] };
};
export const thread = (id, me) => { const p = one(`SELECT p.*, ${COUNTS} FROM post p WHERE id=? AND parent IS NULL AND (live=1 OR (mine=? AND mine<>''))`, me, id, me); return p && { p, replies: all(`SELECT p.*, ${COUNTS} FROM post p WHERE parent=? AND (live=1 OR (mine=? AND mine<>'')) ORDER BY id`, me, id, me) }; };
export const cheer = (id, me) => { if (!one('SELECT 1 FROM post WHERE id=? AND live=1', id)) return; if (!run('DELETE FROM cheer WHERE post=? AND who=?', id, me).changes) run('INSERT INTO cheer VALUES(?,?)', id, me); };
// Her question of the week becomes a conversation people can answer. The last one stays, just not on top.
export const askAll = text => { run('UPDATE post SET pin=0 WHERE pin=1'); if (text) run("INSERT INTO post(topic,name,title,body,host,live,pin) VALUES('Just talking','Veola',?,'',1,1,1)", text); };
export const media = () => all("SELECT * FROM item WHERE kind='media' ORDER BY id DESC");
if (setting('question') && !one('SELECT 1 FROM post WHERE pin=1')) askAll(setting('question')); // a question saved before the community had conversations
export const updates = () => all("SELECT * FROM item WHERE kind='update' ORDER BY id DESC");

/* How's your heart today? One answer a day from each browser. Only the count is ever shown. */
db.exec('CREATE TABLE IF NOT EXISTS checkin(day TEXT, who TEXT, mood TEXT, PRIMARY KEY(day, who))');
export const MOODS = [
  { id: 'steady', name: 'Steady', head: 'Good. Know what steady looks like.', text: 'Take your pressure on a day you feel fine. Then you’ll have something to compare a bad day to.', links: [['Log my numbers', '/numbers'], ['Answer somebody who’s waiting', '/heart-to-heart?show=waiting#talk']] },
  { id: 'tired', name: 'Tired', head: 'Then sit down a minute.', text: 'Everybody gets tired. If yours is unusual for you, tell your doctor. If it comes with chest pain, trouble breathing or an upset stomach, call 911.', breathe: true, links: [['Four small ways to sleep better', '/watch?look=BszhjnHOX_E']] },
  { id: 'worried', name: 'Worried', head: 'Let’s slow it down together.', text: 'Breathe with the heart. If you have chest pain, trouble breathing, or weakness on one side, call 911 now.', breathe: true, links: [['Ask Veola for a free call', '/coaching#call'], ['Say it to people who’ve been there', '/heart-to-heart#say']] },
  { id: 'proud', name: 'Proud', head: 'Tell us everything.', text: 'You walked. You skipped the salt. You made the appointment. Somebody needs to hear that today.', links: [['Share it', '/heart-to-heart?topic=Just+talking#say']] },
];
export const checkins = me => { const day = today(), n = Object.fromEntries(all('SELECT mood, count(*) AS n FROM checkin WHERE day=? GROUP BY mood', day).map(r => [r.mood, r.n])); return { n, total: Object.values(n).reduce((a, b) => a + b, 0), mine: me ? one('SELECT mood FROM checkin WHERE day=? AND who=?', day, me)?.mood : undefined }; };
export const checkIn = (mood, me) => { const day = today(); run('DELETE FROM checkin WHERE day<?', new Date(Date.now() - 40 * 864e5).toISOString().slice(0, 10)); run('INSERT INTO checkin VALUES(?,?,?) ON CONFLICT(day, who) DO UPDATE SET mood=excluded.mood', day, me, mood); };
