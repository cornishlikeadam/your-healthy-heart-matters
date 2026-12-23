---
number: 4
group: "Data"
short: "Where the data goes"
question: "When someone types something, where does it go?"
hint: "Some things never leave the browser. Some go to the database. Some go to YouTube."
answer: "Blood pressure logs, the Heart Book and the sheets stay in the person's own browser. Messages, posts, members and meetings go to the database on Veola's computer. Videos are loaded by YouTube."
cssclasses: [heart-site]
tags: [ai101, project-2, veola]
---

# 🗺️ Where the data goes

The picture for Veola is also a page: `docs/course-for-veola.html`.

## Three places, and only three

| Place | What lands there | Who can see it |
|---|---|---|
| 🖥️ **The person's own browser** | Blood pressure readings, weight, the Heart Book answers, take-home sheets, the daily check-in count, saved video pads | Only that person, on that device |
| 🗄️ **The database on Veola's machine** (`data/site.db`) | Messages sent to her, heart-to-heart posts and replies, member codes, meeting rooms and who joined, newsletter addresses | Veola, through her desk |
| 🌍 **Other companies** | YouTube videos (YouTube sees who watches), Facebook links if someone taps one | Those companies |

## The path of a message

```
Visitor fills a form
        │
        ▼
server.js checks it (honeypot, length, rate limit)
        │
        ▼
data/site.db  ──►  Veola's desk (/admin)  ──►  she replies by phone or email
```

Nothing is posted publicly. Her inbox is not on the site.

## The path of a post on Heart to heart

```
Visitor writes  ──►  database, waiting  ──►  Veola reads it at her desk
                                               │
                              ┌────────────────┴───────────────┐
                              ▼                                ▼
                        "Put it up"                       "Delete it"
```

A post is **never** public until she approves it.

## The path of a watch room

```
A makes a room ──►  the server's memory  ◄──  B joins with the code
                        │
                        ▼
              Nothing is saved. The room ends after 3 hours,
              or 5 minutes after the last person leaves,
              or when the server restarts.
```

## What never goes anywhere

- The blood pressure log is not sent to Veola unless the person taps "send my readings".
- The Heart Book answers stay on the device.
- The desk password is stored as a salted hash, not as the password itself.
- The preview on GitHub Pages has no database at all.

## The honest limits

- 🎥 YouTube videos can set cookies. The site embeds them, so YouTube's rules apply.
- 📧 Newsletter sending is not built. The list exports as a CSV file.
- 💳 No money moves through the site.
- 🚫 Email alerts for new messages are not built. Veola checks her desk.

## The question to keep asking

> [!important] Anything new that collects information?
> Add it to this table, say where it goes, and add it to the course for Veola.
