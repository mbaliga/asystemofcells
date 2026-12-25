# Marketing checklist

An extension or theme is ready when nothing here is open. `node extensions/tools/ready.mjs <app>/<name>` (or `themes/<name>`) shows where it stands.

## Worked out by the tool

| | |
|---|---|
| A1 | Headline 8 to 60 characters, lead 40 to 220, search description 50 to 155 |
| A2 | Plain words. No placeholders, no long dashes, none of the tired words such as "powerful" and "seamless" |
| A3 | The logo follows [the template](LOGOS.md) |
| A4 | Two or more screenshots of the real app, long side at least 1200, each under 600 KB, each with alt text |
| A5 | `card.png`, 1200 by 630 |
| A6 | The change log has this version |
| A7 | A license is named |
| A8 | Three to six questions, answered |
| A9 | Page: text 7 to 1, buttons 4.5 to 1, accent 3 to 1. Theme: text 4.5 to 1, accents 3 to 1, light and dark |
| A10 | Extension: a demonstration, two to five things it does, a reason for every permission. Theme: a file for each app that takes themes now |
| A11 | The icon in the package is the logo at 256 pixels |
| A12 | Two review rounds in a row found nothing to fix |

## Looked at by someone

Write down how each was checked. "Read the code" is not an install.

| | |
|---|---|
| E1 | Installed from the store file on a clean copy of the app, and it does what the headline says |
| E2 | Switched off and removed, everything is back as it was |
| E3 | In the app: light, dark, the largest text size and a screen reader |
| E4 | In the app: nothing set up yet, permission refused, no connection. Each says what to do next |
| E5 | The demonstration does what the app does, and the page says where it differs |
| E6 | Someone who has never seen it can say what it is for after five seconds of the page |
| E7 | The logo is told apart from its neighbours and its app at 32 pixels, and resembles nobody else's mark |
| E8 | The page at 360, 768 and 1440 wide, by keyboard alone, with motion reduced and in a site theme |
| E9 | Every claim on the page was checked against the app or its code |
| E10 | Screenshots are of this version, with nothing private in them |

## The loop

1. Build it. Run `ready.mjs`. Fix what it finds.
2. Review against the E list as if you had never seen it: the extension first, then the page. Write every fault down before fixing any.
3. Fix them, and add the round to `review.json`.
4. Repeat until two rounds in a row find nothing.

A check nobody can do yet, such as an install with no phone at hand, stays open. Set it to `"ok": false` and say what is needed. Never mark it done to finish the list.

`listing/<name>/review.json`, or `themes/<name>/review.json`:

```json
{
  "version": "1.0.0",
  "look": {
    "E1": { "ok": false, "how": "needs a phone with Clackpad build 50 or newer" },
    "E7": { "ok": true, "how": "logo sheet, 2026-12-25" }
  },
  "rounds": [
    { "date": "2026-12-25", "found": ["The empty state says nothing"], "fixed": ["It now asks for a folder"] }
  ]
}
```

A new version starts the review again, because `version` no longer matches.
