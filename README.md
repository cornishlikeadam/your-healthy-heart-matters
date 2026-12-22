# Your Healthy Heart Matters

The heart coaching business on its own site. Separate from veoladavis.com and from every KJ site. Not published.

- **Open it:** double-click `Open Your Healthy Heart.command`, or run `npm start`, then http://localhost:8030
- **See it on a phone:** double-click `Open on my phone.command`, then type the address it shows into a phone on the same Wi-Fi. Home Wi-Fi only: anyone on it could open the site while that window is open.
- **Veola's desk:** `/admin`. The password is in `data/ADMIN-PASSWORD.txt`.
- **Test:** `npm test`
- **Needs:** Node 22.13 or newer. No packages to install, unless you switch on the paid AI (below).

| File | What it holds |
|---|---|
| `content.js` | Facts, coaching, FAQ, the Heart Book, her record. Edit words here first. |
| `zone.js`, `public/zone.js`, `public/zone.css` | The Emergency Zone, and the list of all 45 videos |
| `studio.js` | Watch together (`/watch`): the video groups and the visit sheet |
| `public/pad.js` | The video pad: moving, trading places, the ring, Look closer, notes |
| `connect.js` | What each video connects to: a library topic, a talk topic, moments to jump to, what to watch next |
| `rooms.js`, `public/company.js` | Watch rooms. People in a room share one pad and talk. Held in memory only. |
| `house.js`, `public/porch.js`, `public/porch.css` | The house on the home page, the check-in, the breathing guide, the 2,450 dots |
| `take.js`, `public/take.js`, `public/take/` | Take home: six sheets to type in and print, and their blank PDFs |
| `public/demo.js` | The practice community at `/demo` |
| `kb.js` | The heart library (34 topics) and the business facts the helper answers from. Edit here to change what it knows. |
| `together.js` | Events, videos and links, and the community: topics, house rules, sentence starters, heart dates of the year |
| `motion.js` | Which words and sentences move on each page, and how. Edit this to move different words. |
| `brain.js` | The free helper: emergency rules, search, and which action each question leads to |
| `ai.js` | The paid AI helper. Off by default. |
| `pages.js` | The pages |
| `public/dock.js`, `public/dock.css` | The Ask tab, its small browser, and the jobs it does |
| `public/library.js` | The web of words in the library |
| `public/fluid.js`, `public/type.js` | Springs, drags, the shared heartbeat, and the stretching headlines |
| `public/words.js` | Plays the moving words one at a time, and the Pause motion button |
| `public/site.css`, `public/site.js` | The look, the pulse heart, the running line, the artery, the logs, Read it to me, videos in the page |
| `tools/questions.py` | Makes Veola's question PDF and reads her answers back |
| `tools/sheets.mjs` | Makes the blank take-home PDFs again. Run it after changing a sheet, with the site running. |
| `tools/trial.py` | Optional browser trials |
| `server.js`, `db.js` | Forms, meetings, conversation, sign-in. Data is in `data/site.db`. |

## Look
The stethoscope in her logo is one line that draws a heart, so one line runs through the site. Teal, aqua, apricot, pink, berry, ink. No red. Anybody for headlines, Anek for reading. Headlines stretch to fill their line, and each page's headline moves its own way for about seven seconds, then rests. Important words inside paragraphs move too, one at a time, once each. Nothing flashes. Pause motion stops all of it and is remembered on the next page. The Emergency Zone steps never move. Everything sits on thirds. No cards, no shadows.

## Events and media
Veola adds events, videos and links at `/admin`. Visitors can say they're coming and save an event to their calendar. Times are Central. With no events yet, the page shows real heart dates of the year, each with its source.

## Heart to heart (the community)
Anyone can start a conversation or answer one, by topic. **Every post and every answer waits at `/admin` until Veola reads it**, so somebody has to check it often. Questions nobody has answered get their own list. "Ask everybody" puts one question of hers at the top. A post that sounds like an emergency tells the person to call 911 and is marked on her desk. A cookie lets a browser find its own posts; the site keeps only a scrambled copy of it.

## Watch together
Anybody can make a room at `/watch` and send the code to up to five people. When one person adds, takes away, trades, plays or pauses a video, everybody sees it, and they can talk. Dragging a video to a loose spot or resizing it stays on your own screen. If somebody's line drops, their seat is held for five minutes. **Nobody at the site is watching these rooms.** Nothing said is saved. A room closes three hours after it opens, or five minutes after the last person leaves, or when the server restarts. Chat that sounds like an emergency shows a 911 note. YouTube supplies the videos, so its own rules and ads apply. To turn the rooms off, start the site with `WATCH_ROOMS=0`.

## The daily check-in
One tap a day: steady, tired, worried or proud. The site counts taps for the day and keeps only a scrambled mark for each browser, so a second tap changes the first one instead of adding to it. Every number shown is real.

## Take home
Six sheets: fridge, blood pressure, medicines, next visit, safer house, and a four-week group guide. What people type stays in their own browser. **Veola should read all six before the site goes live.**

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

## The public preview (GitHub Pages)

`node tools/static.mjs` builds every page into `dist/` as plain files, for the public preview at https://cornishlikeadam.github.io/your-healthy-heart-matters/. It runs the real site against a fresh empty database, so no message, member, meeting or password can end up in it. `tools/preview.js` stands in for the server in the browser: the free Ask helper, the daily check-in, the blood pressure and weight logs, the take-home sheets and the video pad all work; forms say plainly that they can’t send, and watch rooms explain that they need the live site. The practice community at `/demo/` is included there. The desk, messages, meetings and watch rooms stay on the real site only. To publish a new preview: build, then copy `dist/` to the `gh-pages` branch.

## Try the community

Open [the rehearsal](http://localhost:8030/demo) after starting the site. Switch between Forum, Chat, Events and News. Try replying to Mae, asking about a friend in chat, changing an RSVP or opening the cookbook story. The fictional activity runs in the page and clears on reload. No sample accounts or messages are inserted in SQLite. The demo and its navigation disappear with `PUBLIC_SITE=1`.

The real forum supports Active, Newest, Most replies, unanswered and topic views, direct replies and browser-local saves. The saved filter applies to the current list. The group chat on the demo page is a simulation. Talking in a watch room is real. The desk’s News section publishes real announcements to Events & news and shows the latest headline on the home page.

See [the 18-feature review](docs/FEATURE-CHECK.md) for trial coverage and remaining checks.

## Restore from GitHub

Clone the private repository, enter its directory, run `npm test`, then `npm start`. The default local site and practice examples require no network services. A fresh checkout creates a new database and desk password. GitHub contains code and examples only. Real submissions, published updates, events, credentials and filled PDFs stay outside Git.

For a new host use one persistent Node service behind HTTPS. Set the start command to `npm start`, use the host's assigned `PORT` and mount a writable permanent volume at `DATA_DIR` (for example `/var/lib/yhhm`). Set the public flags listed above and supply the admin password through the host's secret settings. Keep the public database separate from testing. To move existing records, stop writes and copy the entire private data directory securely, or use a consistent SQLite backup. Never commit it. Verify that records survive a restart. Review the hard-coded domain in pages.js and server.js if the domain changes.

The launch checklist above still applies. The local preview started with launchctl on this Mac can be stopped with `launchctl remove local.yhhm.preview8030`. The normal launchers work independently.
