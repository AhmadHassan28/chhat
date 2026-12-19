# Chhat — final QA (Prompt 12)

Live: https://chhat-kappa.vercel.app · Submit before **Sun 20 Dec, 8:00 PM PKT**.

## A. Automatic checks (done in the cloud, 19 Dec)

| Check | Result |
|---|---|
| `npm test` | ✅ 292 tests |
| `npm run build` | ✅ no warnings |
| 5 pages × 320 / 360 / 414 px × Urdu / English | ✅ no side scroll, no console errors, no raw i18n keys, `undefined` or `NaN` |
| First visit opens `#landing`; "Aaj ka card dekho" → `#today` | ✅ |
| Fresh visit landing → today → pakistan | ✅ 3 network calls; reloads use the cache |
| Open-Meteo blocked | ✅ every page renders, "Demo data" badge on Today |
| Offline reload (after one visit) | ✅ Today, Week and Landing open from the service worker + cache |
| Location permission denied | ✅ friendly line, city list still works |
| Persona switch | ✅ headline changes immediately |
| Tap targets | ✅ ≥ 44 px (persona chips raised from 40) |
| iPhone 13 / Pixel 7 emulation | ✅ |
| WhatsApp / social link preview | ✅ `og.png` 1200×630 + Open Graph tags |

## B. On real phones (only you can do these)

Tick each one. If something fails, note the phone + browser.

**Android Chrome**
- [ ] Open the link in an incognito tab → Landing appears, big number loads
- [ ] "Aaj ka card dekho" → Today; tap "Meri location" → allow → your city appears
- [ ] "Share karo" → the share sheet opens with the image → send to yourself on WhatsApp → image is sharp, fonts look right
- [ ] "Family group ke liye copy karo" → paste in WhatsApp → text matches the card
- [ ] Turn on airplane mode → reopen the app → it still opens (cached / demo)
- [ ] Paste the link in a WhatsApp chat → preview card with the blue image shows

- [ ] Landing: scroll slowly through "Card ke andar kya hai?" → card tilts, opens into 5 layers, labels appear, closes; caption always readable
- [ ] Landing: scroll the 3D rooftop story to the end → smooth, no freeze; night city shows; the button works

- [ ] Aaj: "Utaarne ka reminder lagao" → calendar file opens → event "Kapre utaaro" at the Utaaro time
- [ ] Aaj: "🔊 Suno" (only shows if the phone has a suitable voice) → reads the headline; tap again stops
- [ ] Tap the dupatta in the header → it flies; tap it → "Shabash!"; let one go → "padosi ki chhat" message
- [ ] Kapre bachao (#khel): level 2 → hang all 3 → red alert "12 baje baarish" → bring all in → hang again after rain → 3 ⭐; smooth on the phone, buttons easy to hit, phone buzzes when rain starts (Android)
- [ ] Hafta: the row of suns (☀️/☁️) matches the 7 days below

**iPhone Safari**
- [ ] Open the link → Landing (exploded view + 3D story scroll smoothly) → Today
- [ ] "Share karo" → share sheet *or* download + "WhatsApp Status par lagao" hint
- [ ] Copy text works
- [ ] Reminder: "Add to Calendar" screen appears and the event saves
- [ ] Share → "Add to Home Screen" → icon is the blue clothesline icon

**Second phone / a friend**
- [ ] Opens without login, shows Lahore demo + "Apna shehar chuno"

## C. Before submitting

- [ ] Optional: fill `actual` in `src/data/rooftop-tests.json` after a real rooftop test, push (until then Science shows it as a test plan)
- [ ] Check the 10 approximate city populations (marked `*`) against PBS Census 2023 if time
- [ ] Banao dashboard: link + description from CLAUDE.md §13
- [ ] Post the daily vlog clip

## Automated feature tests

`e2e/features.cjs` checks every feature in a real browser (37 tests). Run `BASE=http://localhost:4179 npm run e2e` against `vite preview`, then `node e2e/to-md.cjs` to refresh `TEST-REPORT.md`. Latest result: see TEST-REPORT.md.
