# ❤️ Your Healthy Heart Matters

![A red heartbeat line running across a black field, with Veola's heart logo](assets/heartbeat.gif)

**Veola Davis, RN's site.** Three parts of her work in one place, with a small course so she can run it herself.

**🖥️ See it:** https://cornishlikeadam.github.io/your-healthy-heart-matters/ (the public copy, meant for yourhealthyheartmatters.com)

<a href="https://cornishlikeadam.github.io/your-healthy-heart-matters/"><img src="docs/review/red-1440-home.png" alt="The home page in red, black and white: red poster type on black, Veola's credential, and a red free-call button" width="880"></a>

> [!IMPORTANT]
> This repo is **public for now** (since 22 Dec 2026). The database, the desk password and her filled-in answers never go to GitHub.

---

## 🌸 The three doors

| | Door | What it is |
|---|---|---|
| 🌿 | **AMEN-A** | Her ministry, the Empowered Conference, and the only place gifts go |
| ❤️ | **Your Healthy Heart Matters** | Heart coaching, the Emergency Zone, the blood pressure log, the Heart Book |
| 💄 | **Beauty consultations** | Her own independent business. No brand named, no shop, no gifts |

One address, one quiet design, three different things. The footer says so on every page.

---

## 🚀 Open it

```sh
npm start          # http://localhost:8030
npm test           # every check
```

- **Her desk:** `/admin`. The first password is in `data/ADMIN-PASSWORD.txt`. Once she changes it on her desk, it isn’t written down anywhere.
- **Change the website:** sign in, then press **Change the website** (`/admin/edit`). Words, pictures, colors, fonts, parts, pages and the menu. Changes stay private until **Put it live**. **Undo** and **Go back** bring old versions back.
- **On a phone:** `Open on my phone.command`, then type the address it shows. Same Wi-Fi only.
- **Needs:** Node 22.13 or newer. No packages to install.

---

## 📂 What is where

```
your-healthy-heart-matters/
├── server.js            the front desk: answers each address
├── pages.js             draws every page
├── content.js           her facts, FAQ, the Heart Book
├── zone.js              the Emergency Zone (steps + videos)
├── house.js             the house on the home page
├── take.js              six take-home sheets
├── studio.js            video groups
├── connect.js           what each video connects to
├── rooms.js             watch rooms (in memory only)
├── kb.js  brain.js      the heart library + the free Ask helper
├── db.js                messages, members, posts, meetings
├── edits.js             the website editor: her changes, drafts, versions
├── faces.js             the fonts she can pick
├── public/              the look, the motion, the browser scripts
├── docs/
│   ├── ai101/           the project told the AI 101 way  ← start here
│   ├── course-for-veola.html  the course for Veola
│   ├── DESIGN-FIXES.md  the design review, answered
│   ├── FOR-VEOLA.md     questions only she can answer
│   ├── RESEARCH.md      a source for every fact
│   └── review/          before/after screenshots
├── test/                npm test
├── tools/
│   ├── static.mjs       builds the GitHub Pages preview
│   ├── preview.js       stands in for the server in the preview
│   └── manifest.mjs     keeps docs/ai101/manifest.json honest
└── data/                🔒 the database + password + her edits and pictures (never in Git)
```

---

## 🎓 For Veola

Open [`docs/course-for-veola.html`](docs/course-for-veola.html) in any browser. Seven short lessons, the map of where information goes, and a practice sheet she can print.

The heart of it:

> “Nothing is public until I say so.”

And the data map in one line: **people's private notes stay on their own devices; only what they send arrives at her desk; YouTube and Facebook see only video and link taps.**

---

## 🧑‍🏫 For KJ: the AI 101 package

[`docs/ai101/`](docs/ai101/00-start-here.md) copies the shape of the AI 101 submissions so the project is explainable the way the class taught:

| File | What it is |
|---|---|
| `00-start-here.md` | The goal, the rules, what stays your decision |
| `01-how-it-is-built.md` | Every file, in plain words |
| `02-how-it-goes-public.md` | How a program becomes plain files on Pages |
| `03-where-the-data-goes.md` | The three places information can go |
| `04-teaching-veola.md` | The six lessons and the rule behind them |
| `05-the-rust-question.md` | 🦀 The honest answer about a Rust rewrite |
| `decision-note.md` | Decisions, by whom, and why |
| `ai-use-log.md` | Running disclosure of AI help |
| `disclosure.md` | What is public, what is not |
| `glossary.md` | Every hard word in one sentence |
| `process-map.canvas` | The same steps as a picture (Obsidian) |
| `manifest.json` | The logical map + every file's hash |

The **structure** comes from your class work; the **content** is this project. Your actual submissions stay where they are (`~/Documents/Obsidian Vault/AI_101/`, `~/Downloads/crypto-l2-daily-work/`, `~/Desktop/2025:2026 Universe/AI_101/`) because this repo is public.

---

## 🔐 Privacy

- `data/` and `docs/answers/` are git-ignored. The database holds real people's messages, and `data/` also holds her website changes and pictures. Back it up somewhere private.
- The desk password is stored **scrambled** (a salted hash), not as the password.
- Watch rooms keep nothing. They end after 3 hours, 5 minutes after the last person leaves, or when the server restarts.
- The public preview is built in a **new, empty** database. Only what she put live is copied in, so no real message can appear there. A picture comes along only if a live page uses it.
- In committed files, health, money, family and other private matters stay general.

---

## 🧪 Check it

```sh
npm test                 # every check
node tools/static.mjs    # build the preview into dist/
node tools/manifest.mjs  # refresh docs/ai101/manifest.json
```

---

## 📣 Publish the preview

The preview lives on the `gh-pages` branch. GitHub Pages serves it.

```sh
node tools/static.mjs
# copy dist/ into a gh-pages worktree, commit, push
```

The build brings along what Veola put live on this computer: her edits, pages, pictures, events, news and videos. It never copies messages, people's names, codes, emails or posts. So her Heart to heart questions aren't on the public copy either. Turned-off pages stay out. New edits reach the public copy only after this is run again **and pushed**.

`dist/` changes only when the whole build works. If a build stops partway, the old `dist/` stays as it was. Look for the line that starts with `Built`. To try a build with pretend data, set `SOURCE_DATA` to another data folder. It still replaces `dist/`, so build again before you publish. The address is explained in [`docs/DOMAIN.md`](docs/DOMAIN.md).

---

## 🤖 AI use

Every AI tool used on this project is listed in [`docs/ai101/ai-use-log.md`](docs/ai101/ai-use-log.md). AI does not decide what gets published, what is sent in Veola's name, or any medical wording. Veola, a nurse, reads that.

---

## 🦀 Rust?

KJ asked if the site could be rewritten in Rust and stay the same. The short answer: the visitor would see no change, it is a real multi-step project, Rust is not installed on this Mac, and it cannot honestly make GitHub show "HTML only". Read [`docs/ai101/05-the-rust-question.md`](docs/ai101/05-the-rust-question.md) for the plan and the trade-offs.

---

## 🌐 Before it goes live for real

1. Veola answers [`docs/FOR-VEOLA.md`](docs/FOR-VEOLA.md).
2. A nurse (she is one) reads every Emergency Zone step against its source.
3. Choose a host that runs Node and keeps a disk. Back up `data/`.
4. Set `PUBLIC_SITE=1`, `HOST=0.0.0.0`, `ADMIN_PASSWORD`, and `TRUST_PROXY=1` only behind a proxy.
5. Point yourhealthyheartmatters.com at it. The first site's addresses already forward. If this goes live, change the Veola Davis site so it stops claiming that domain.

**Not built:** email alerts for new messages, sending the newsletter (the list exports as CSV), online payment.

**Restore from GitHub:** clone the repo, `npm test`, `npm start`. A fresh checkout makes a new database and a new desk password. Real records, her website changes and her pictures stay outside Git, so put your backup of `data/` back too.

For a host: one persistent Node service behind HTTPS, `npm start`, the host's `PORT`, a writable `DATA_DIR`, and the admin password as a secret.

---

<p align="center"><sub>Made in <a href="https://t3.codes">T3 Code</a> · with ❤️ for Lady Vee</sub></p>
