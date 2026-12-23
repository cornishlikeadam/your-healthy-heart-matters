---
number: 6
group: "Decide"
short: "The Rust question"
question: "Should the server be rewritten in Rust?"
hint: "What would change for the visitor? What would it cost?"
answer: "The front end would not change. The rewrite is a real project: Rust is not installed here, and the server holds many small behaviors. It is worth doing in slices, starting with the parts that need speed or durability. It cannot make GitHub show only HTML honestly."
cssclasses: [heart-site]
tags: [ai101, rust, decision]
---

# 🦀 The Rust question

KJ asked whether the site could be rewritten in Rust and still look and behave exactly the same.

## The honest answer

**Yes, it can be done. It is not a small change, and it does not make GitHub show "HTML only" honestly.**

## What Rust would and would not change

| | Rust rewrite |
|---|---|
| What the visitor sees | **No change.** The browser gets the same HTML, CSS and JavaScript. |
| The pages | Still drawn from the same words in `content.js` |
| The server | One Rust program (for example with Axum) instead of `server.js` |
| The database | Same SQLite file, through a Rust SQLite crate |
| Speed and memory | Better. It matters for many visitors at once. |
| Build and deploy | Harder: Rust must be installed on every machine and host, and the build takes minutes |
| Who can fix it | Fewer people. Rust code is safer, but harder to read for a beginner. |

## Why "all HTML on GitHub" cannot be honest

GitHub decides the language bar by counting **bytes** of file types in the repository. If a Rust server lives there, GitHub will show Rust, because it is real source code. You can hide it with a `.gitattributes` line (`linguist-vendored`), but that is telling GitHub to ignore real code so the badge looks nicer. The preview site itself is already all HTML, and that is where "all HTML" is true.

## Rust is not installed on this Mac

Checked on 22 Dec 2026: `rustc`, `cargo` and `rustup` are all missing. Installing them is a large download and a change to the machine, so it waits for KJ.

## The plan I would recommend

1. Install Rust only if KJ says yes (`rustup`, then `cargo`).
2. Start with **one slice**: a Rust server that serves the existing pages and the static files, and passes the same tests.
3. Move the database parts next (messages, members, meetings), one feature per test.
4. Keep `server.js` until the Rust version passes every test, then switch.
5. Never rewrite everything in one go.

## What stays KJ's decision

Whether the benefit (speed, learning, "cooler") is worth the cost (time, harder deploys, fewer people who can read it). My default: **keep Node for the real site; build a Rust slice as a learning project** if he wants the skill.
