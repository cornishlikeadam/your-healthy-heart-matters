# Your Healthy Heart Matters

The heart coaching business on its own site. Separate from veoladavis.com and from every KJ site. Not published.

- **Open it:** double-click `Open Your Healthy Heart.command`, or run `npm start`, then http://localhost:8030
- **Veola's desk:** `/admin`. The password is in `data/ADMIN-PASSWORD.txt`.
- **Test:** `npm test`
- **Needs:** Node 22.13 or newer. No packages to install, unless you switch on the paid AI (below).

| File | What it holds |
|---|---|
| `content.js` | Facts, coaching, FAQ, the Heart Book, her record. Edit words here first. |
| `zone.js`, `public/zone.js`, `public/zone.css` | The Emergency Zone |
| `kb.js` | The heart library (34 topics) and the business facts the helper answers from. Edit here to change what it knows. |
| `brain.js` | The free helper: emergency rules, search, and which action each question leads to |
| `ai.js` | The paid AI helper. Off by default. |
| `pages.js` | The pages |
| `public/dock.js`, `public/dock.css` | The Ask tab, its small browser, and the jobs it does |
| `public/library.js` | The web of words in the library |
| `public/fluid.js`, `public/type.js` | Springs, drags, the shared heartbeat, and the stretching headlines |
| `public/site.css`, `public/site.js` | The look, the pulse heart, the running line, the artery, the logs |
| `tools/questions.py` | Makes Veola's question PDF and reads her answers back |
| `server.js`, `db.js` | Forms, meetings, conversation, sign-in. Data is in `data/site.db`. |

## Look
The stethoscope in her logo is one line that draws a heart, so one line runs through the site. Teal, aqua, apricot, pink, berry, ink. No red. Anybody for headlines, Anek for reading. Headlines stretch to fill their line and a pulse runs through them on the shared heartbeat. Everything sits on thirds. No cards, no shadows.

## Members
Veola adds a member at `/admin` and gives them the code. While the site is a test, `/members` also has a "Try it as a test member" button. It disappears, and stops working, when `PUBLIC_SITE=1`. No money moves through this site.

## Switching on the paid AI
Off by default: answers come from `kb.js` and cost nothing. This spends real money, so decide first.
1. `npm install`
2. Sign in with `ant auth login`, or set `ANTHROPIC_API_KEY` on the server. Never put a key in these files.
3. Start with `AI_LIVE=1`. `AI_DAILY_MAX` caps paid questions a day (150). `AI_MODEL` picks the model (default `claude-opus-5-5`; `claude-haiku-5-5` costs far less).

Emergencies and medicine changes are still answered by the site's own rules and never sent. If the AI fails or the cap is reached, the free helper answers. The AI can only offer a button; the visitor has to tap it.

## Before it goes live
1. Veola fills in `docs/Questions-for-Veola.pdf` (see `docs/FOR-VEOLA.md`).
2. A nurse (she is one) reads every step in the Emergency Zone against its source.
3. Choose a host that runs Node and keeps a disk. Back up `data/`.
4. Set `PUBLIC_SITE=1`, `HOST=0.0.0.0`, `ADMIN_PASSWORD`, and `TRUST_PROXY=1` only behind a proxy.
5. Point yourhealthyheartmatters.com at it. The first site's addresses already forward. If this goes live, change the Veola Davis site so it stops claiming that domain.

## Not built
Email alerts for new messages, sending the newsletter (the list exports as CSV), and online payment.
