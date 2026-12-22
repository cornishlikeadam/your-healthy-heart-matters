# Your Healthy Heart Matters

The heart coaching business on its own site. Separate from veoladavis.com and from every KJ site. Not published.

- **Open it:** double-click `Open Your Healthy Heart.command`, or run `npm start`, then http://localhost:8030
- **Veola's desk:** `/admin`. The password is in `data/ADMIN-PASSWORD.txt`.
- **Test:** `npm test`
- **Needs:** Node 22.13 or newer. No packages to install.

| File | What it holds |
|---|---|
| `content.js` | Facts, coaching, FAQ, the Heart Book, her record. Edit words here first. |
| `zone.js`, `public/zone.js`, `public/zone.css` | The Emergency Zone |
| `pages.js` | The pages |
| `public/site.css`, `public/site.js` | The look, the pulse heart, the running line, the artery, the logs |
| `server.js`, `db.js` | Forms, meetings, conversation, sign-in. Data is in `data/site.db`. |

## Look
The stethoscope in her logo is one line that draws a heart, so one line runs through the site. Teal, aqua, apricot, ink. No red. Corben for headlines, Anek for reading. Everything sits on thirds. No cards, no shadows.

## Before it goes live
1. Veola answers `docs/FOR-VEOLA.md`.
2. A nurse (she is one) reads every step in the Emergency Zone against its source.
3. Choose a host that runs Node and keeps a disk. Back up `data/`.
4. Set `PUBLIC_SITE=1`, `HOST=0.0.0.0`, `ADMIN_PASSWORD`, and `TRUST_PROXY=1` only behind a proxy.
5. Point yourhealthyheartmatters.com at it. The first site's addresses already forward. If this goes live, change the Veola Davis site so it stops claiming that domain.

## Not built
Email alerts for new messages, sending the newsletter (the list exports as CSV), and online payment.
