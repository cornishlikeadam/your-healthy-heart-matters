/* Words that move, down the whole page. Made with stroke survivors in mind: one thing moves at a time, slowly, once, and then it rests.
   Nothing flashes and nothing is hidden while it waits, so the sentence can always be read. The Pause button stops all of it. */
import { calm, setStill } from './fluid.js';
const PACE = 300, HOLD = { mark: 1500, trace: 1600, ring: 1500, squeeze: 2000, swell: 2000, grow: 1500, thud: 2000 }; // milliseconds; PACE is per word
const all = [...document.querySelectorAll('.kx')], line = new Set(); let busy = false;
const time = n => n.matches('.fill') ? n.children.length * PACE + 500 : HOLD[[...n.classList].find(c => HOLD[c])] || 1500;
const next = () => {
  if (busy || calm.matches || document.hidden) return; const n = all.find(k => line.has(k)); if (!n) return; line.delete(n); busy = true;
  if (n.matches('.fill')) [...n.children].forEach((w, i) => { w.style.transitionDelay = i * PACE + 'ms'; });
  n.classList.remove('wait'); n.classList.add('go-kx'); setTimeout(() => { busy = false; n.classList.add('done'); next(); }, time(n) + 350);
};
const see = new IntersectionObserver(es => { for (const e of es) { if (e.isIntersecting && !e.target.matches('.go-kx')) line.add(e.target); else line.delete(e.target); } next(); }, { rootMargin: '-8% 0px -22% 0px', threshold: .6 });
if (!calm.matches) all.forEach(n => n.classList.add('wait')); all.forEach(n => {
  see.observe(n); // Point at a word that has finished and it moves again
  n.addEventListener('pointerenter', () => { if (calm.matches || busy || !n.matches('.done:is(.squeeze,.swell,.grow,.thud)')) return; n.classList.remove('go-kx', 'done'); void n.offsetWidth; line.add(n); next(); });
});
document.addEventListener('visibilitychange', next);
const btn = document.querySelector('#still'), system = matchMedia('(prefers-reduced-motion:reduce)');
const label = () => { btn.hidden = system.matches; btn.querySelector('b').textContent = calm.matches ? 'Play motion' : 'Pause motion'; btn.classList.toggle('off', calm.matches); };
btn.onclick = () => setStill(!calm.matches);
calm.addEventListener('change', () => { label(); if (calm.matches) { line.clear(); all.forEach(n => { n.classList.remove('wait'); n.classList.add('done', 'go-kx'); }); } }); label();
