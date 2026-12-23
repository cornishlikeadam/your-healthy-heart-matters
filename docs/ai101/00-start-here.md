---
number: 1
group: "Start"
short: "Start here"
question: "What is this project, and how do its pieces fit together?"
hint: "Three doors, one desk, one database, two places it can run."
answer: "Your Healthy Heart Matters is Veola Davis's site. It has her ministry, her heart coaching and her beauty consultations. It runs as a small Node program with a database on her computer, and a plain-file preview on GitHub Pages."
cssclasses: [heart-site]
tags: [ai101, structure, veola]
---

# 🫀 Start here: Your Healthy Heart Matters

## 🎯 The goal

One site for Veola Davis, RN, that holds **three parts of her work**:

1. 🌿 **AMEN-A**, her ministry and the Empowered Conference.
2. ❤️ **Your Healthy Heart Matters**, her heart coaching.
3. 💄 **Beauty consultations**, her own independent business.

It should be warm, plain-spoken, and safe for older adults. It should also let her **run it herself**: read messages, open meetings, approve posts, add videos.

## 🔢 How to use this folder

1. Read this file first.
2. Open `process-map.canvas` to see the whole thing as a picture.
3. Read the steps in order: [01-how-it-is-built](01-how-it-is-built.md), [02-how-it-goes-public](02-how-it-goes-public.md), [03-where-the-data-goes](03-where-the-data-goes.md), [04-teaching-veola](04-teaching-veola.md), [05-the-rust-question](05-the-rust-question.md).
4. ✋ Do one step at a time. After each, stop and say what happened.

## 📜 The rules

> [!important] ⭐ Rule 1: Nothing invented
> Every fact about Veola has a source. If a number, date or claim has no source, it is removed, not guessed.

- 🔒 **Her messages are hers.** The inbox, member codes, meetings and watch rooms stay in `data/`, which never goes to GitHub.
- 🩺 **Teaching, not treatment.** The site says plainly it does not diagnose or replace a doctor, and emergencies point to 911.
- 🧾 **Two different things.** AMEN-A is the nonprofit. The coaching practice and beauty work are separate businesses. Gifts never pay for either.
- 🧱 **No build step on the real site.** It is plain Node and plain files. No packages to install.
- ✅ **Check before saying done.** `npm test` must pass, and the preview must be walked in a browser.

## 🧑‍⚖️ What stays **KJ's** decision

1. ⚖️ Whether the repo stays public. It is public "for now" (22 Dec 2026).
2. 🌐 When the site moves to her real domain, and which host runs it.
3. ✍️ Anything that goes out in her name: newsletters, posts, replies.
4. 🦀 Whether to rewrite the server in another language (see [05-the-rust-question](05-the-rust-question.md)).

## Where the original AI 101 class material lives

This folder copies the **shape** of the AI 101 submissions, not their content:

- `~/Documents/Obsidian Vault/AI_101/` (course index, log, projects)
- `~/Downloads/crypto-l2-daily-work/crypto-l2-daily/submission/project-02/` (the numbered steps and manifest)
- `~/Desktop/2025:2026 Universe/AI_101/`

Those are KJ's school files. They stay where they are; this public repo only points at them.
