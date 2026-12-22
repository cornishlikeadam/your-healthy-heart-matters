# The design review, answered

On 22 Dec 2026 a senior product design review of the published preview (`https://cornishlikeadam.github.io/your-healthy-heart-matters/`) came back with eleven ranked findings and a fix prompt. This page says what changed, what was measured, and what is still a proposal. Screenshots are in `docs/review/`.

The review itself said tablet, phone and 200% zoom were never tested. They were tested here first: 390, 768 and 1440 wide, plus 720 (200% at 1440) and 320 (400%). Every page in the preview had no sideways scrolling at every size.

## Ranked findings

| # | Finding | Status | What changed, and the evidence |
|---|---|---|---|
| 1 | Emergency outranked by type | **Fixed** | On `/emergency/`, the Call 911 button is now the first thing on the page, 56px tall, with "Chest pain, face drooping, can't breathe? Call 911 first, read after." Measured: the 911 button's top edge went from 385px to 144px at 390 wide, and from 618px to 261px at 1440. It is keyboard-reachable ninth (after the skip link, logo, five main links, More, and the button itself), with a visible apricot focus ring. |
| 2 | Kinetic type overlaps | **Fixed** | Display line height went from 0.86 to 1.04 with descender padding, so "healthy" no longer strikes "heart". Emphasis gets literal spaces when it sits between letters (motion.js). Text waiting to move is no longer faded: `.fill.wait` is full opacity. |
| 3 | Fixed chrome occludes | **Fixed** | Ask and the motion control are one bottom-right stack: Ask at the corner, a 48px Pause circle above it. Footer padding is 150px, `scroll-padding-bottom` is 140px, and the hero clears the dock. Measured interactive elements covered: 1 at 1440 on the home page and 1 on the emergency page before; 0 at 1440 after, and 0 on the phone's first screen. |
| 4 | Pulse reassurance unsourced | **Fixed** | The count now says "A rough count: N a minute. Not a medical reading. Resting, 60 to 100 is usual for most adults (NHLBI). Tap again to redo." A count under 40 or over 180 is refused with "That count is hard to believe" instead of setting the page's beat. The old "That can be normal" lines are gone. A nurse should still read the wording. |
| 5 | Offer arrives late | **Partly** | The hero now names her with a photo: "Veola Davis, RN · 47 years in nursing · Florissant, Missouri", says "Heart coaching by phone for people over 40. The first 20 minutes are free", and adds "Coaching, not medical care." The Emergency Zone link is second. The pulse drawing still sits in the first screen on desktop: moving it below the fold is a redesign of the hero, kept as a proposal. |
| 6 | 12-item nav | **Fixed (L1/L2)** | The header shows five: Emergency Zone, My numbers, Coaching, Videos, About Veola, plus More. The phone menu still lists all twelve. Duplicate-sounding names were renamed ("Your coach" is now "About Veola", "Meet" is "Join a meeting"). Every row is at least 44px, and the current page is bold and underlined. A test with older adults is still a proposal. |
| 7 | Watch overload | **Partly** | The video pad's intro is shorter and starts with one video. The arrange/play controls are unchanged; moving them behind More would touch the pad's core, so it stays a proposal. |
| 8 | Contrast / reveal fade | **Fixed** | Measured contrast below 4.5:1 for text: one element before ("Tap your pulse", 1.69:1), none after (it is white on teal). Waiting text is full opacity. Source links are 16px. The faint pink/mint body text elsewhere measured above 4.5:1 in this pass. |
| 9 | Forms trust gaps | **Partly** | Required fields say "(required)", phone-or-email has a hint, each form says who sees it, and a form's button stays disabled until its required boxes are filled. Inline error text and a summary focus, and a two-step request form, are still proposals. |
| 10 | Poster competition / tokens | **Proposed** | A full type scale and "peach only for primary and emergency" touches every page. Not done in this pass. |
| 11 | Focus / loading | **Partly** | Focus rings were walked through on `/emergency/`: every stop has a 3px ring, apricot on the dark zone. The skip link still overlays the logo when focused. Reserving heading height is not done. |

## How it was checked

- `npm test`: 32 of 32 pass.
- Every page of the static preview at 390 and 1440 wide, and six key pages at 768, 720 and 320: no horizontal scrolling, no broken images, no console errors.
- The preview's stand-ins still work: the free Ask helper, the blood pressure log, the take-home sheets picked from the address, the form notes, the member code form, and the admin page note.
- Keyboard only on `/emergency/`: skip link, logo, nav, More, Call 911, then the five scenes. Each stop shows a focus ring.
- The pulse was tapped six times at 700ms: it reported 82 a minute with the disclaimer and source.

## Still open (proposals only)

1. Retire the width animation on H1s; one display-heading component that ends at normal stretch.
2. Move the pulse below the fold on desktop, and make Ask contextual instead of always floating.
3. A 5-item desktop nav with a real More disclosure on the phone menu too, then a task test with five older adults.
4. A measured type and colour token set, with documented contrast ratios.
5. Two-step request forms, with inline errors and a summary that takes focus.
6. A sticky 911 bar that follows the scroll on emergency pages.

## Not changed

Nothing was invented: no price, review, medical claim or dimension was added. The one new medical sentence is the NHLBI 60-to-100 resting range, which the heart library already cites. The site's pages, words and all of Veola's facts are unchanged except where this page says so.
