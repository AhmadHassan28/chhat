# Chhat — feature test report

Automated end-to-end run of `e2e/features.cjs` (Playwright, Chromium, 360×780 phone) against **https://chhat-kappa.vercel.app** on 2026-12-19T21:17:39.745Z.

**Result: 40/40 passed.**

Weather comes from the bundled Lahore snapshot (so results are repeatable), with a fixed clock of 19 Dec 2026, 10:30 AM PKT. R1 is the one test that calls the real Open-Meteo API.

| # | Feature | Result | What was checked / seen |
|---|---|---|---|
| L1 | Landing: first visit opens Landing with headline and buttons | ✅ | h1: Mausam nahi, ghar ke faisle. · CTA → #today |
| L2 | Landing: "Lahore demo" opens Today in demo mode with badge | ✅ | badge: Lahore demo — asli mausam ka snapshot. |
| L3 | Landing: live big number (crore/lakh) links to Pakistan | ✅ | Aaj Pakistan ke 20 bade shehron mein lagbhag 4.7 crore logon ke liye dhulai ka din hai ☀️ Pakistan ki chhat de |
| L4 | Landing: "Aur bhi mazay" tiles go to the right places | ✅ | 4 tiles; game → #khel, week → #week, reminder → #today (dupatta tile: see G1) |
| L5 | Landing: exploded view — tilt, 5 layers, labels, closes, CTA | ✅ | tilt 0→1.00, top layer lift 0.41, 5/5 labels, closes, CTA → #today |
| L6 | Landing: 3D rooftop story loads WebGL and plays to the end | ✅ | 3D canvas visible; end CTA visible: true |
| T1 | Today: score 0–10, band, persona headline, Daalo/Utaaro, reasons | ✅ | score 9/10 · "Kapray abhi daal do, warna shaam ko geelay hi pehnoge!" · 1 reason chips · Daalo 10:00 · Utaaro 4:32 |
| T2 | Today: 4 fabric rows with a time or "nahi sookhega", in order | ✅ | Halke kapray Lawn, cotton, dupatta 12:24 tak ~2½ ghante 🧺 Maine daal diye · Mote kapray Kameez, tauliya, uniform 1:03 tak ~3 ghante 🧺 Maine daal diye · Jeans Denim, mota pajama 1:57 tak ~4 ghante 🧺 Maine daal diye · Kambal Dhula hua kambal Aaj nahi sookhega agle din 11:49 tak 🧺 Maine daal diye |
| T3 | Today: hour strip 07–19 with the best window marked | ✅ | 13 hourly bars, 4 in the best window |
| T4 | Today: Aaj/Kal switch, last-updated time, Refresh | ✅ | "Aaj ki dhulai" → "Kal ki dhulai"; refresh fetched again (2 calls); Update 10:30 |
| T5 | Personas: Ammi / Anchor / Gen Z change the headline and are remembered | ✅ | 👩‍👧 Kapray abhi daal do, warna shaam ko geelay hi pehnoge! · 📺 Ahl-e-khana ko mashwara hai ke aaj dhulai mukammal kar lein. · 😎 Sun said: main character energy. Kapray daal do fr. · after reload: Gen Z kept |
| T6 | Language: English toggle translates the app and is remembered | ✅ | h1 "Today's laundry", html lang=en, nav: Today Week Pakistan How? |
| T7 | Deadline planner: every item × every deadline gives an answer | ✅ | School uniform → Kal subah 8: 11:30 tak dho kar daal do — 3:00 tak sookh jayega. Sab se der 11:30 tak daal do 3:00 tak sookha Sab se pehle 10:30 se da · Kambal → Kal subah 8: Itni jaldi nahi sookhega. Doosra jora nikal lo, ya istri ka plan banao. Itne waqt mein itni dhoop kaafi nahi. · 18 combinations answered; past time → "Yeh waqt guzar chuka hai — aage ka waqt chuno." |
| T8 | Share: WhatsApp Status image is a 1080×1920 PNG | ✅ | chhat-lahore-2026-12-19.png · 1080×1920 · 354 KB (no Web Share in desktop Chrome → download fallback) |
| T9 | Share: family-group text is copied in the right format | ✅ | 🧺 Chhat · Lahore · 19 Dec · Dhulai: 9/10 ☀️ 10 baje daalo, 4:32 tak utaaro · 🛏️ Razai ka din: Kal · 🌫️ Khidki: band rakho — behtar 7–9 baje · 🛌 Razai se nikalna: bohat mushkil · Ammi kehti hain: Kapray abhi daal do, warna shaam ko geelay hi pehnoge! · chhat-kappa.vercel.app |
| T10 | Reminder: calendar file at the Utaaro time with an alarm | ✅ | chhat-reminder.ics: SUMMARY:Kapre utaaro 🧺 · Lahore at 16:32 PKT = tile 4:32, alarm 10 min before |
| T11 | Suno: shows only with a fitting voice, reads the headline, stops | ✅ | hidden with no voice; with en-IN voice reads: "Kapray abhi daal do, warna shaam ko geelay hi pehnoge!" (headline "Kapray abhi daal do, warna shaam ko geelay hi pehnoge!") |
| T12 | Alerts: strong wind shows the dupatta alert (+ game button) | ✅ | 1:00 ke aas paas jhakkar 42 km/h tak |
| T13 | Alerts: afternoon rain caps the score at 2 and shows a rain alert | ✅ | score 2/10 with 80% rain 11–3 |
| T14 | Khidki (smog) card, Dhoop time and fun index | ✅ | khidki: Band hi rakho · · Sab se kam bura waqt · · dhoop/fun: Dhoop sekne ka waqt 11–1 bajetakreeban 18° 11–1 baje chhat par baith jao, dhoop seko. Phone neeche rakh ke! 🛌 Aaj ka mood index Razai se ni |
| T15 | Replay: play, slider to 6 PM, items dry, "pehle sookha" banner | ✅ | end of day: Din ka replay Dekho aaj chhat par kya hoga — 10 baje daale. 🏁 Pehle sookha: Kurta 12:24 6:00 Waqt 8:00 1:00 6:00 Kurta ✓ 12:24 Jeans ✓ 1:57 Kambal 64% |
| T16 | Feedback loop: "Maine daal diye" → later "sookh gaya?" → answer → accuracy | ✅ | hang → Theek hai! ~12:48 tak sookh jayega. Phir poochenge 👀 · later → Halke kapray sookh gaye? · answer "geela" → Maaf karna beta, agli dafa andaza theek hoga. · Agla andaza tumhari chhat ke hisaab se thora badlega. · 2 aur jawab ke baad tumhari accuracy dikhegi. · Science: Tumhari chhat par accuracy 67% 3 me se 2 andaze sahi Tumhari chhat ne yeh sikhaya: Halke kapray 8% dheere Mote kapray an |
| T17 | Feedback: "geela" makes that fabric slower next time (multiplier) | ✅ | halke kapray: 12:24 → 1:33 after 5 "still wet" answers |
| G1 | Dupatta pakdo: header tap → flies → catch → score; miss; landing tile | ✅ | header dupatta hidden while flying (away); caught → "Ab tak 1 dupattay bachaye"; miss → "padosi ki chhat" message; landing tile starts it |
| G2 | Dupatta pakdo: switched off for reduced motion | ✅ | no trigger, no tile, no flying layer |
| K1 | Khel: 4 levels, app advice, alert → bring in → hang again → 3 stars saved | ✅ | 4 levels · advice "Baarish 12–1 · Utaaro 12 se pehle" · alert at 10:44: "🌧️ Chhat alert: 12 baje baarish! Kapre utaaro" · 3 buttons turned red · all in by 11:38 · re-hung after rain: Kurta, Tauliya, Jeans · end: ⭐ · ⭐ · ⭐ · Shabash! Sab sookha, kuch nahi bheega 🎉 · Kurta: sookha · Tauliya: sookha · Jeans: sookha · Asli chhat par yeh alert Chhat app subah hi de deta hai · menu shows 3 / 3 star |
| K2 | Khel: ignoring the alert soaks the clothes and costs stars; canvas taps work | ✅ | canvas basket taps hung all 3 · during rain the chip said "🌧️ Baarish" · end: 0 / 3 star · ⭐ · ⭐ · ⭐ · Aaj sab geela… phir koshish karo! 🙇 · Kurta: geela · 🌧️×2 · Tauliya: geela · 🌧️×2 · Jeans: geela · 🌧️×2 · Asli chhat par yeh |
| K3 | Khel: English, reduced motion and 320px all play without errors | ✅ | 320px, reduced motion, English: kurta "Kurta Bring in · 100% dry", no overflow, no errors |
| W1 | Hafta: 7 days, razai crown, sun streak matches the scores | ✅ | scores: 9, 9, 9, 8, 9, 7, 0 → 6 suns · razai: Razai ka din Kal20 Dec |
| P1 | Pakistan: 20 cities, map dots, champion, last place, big number | ✅ | 🏆 · Aaj ki chhat ka champion · Karachi 10/10 · 🫠 · Aakhri number · Muzaffarabad 2/10 — aaj baarish jeet gayi ☔ · 20 map dots, 20 ranked rows |
| P2 | Pakistan: ranking share card renders a PNG | ✅ | chhat-pakistan-2026-12-19.png · 1080×1920 |
| S1 | Science: formula, folds open, fabric table, rooftop plan/results, 4 sources | ✅ | 4 folds open/close, 4 fabric rows, rooftop table: plan (3 rows, 4 columns; no "actual" column until a real test), 4 source links |
| C1 | City picker: quick chip, search "Multan", geolocation allowed | ✅ | chip → Karachi; search → Multan; location (Karachi coords) → Aaj ki dhulai \| Karachi \| — Shehar badlo \| Aaj · 9 weather calls in this test |
| C2 | Geolocation denied: friendly message, no error | ✅ | Location ki ijazat nahi mili — neeche se shehar chun lo. |
| D1 | Demo mode: no internet → every page renders with "Demo data" | ✅ | landing: 475 words · today: 341 words · week: 166 words · pakistan: 204 words · science: 308 words |
| D2 | Network budget + cache: ≤ 3 calls per visit, 0 on a quick return | ✅ | landing → today → pakistan → week: 3 calls; reload within 30 min: 0 calls |
| D3 | Offline: after one visit the app reopens with no internet | ✅ | offline reload h1: Aaj ki dhulai · replay works · week: "Is hafte" · pakistan: "Pakistan ki Chhat" · science: "Yeh kaise kaam karta hai?" · khel: "Kapre bachao 🧺" (4 levels) |
| D4 | Resilience: if the Replay file fails to load, the rest of Today still works | ✅ | Replay hidden (0), fabrics 4, share button ok — no blank page |
| A1 | Footer attribution, bottom nav, no overflow, tap targets ≥ 44px | ✅ | footer: Weather data by Open-Meteo.com (CC BY 4.0) · bottom nav: Aaj · Hafta · Pakistan · Kaise? all work · no sideways scroll on 6 pages × 320/360/414 · all tap targets on Today ≥ 44px |
| R1 | Real Open-Meteo (no fixtures): Lahore loads; if the API is busy (429) it falls back to demo with a badge | ✅ | demo badge: yes (API busy/rate-limited → fallback worked); 9/10 |

## Console errors during the run

- `TypeError: Failed to fetch dynamically imported module: https://chhat-kappa.vercel.app/assets/ReplayScene-DJprfXTs.js`

D4 blocks the Replay file on purpose, so that error is expected.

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
