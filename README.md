# History by Day

A small local/static website that shows "History by Day" entries in a daily carousel. Open it and it defaults to today's date; you can also browse any day, jump to a random day, and use arrow keys.

## What's here

- `docs/` — the website (static HTML/CSS/JS + generated `data.json`). This folder is also the GitHub Pages source.
  - `index.html` — the page
  - `style.css` — styling
  - `app.js` — carousel/navigation logic
  - `data.json` — the parsed entries (generated)
- `source/` — the original `.docx` source files (copied from the zip)
- `scripts/build_data.py` — rebuilds `docs/data.json` from the `.docx` files
- `project/CONTEXT.md` — working notes/context for this project
- `History by Day-...zip` — the original zip you provided

## Run it locally

Because the page loads `data.json` via `fetch`, it should be served through a local web server (not opened by double-clicking the file).

From this folder:

```bash
cd docs
python3 -m http.server 8000
```

Then open: <http://localhost:8000>

## Updating the content

1. Add or replace `.docx` files in `source/` (keep the same "Month Day" / `YYYY:` structure).
2. Rebuild the data:

```bash
python3 scripts/build_data.py
```

3. Refresh the browser (and commit/push if hosted).

## GitHub Pages

This repo is set up so GitHub Pages can serve the `docs/` folder from the `main` branch.
In the GitHub repo settings: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, then select `main` and `/docs`.

## Notes / future ideas

- The parser reads the Word documents by extracting their text and looks for day headings like `July 20` and year lines like `1972: ...`.
- Easy future additions: photos per day (e.g. a `docs/images/MM-DD/` folder + references in the data), audio/video links for talks, search, and "on this day" sharing.
- Current source coverage: 276 day-blocks / 804 entries (some calendar days have no entry yet; the UI shows a friendly empty state for those).
