---
number: 3
group: "Publish"
short: "How it goes public"
question: "How can a program that needs a database be shown on GitHub Pages?"
hint: "Pages only serves files. So which parts can become files?"
answer: "A build script runs the real site against an empty database, adds only what Veola put live, and saves every page as a plain file. A small browser script stands in for the server. The desk, messages and meetings stay off GitHub."
cssclasses: [heart-site]
tags: [ai101, project-2, veola]
---

# 🌐 How it goes public

## The problem

GitHub Pages serves **files**. It cannot run a program, keep a database, sign anyone in, or hold a watch room open. This site is a program.

## The answer: two copies of the same site

| | The real site | The preview |
|---|---|---|
| Where | Her computer or a host | https://cornishlikeadam.github.io/your-healthy-heart-matters/ |
| Runs | `node server.js` | No program. Plain files. |
| Can do | Everything, including the desk, messages, meetings, watch rooms | Reading, videos, logs, sheets, the Ask helper |
| Holds data | `data/site.db` | Nothing. Each visitor's browser keeps its own. |

## How the preview is made

1. `node tools/static.mjs` starts the **real site** on a spare port, with a **brand new empty database** in a temporary folder. It copies in only what Veola put live: her edits, pages, pictures in use, events, news, media and videos.
2. It asks for each page, exactly as a visitor would: home, emergency, watch, library, numbers, coaching, Veola, take home, meet, members, community and the desk sign-in.
3. It saves each answer as `dist/<page>/index.html`.
4. It copies `public/` (the look, fonts, pictures) and the helper's own files.
5. It rewrites every `/link` into a relative one, so the site works under any address.
6. It adds `tools/preview.js`, which stands in for the server in the browser.
7. `dist/` is pushed to the `gh-pages` branch, and GitHub Pages serves it.

## What the stand-in does

- ❤️ **The Ask helper really works.** `brain.js` and `kb.js` are plain data and logic, so the browser runs them.
- 🩺 The blood pressure log, weight log, Heart Book answers and take-home sheets were already saved in the browser on the real site. They still are.
- 📅 The daily check-in counts taps in the browser.
- ✍️ The free call, contact and heart notes forms open the visitor's own email with the note filled in. The other forms say they aren't open yet and give her phone number.
- 🎥 Watch rooms say they aren't open yet.

## Why this is safe

The build's database starts empty and gets only what Veola put live. No message, member, code, meeting or password can end up in the files. `data/` is git-ignored too. The desk password lives in `data/ADMIN-PASSWORD.txt`, never in Git.

## The rule

> [!warning] Never publish `data/`
> The database holds real people's messages. Back it up somewhere private, never in a public repo.

## To publish a new preview

```sh
node tools/static.mjs
# copy dist/ to the gh-pages branch, then push
```
