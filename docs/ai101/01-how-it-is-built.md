---
number: 2
group: "Build"
short: "How it is built"
question: "What makes the pages, and what holds the words?"
hint: "Look at server.js, pages.js and content.js."
answer: "server.js answers each address. pages.js draws the page. content.js holds the words and facts. public/ holds the look and the moving parts. db.js keeps messages and meetings in one SQLite file."
cssclasses: [heart-site]
tags: [ai101, project-2, veola]
---

# 🧱 How it is built

## The short version

It is a **Node program with no packages**. Node 22.13 or newer already knows how to run a web server, read files and keep a SQLite database. Nothing is installed.

## The pieces

| File | What it does | Plain words |
|---|---|---|
| `server.js` | Reads each address and decides what to send | The front desk |
| `pages.js` | Draws each page | The rooms |
| `content.js` | Holds facts, dates, the Heart Book, FAQ | The filing cabinet |
| `zone.js` | The Emergency Zone: steps, drawings, videos | The first-aid kit |
| `house.js`, `porch.js` | The house on the home page, the check-in, breathing | The front porch |
| `take.js` | Six sheets people type in and print | The handouts |
| `studio.js`, `connect.js`, `rooms.js` | Video groups, what connects to what, watch rooms | The living room |
| `kb.js`, `brain.js` | The heart library and the free Ask helper | Her notes, and a helper that reads them |
| `db.js` | Messages, members, posts, meetings in `data/site.db` | The locked drawer |
| `public/` | CSS, browser JavaScript, fonts, images | The paint and the motion |

## How a page is made

1. Someone opens `https://…/heart`.
2. `server.js` matches `/heart` and calls `V.heart(...)`.
3. `pages.js` builds one big HTML string, using words from `content.js`.
4. The browser gets that HTML plus `site.css` and the browser scripts.
5. The moving words, the video pad and the logs run **in the browser**, from `public/`.

There is no framework, no bundler and no build step on the real site. What you write is what runs.

## The look

One line runs through everything, because her logo's stethoscope is one line that draws a heart. Red, black and white, with a small amount of medical blue for sources and the top blood-pressure line. Anybody for headlines, Anek for reading. Headlines stretch to fill their line, and important words move once, slowly, then rest.

## The rules that keep it honest

- Every fact has a source, listed in `docs/RESEARCH.md`.
- The beauty page names no brand, links to no shop and takes no gifts. A company legal notice in December 2023 bars its trademarks on her own site and bars fundraising with the brand.
- Everything private stays in `data/`, which git ignores.

## Try it

```sh
npm start     # then open http://localhost:8030
npm test      # 32 checks
```
