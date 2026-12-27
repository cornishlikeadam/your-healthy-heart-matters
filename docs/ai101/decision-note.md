# Decision note

**Project:** Your Healthy Heart Matters site
**Updated:** 22 Dec 2026

## Decisions made

| # | Decision | Who | Why | Where it shows |
|---|---|---|---|---|
| 1 | One site holds AMEN-A, heart coaching and beauty, under veoladavis.com | KJ and Veola | She wanted one place for her whole footprint | the three doors |
| 2 | The beauty page names no brand, links to no shop, takes no gifts | KJ | The company's Dec 2023 legal notice bars its marks on her site and fundraising with the brand | `/beauty` |
| 3 | Gifts go only to AMEN-A | KJ | AMENA is the 501(c)(3); the other two are businesses | footer on every page |
| 4 | The repo is public "for now" | KJ | To show the site to anyone | `gh-pages` is public |
| 5 | The preview database starts empty, and only what Veola put live is copied in | Agent | No real message can leak | `tools/static.mjs` |
| 6 | The structure copies AI 101 (start-here, numbered steps, manifest, decision note, log, disclosure, glossary) | KJ asked | So KJ can explain it to family in the same shape he learned | `docs/ai101/` |
| 7 | The Rust rewrite is a proposal, not done | Agent | Rust is not installed, and it is a multi-slice project | `docs/ai101/05-the-rust-question.md` |

## Decisions still open

1. Whether the repo stays public.
2. Whether to install Rust and build a first slice.
3. When the site moves to her real domain, and to which host.
4. Which of the review's remaining proposals to do next (see `docs/DESIGN-FIXES.md`).
5. Veola's answers in `docs/FOR-VEOLA.md`.

## How a decision gets made

1. KJ (or Veola) decides.
2. The reasoning is written here.
3. The work cites it, so the next person can see why.
