# Your Healthy Heart Matters feature review

December 22, 2026. I reconstructed these 18 checks from the project brief and follow-up requests. I could not locate a numbered original list. The current scope is the standalone heart site. Veola’s other businesses stay separate.

| # | Visitor or owner experience | Evidence and limits |
|---|---|---|
| 1 | Heart-focused home and Veola’s record | Home and coach routes loaded at four widths. Veola still needs to confirm her credentials and copy. |
| 2 | Motion in headings and paragraphs | Automated phrase coverage and pause-cookie checks. Browser trials used reduced motion. |
| 3 | Interactive heart and artery illustrations | Home and Your heart loaded. Pulse timing and audio were not measured. |
| 4 | Emergency Zone | Tested links between scenarios, instructions, sources and videos. Clinical review remains open. |
| 5 | Movable multi-video pad | Browser trials placed at least five tiles. Desktop supports dragging and resizing, phones use tap-to-enlarge. External playback was blocked during trials. |
| 6 | Searchable heart library | Checked topic links and sources. Searched for statins and opened a result in Chromium. |
| 7 | Ask helper and action buttons | Tested local question routing, emergency responses, medicine boundaries and unknown answers. Paid AI stayed off. |
| 8 | Personal logs | Saved a sample blood pressure reading in temporary browser storage. Weight history was not exercised. |
| 9 | Member plan and visit sheet | Opened test membership, checked the plan and opened the visit tool. Did not print. |
| 10 | Member readings | Verified delivery to the desk and loss of access after membership was paused. |
| 11 | Coaching requests and outreach | Tested the call inbox. Newsletter addresses export to CSV. Sending mail remains external. |
| 12 | Meeting codes | Tested closed and open room behavior. No live video meeting took place. |
| 13 | Forum discovery | Checked search, topics, unanswered, newest, most replies and saved filtering. Saves are local to a browser. |
| 14 | Conversations and moderation | Tested author-only pending questions, approval, answers, reports, reactions, pinned prompts and urgent wording. Read-aloud needs a listening test. |
| 15 | Practice forum | Tried reactions, saves, filters and inline replies including text resembling markup. Reset clears practice. |
| 16 | Practice group chat | Tested a scripted exchange with fictional participants. Live talk now happens in watch rooms, below. |
| 17 | Events and media | Tested desk creation, Central time calendar export, RSVP inbox, sample RSVP and undo. External media playback remains unverified. |
| 18 | News | Tested desk-only publishing and removal, link validation, text escaping, home placement and sample story links. |

## Added after that review

| Feature | Evidence and limits |
|---|---|
| The house on the home page | Every room opens a page that exists. Opened by click, tap, keyboard and Escape. |
| Daily check-in | Counts one browser once, and a second tap replaces the first. Refuses other sites. |
| Breathing guide | Timed 3 seconds in, hold, out, hold. Stops on request. Words only when motion is off. |
| Video pad | Two real browsers: moved, traded places, made the ring, looked closer, kept a note. |
| Watch rooms | Two real browsers shared one pad, played the same YouTube video and talked. Six-person limit, wrong codes and a closed room tested. With a stand-in player: slow loading, quick pauses, Stop, two changes at once and a lost seat all end with both pads the same. Not tried over the open internet or with YouTube ads. |
| The 2,450 dots | Drawn in both shapes, on desktop and phone, and as a still. |
| Take home | Six sheets, each one page as a PDF (`tools/sheets.mjs` fails if one runs over). Saved readings stay with their own day. Not printed on a real printer. |

## Repeat the trials

Run `npm test` from the project root using Node 22.13 or newer. For optional Chromium trials use a Python environment with Playwright, run `python -m playwright install chromium`, then `python tools/trial.py`. These tests use temporary databases. Leave local ports 8031, 18039, 18041, 18042, 18043 and 18044 available. Chromium checks fourteen routes at 320, 390, 768 and 1440 CSS pixels. It blocks external HTTPS requests. The demo interactions must send zero POST requests. The moderated forum trial then uses a separate admin session.

Before inviting visitors, test on a physical phone, listen to speech and audio, try the videos and meeting provider, and have Veola review the content, moderation schedule and handling of private submissions. The local tests cover software behavior only.
