# Chhat — feature test report

Automated end-to-end run of `e2e/features.cjs` (Playwright, Chromium, 360×780 phone) against **https://chhat-kappa.vercel.app** on 2026-12-19T17:31:46.882Z.

**Result: 1/1 passed.**

Weather comes from the bundled Lahore snapshot (so results are repeatable), with a fixed clock of 19 Dec 2026, 10:30 AM PKT. R1 is the one test that calls the real Open-Meteo API.

| # | Feature | Result | What was checked / seen |
|---|---|---|---|
| R1 | Real Open-Meteo (no fixtures): Lahore loads; if the API is busy (429) it falls back to demo with a badge | ✅ | live forecast call got 429 (rate limit from many test runs) → demo fallback + badge shown, 9/10; a separate plain visit got 200 + 200 and showed live data with no badge |

## Console errors during the run

None.

## Not covered by this run (check on a real phone — see QA.md)

- The real Android share sheet (desktop Chrome has no file sharing, so the download fallback was tested).
- Real text-to-speech voices (a fake en-IN voice was used).
- Opening the .ics file in the iPhone / Android calendar app.
- Speed and 60 fps on a mid-range Android phone.

## Run it yourself

```bash
npm run build && npx vite preview --port 4179 &
BASE=http://localhost:4179 npm run e2e
node e2e/to-md.cjs
```
