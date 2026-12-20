# Pilot logbook

A personal pilot logbook in the CASA (Australia) column layout that works without signal.
Add it to the iPhone Home Screen and it opens and saves offline.

For each duty you enter the date, aircraft, role and crew, then off blocks, take-off,
landing and on blocks for each sector (as many sectors as the day has). The app works out:

- flight time (off blocks to on blocks) and air time (take-off to landing)
- night time from civil twilight along the route
- day and night take-offs and landings for the sectors you flew
- which CASA column the hours go in: single- or multi-engine, ICUS, dual, command or co-pilot

It shows a flights list, the CASA logbook page with page totals, brought forward and totals
to date, a summary with recency, and rows to paste into an Excel logbook.

## Your data

Flights are stored only on the phone, in the app's local storage. Nothing is sent to a
server and nothing is saved in this repository. Use **Settings → Back up now** regularly
and keep the backup file in Files, iCloud Drive or OneDrive.

**Settings → Import from your Excel logbook** reads the `Logbook` and `OOOI` sheets of the
spreadsheet. Flights added in the app that are not in the spreadsheet yet are kept.

## Install on iPhone

1. Open the app's GitHub Pages address in Safari.
2. Tap Share, then **Add to Home Screen**.
3. Open it from the Home Screen icon. From then on it works without signal.

## Files

- `index.html`: the whole app (HTML, CSS and JavaScript)
- `sw.js`: service worker that keeps the app's files on the phone for offline use
- `manifest.webmanifest`, `icons/`: Home Screen name and icons
- `vendor/xlsx.full.min.js`: SheetJS 0.18.5 (Apache 2.0, see `vendor/LICENSE-sheetjs.txt`) for Excel import and export

When you change `index.html`, bump `CACHE` in `sw.js` so phones pick up the new version.
