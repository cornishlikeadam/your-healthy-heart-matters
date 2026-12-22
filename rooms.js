// Watch together. A room is held in memory while people are in it: who's here, what's on the pad, and what's playing.
// Nothing said in a room is written down. Five minutes after the last person leaves, or after three hours, it's gone.
import { randomBytes } from 'node:crypto';
import { newCode } from './db.js';
import { urgent } from './together.js';
export const SEATS = 6, LAST = 3 * 3600e3, EMPTY = 5 * 60e3;
const rooms = new Map(), seats = new Map(); // code: room, key: seat
const write = (res, text) => { if (!res || res.writableEnded || res.destroyed) return; if (res.writableLength > 65536) return res.destroy(); res.write(text); }; // somebody who stops reading gets cut off, so their unread messages can't pile up
const send = (seat, what, data) => write(seat.out, `event: ${what}\ndata: ${JSON.stringify(data)}\n\n`);
const tell = (room, what, data, but) => { for (const s of room.seats) if (s !== but) send(s, what, data); };
const people = room => room.seats.map(s => ({ n: s.n, name: s.name, here: !!s.out }));
const now = room => ({ list: room.list, state: Object.fromEntries(Object.entries(room.state).map(([id, s]) => [id, { on: s.on, t: s.on ? s.t + (Date.now() - s.at) / 1000 : s.t }])) });
const close = room => { for (const s of room.seats) { clearTimeout(s.gone); send(s, 'closed', {}); s.out?.end(); seats.delete(s.key); } room.seats = []; rooms.delete(room.code); };
const videos = v => [...new Set(Array.isArray(v) ? v : [])].filter(i => typeof i === 'string' && /^[\w-]{11}$/.test(i)).slice(0, 6);

export function open(name, list) {
  if (rooms.size >= 200) return { error: 'Every room is taken right now. Try again in a little while.' };
  let code; do code = newCode(); while (rooms.has(code));
  const room = { code, seats: [], list: videos(list), state: {}, count: 0 }; rooms.set(code, room); room.end = setTimeout(() => close(room), LAST); room.end.unref();
  return join(code, name);
}
export function join(code, name) {
  const room = rooms.get(code); if (!room) return { error: 'That code doesn’t match an open room. Ask your friend for a new one.' };
  if (room.seats.length >= SEATS) return { error: 'That room is full. Six is the most it holds.' };
  clearTimeout(room.empty); const seat = { key: randomBytes(18).toString('base64url'), n: room.count++, name, room, out: null }; room.seats.push(seat); seats.set(seat.key, seat);
  seat.gone = setTimeout(() => leave(seat.key), 30e3); seat.gone.unref(); // they never came in
  return { code, key: seat.key, you: seat.n };
}
export function leave(key) {
  const seat = seats.get(key); if (!seat) return; const { room } = seat; clearTimeout(seat.gone); seats.delete(key); room.seats = room.seats.filter(s => s !== seat); seat.out?.end(); seat.out = null;
  if (!room.seats.length) { room.empty = setTimeout(() => { clearTimeout(room.end); close(room); }, EMPTY); room.empty.unref(); return; } // long enough to reload the page
  tell(room, 'people', { people: people(room), left: seat.name });
}
// One long answer that stays open. The browser reconnects by itself if the line drops; the chair is held for five minutes, long enough to go text somebody the code.
export function listen(key, res, head) {
  const seat = seats.get(key); if (!seat) return false; clearTimeout(seat.gone); const fresh = !seat.came; seat.came = true; seat.out?.end();
  res.on('error', () => {}); res.writeHead(200, { ...head, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' }); res.write('retry: 2000\n\n'); seat.out = res;
  send(seat, 'hello', { you: seat.n, code: seat.room.code, people: people(seat.room), ...now(seat.room) }); tell(seat.room, 'people', { people: people(seat.room), ...(fresh ? { came: seat.name } : {}) }, seat);
  const ping = setInterval(() => res.writableEnded ? clearInterval(ping) : write(res, ': still here\n\n'), 20e3); ping.unref();
  res.on('close', () => { clearInterval(ping); if (seat.out !== res) return; seat.out = null; if (!seats.has(key)) return; tell(seat.room, 'people', { people: people(seat.room) }); seat.gone = setTimeout(() => leave(key), EMPTY); seat.gone.unref(); });
  return true;
}
export function act(key, what, data) {
  const seat = seats.get(key); if (!seat) return false; const { room, n, name } = seat;
  if (what === 'say') { const text = String(data ?? '').replace(/\s+/g, ' ').trim().slice(0, 300); if (text) tell(room, 'say', { n, name, text, ...(urgent(text) ? { alarm: true } : {}) }); }
  else if (what === 'heart') tell(room, 'heart', { n, name });
  else if (what === 'pad') { let l; try { l = videos(JSON.parse(data)); } catch { return true; } room.list = l; for (const id in room.state) if (!l.includes(id)) delete room.state[id]; tell(room, 'pad', { n, name, list: l }); } // to the sender too, so every pad gets the changes in the same order
  else if (what === 'state') { let s; try { s = JSON.parse(data); } catch { return true; } if (!s || !room.list.includes(s.id)) return true; const t = Math.min(36000, Math.max(0, Number(s.t) || 0)); room.state[s.id] = { on: !!s.on, t, at: Date.now() }; tell(room, 'state', { n, name, id: s.id, on: !!s.on, t }, seat); }
  return true;
}
export const seated = key => seats.get(key);
