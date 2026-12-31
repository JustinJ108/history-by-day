# History by Day - Context

## Goal
Turn the "History by Day" collection (spiritual teacher talks/events, organized by month/day in Word docs) into a small website that opens to today's date and lets the user browse days in a carousel. Future-friendly for adding photos and other media.

## What exists now (2026-12-21)
- Original zip: `History by Day-20261222T032615Z-1-001.zip` (5 .docx files covering Jan-Feb, Mar-Apr, May-Jul, Aug-Nov, Dec).
- Extracted source docs copied to `source/`.
- Built a static site in `site/`:
  - `index.html`, `style.css`, `app.js` — daily carousel UI (prev/next, day picker, Today, Random day, keyboard arrows, URL hash like `#07-20`).
  - `data.json` — generated from the .docx files (276 day blocks, 804 entries). 9 day blocks have notes but no year entries.
- `scripts/build_data.py` parses the .docx (reads `word/document.xml`) into structured JSON. Handles day headings (`July 20`) and year lines (`1972: ...`).
- `README.md` with run instructions (`cd site && python3 -m http.server 8000`).

## Decisions
- Kept it dependency-free/static (plain HTML/CSS/JS + a small Python build script) so it runs locally with no install and is easy to host later.
- Data is pre-parsed into JSON so the browser doesn't need to parse .docx files.
- UI shows a calm, readable "on this day" card; empty calendar days get a friendly empty state.

## Open questions / next steps
- Confirm the desired name/branding (kept generic "History by Day"; no teacher name hardcoded in the UI).
- Some days may be missing from the source docs (the collection spans most of the year but not every calendar day has content). Source can be filled in over time.
- Future enhancements: photos/media per day, search, filter by year, links to audio/video of talks, better handling of rich formatting from the original docs, and optional hosting.
- Possible data-quality pass: a few source lines have minor formatting quirks from the docx extraction (worth reviewing as content grows).
