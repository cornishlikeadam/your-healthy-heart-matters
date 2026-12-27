// The preview's stand-in for the server. It runs before the page's own modules.
// It keeps the reading, the video pad, the sheets, the logs and the Ask helper working from plain files.
(() => {
  const here = document.currentScript?.src || location.href;
  const ROOT = new URL('.', here).pathname.replace(/\/$/, '');
  window.__PREVIEW_ROOT = ROOT;

  // Links a script builds by hand ("/library") keep working under any address. The link itself is mended, so opening one in a new tab works too.
  // On the 404 page, "#main" has to mean this page and not the front one.
  for (const press of ['click', 'auxclick', 'contextmenu']) addEventListener(press, e => {
    const a = e.target.closest?.('a[href]'); if (!a) return;
    const href = a.getAttribute('href');
    if (href.startsWith('#') && document.querySelector('base')) a.setAttribute('href', location.pathname + location.search + href);
    else if (ROOT && href.startsWith('/') && !href.startsWith('//') && !href.startsWith(ROOT + '/')) a.setAttribute('href', ROOT + href);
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
    if (path === '/watch/room') return json({ error: 'Watch rooms aren’t open yet. You can still build a video pad and watch on your own.' }, 400);
    if (init.method === 'POST') return { ok: false, url: '' }; // the dock says what to do instead
    return realFetch(input, init);
  };

  // No room can be held open from a plain file; the pad itself still works.
  window.EventSource = class extends EventTarget {
    constructor(url) { super(); this.url = url; this.readyState = 0; setTimeout(() => { this.readyState = 2; this.dispatchEvent(new Event('error')); }, 200); }
    close() { this.readyState = 2; }
  };

  // A note to Veola opens in the visitor's own email, already written, because this copy has no server to carry it.
  const LETTERS = { '/call': 'I’d like a free call', '/contact': 'A note from your website', '/subscribe': 'Please send me heart notes' };
  const NAMES = { pick: 'I’d like help with', name: 'My name', contact: 'Reach me at', message: 'My note', email: 'My email' };
  const letter = f => {
    const to = new URL(f.getAttribute('action'), document.baseURI).pathname.slice(ROOT.length), subject = LETTERS[to]; if (!subject) return '';
    const data = new FormData(f), lines = Object.entries(NAMES).map(([k, t]) => [t, data.getAll(k).map(v => String(v).trim()).filter(Boolean).join(', ')]).filter(x => x[1]).map(x => x.join(': '));
    return 'mailto:amen_a@sbcglobal.net?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
  };
  // Say it before anybody types, not after.
  const PHONE = '<a href="tel:+13147742636">314-774-2636</a>';
  document.querySelectorAll('form[method="post"]').forEach(f => {
    const to = new URL(f.getAttribute('action'), document.baseURI).pathname.slice(ROOT.length); if (to === '/today') return;
    const p = document.createElement('p'); p.className = 'fine';
    p.innerHTML = LETTERS[to] ? `The button opens your email with this filled in. Press send there. Or call ${PHONE}.` : `This part isn’t open yet. To reach Veola, call ${PHONE}.`;
    f.prepend(p);
  });

  // Every other form says plainly that it isn't open, and offers the two ways that work.
  addEventListener('submit', e => {
    const f = e.target;
    if (!(f instanceof HTMLFormElement) || (f.getAttribute('method') || 'get').toLowerCase() !== 'post') return;
    if (new URL(f.getAttribute('action'), document.baseURI).pathname === ROOT + '/today') return; // the check-in works here: tap() counts it
    e.preventDefault(); e.stopPropagation();
    const mail = letter(f); if (mail) location.href = mail;
    let note = f.nextElementSibling;
    if (!note || !note.classList.contains('previewnote')) {
      note = document.createElement('p');
      note.className = 'said previewnote';
      note.setAttribute('role', 'status');
      note.innerHTML = (mail ? 'Your email should be open now, with your note in it. Press send there. If it didn’t open, call' : 'This part isn’t open yet. Call') + ' <a href="tel:+13147742636">314-774-2636</a> or write <a href="mailto:amen_a@sbcglobal.net">amen_a@sbcglobal.net</a>.';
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
