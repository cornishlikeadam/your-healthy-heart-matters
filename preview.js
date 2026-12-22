// The preview's stand-in for the server. It runs before the page's own modules.
// It keeps the reading, the video pad, the sheets, the logs and the Ask helper working from plain files.
(() => {
  const here = document.currentScript?.src || location.href;
  const ROOT = new URL('.', here).pathname.replace(/\/$/, '');
  window.__PREVIEW_ROOT = ROOT;

  // Links a script builds by hand ("/library") keep working under any address.
  addEventListener('click', e => {
    const a = e.target.closest?.('a[href]'); if (!a) return;
    const href = a.getAttribute('href');
    if (href.startsWith('/') && !href.startsWith('//')) { e.preventDefault(); location.href = ROOT + href; }
  }, true);

  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
  const realFetch = window.fetch.bind(window);

  // The free helper is plain data and words, so the browser can run it. Imported once, on first use.
  let brain;
  const helper = q => (brain ||= import(ROOT + '/brain.js')).then(b => b.rules(q) || b.local(q));

  // A one-tap-a-day check-in, kept in this browser the way the live site keeps it per browser.
  const TODAY = 'preview-today';
  const tap = mood => {
    const day = new Date().toISOString().slice(0, 10);
    let kept = {}; try { kept = JSON.parse(localStorage.getItem(TODAY) || '{}'); } catch { /* empty */ }
    if (kept.day !== day) kept = { day, n: {}, mine: '' };
    kept.n ||= {};
    if (kept.mine && kept.mine !== mood) kept.n[kept.mine] = Math.max(0, (kept.n[kept.mine] || 0) - 1);
    if (kept.mine !== mood) kept.n[mood] = (kept.n[mood] || 0) + 1;
    kept.mine = mood;
    try { localStorage.setItem(TODAY, JSON.stringify(kept)); } catch { /* full */ }
    return { n: kept.n };
  };

  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    const path = new URL(url, location.href).pathname;
    const body = init.body instanceof URLSearchParams ? init.body : new URLSearchParams(init.body || '');
    if (path === '/ask') return json(await helper((body.get('q') || '').slice(0, 500)));
    if (path === '/today') return json(tap((body.get('mood') || '').slice(0, 20)));
    if (path === '/watch/room') return json({ error: 'Watch rooms need the live site: they hold everybody in one place at one time. In this preview you can still build a video pad.' }, 400);
    if (init.method === 'POST') return { ok: false, url: '' }; // the dock says what to do instead
    return realFetch(input, init);
  };

  // No room can be held open from a plain file; the pad itself still works.
  window.EventSource = class extends EventTarget {
    constructor(url) { super(); this.url = url; this.readyState = 0; setTimeout(() => { this.readyState = 2; this.dispatchEvent(new Event('error')); }, 200); }
    close() { this.readyState = 2; }
  };

  // Forms that would talk to the server say so plainly, and offer the two ways that work.
  addEventListener('submit', e => {
    const f = e.target;
    if (!(f instanceof HTMLFormElement) || (f.getAttribute('method') || 'get').toLowerCase() !== 'post') return;
    e.preventDefault(); e.stopPropagation();
    let note = f.nextElementSibling;
    if (!note || !note.classList.contains('previewnote')) {
      note = document.createElement('p');
      note.className = 'said previewnote';
      note.setAttribute('role', 'status');
      note.innerHTML = 'This is the preview copy, so this form can’t send yet. Call <a href="tel:+13147742636">314-774-2636</a> or write <a href="mailto:amen_a@sbcglobal.net">amen_a@sbcglobal.net</a>.';
      f.after(note);
    }
    note.scrollIntoView({ block: 'nearest' });
  }, true);

  // A sheet picked from the list opens on its own page, as it did from the server.
  if (/\/take\/$/.test(location.pathname)) {
    const id = new URLSearchParams(location.search).get('sheet');
    if (id && document.getElementById(id)?.classList.contains('sheet')) {
      document.querySelectorAll('.sheet').forEach(s => { s.hidden = s.id !== id; });
      document.querySelectorAll('[data-sheet]').forEach(a => a.toggleAttribute('aria-current', a.dataset.sheet === id));
    }
  }
})();
