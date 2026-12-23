# Pilot logbook

A personal pilot logbook in the CASA (Australia) column layout that works without signal.

- Off and on blocks in UTC, take-off and landing in local time, any number of sectors a day. Logged hours come from block times only.
- Or choose **Flight time** in Settings to enter one figure for the day and skip the clock times.
- Night time is estimated from civil twilight along the route and can be changed.
- Airport menus are ordered by how often each airport was used in the last two years.
- **Files > Update my Excel logbook** writes new flights into the next empty rows of an existing workbook.

## Your data

Flights are stored only on the phone. Nothing is sent to a server and nothing is saved in this repository.
Use **Files > Save backup file** regularly.

## Install on iPhone

1. Open the GitHub Pages address in Safari.
2. Tap Share, then **Add to Home Screen**.
3. Open it from the new icon while online, then load the spreadsheet or a backup in **Files**.

## Code

`index.html` page and styles, `app.js` screens and storage, `core.js` times, night, import and export,
`fill.js` writing into an existing workbook, `print.js` the A4 print layout and PDF, `carlito.js` its font, `airports.js` airport positions (OurAirports, public domain),
`sw.js` offline copy. Change the cache name at the top of `sw.js` whenever any file changes.
Third-party licences are in `licenses/`.
