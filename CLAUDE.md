# Chhat — "Mausam nahi, ghar ke faisle."

> This file is the single source of truth for the project. Read it fully before
> every task. If a task conflicts with this file, follow this file and say so.

---

## 0. Context (why this exists)

- **Event:** Banao Express (banao.pk/express) — 72-hour solo micro-app buildathon.
  Build window ends **Sunday 20 Dec 2026, 10:00 PM PKT**. Target: submit by **8:00 PM**.
- **Rule that kills apps:** it must open from a public link. "Works on my machine" doesn't count.
- **Builder:** one student, solo, zero budget. Every tool and API must be free.
- **Judges** (Banao team) open and use every app, score out of 100, top apps go to a second round:

| Criterion | Points | What judges ask | How Chhat answers it (see sections) |
|---|---|---|---|
| Execution | 30 | How well built, how much of the idea actually works | Real data, tested engine, demo mode, never a blank screen (§5, §6, §11) |
| Problem & market | 20 | Real problem a lot of people have | Every Pakistani home dries clothes on the roof; daily decision (§1, §9) |
| Originality | 20 | New, or clearly better than what exists | UK has laundry forecasts; Pakistan has none. Deadline planner + personas are new (§1, §3) |
| Design | 20 | How it looks and feels | Warm rooftop look, animations, share cards, Urdu-friendly (§7) |
| Potential | 10 | Could it grow much bigger? | Same engine → farmers drying crops, laundries; national map (§10) |

**Banao's taste (from past events):** judges rewarded real data + simulation/replay + one big number + polish + no sign-up (Imaginathon winners PaaniPulse, RAIN//GRID). The community loves deadpan desi humour and absurd-but-serious execution (Build Weekend winners). Chhat must be **scientifically serious and funny at the same time.**

---

## 1. Product in one paragraph

Weather apps say "18°C, fog". Pakistani homes actually need answers to: **When should I hang the washing? When must I bring it in? Will my kid's uniform be dry by tomorrow 8 AM? Which day this week should the razai get sun? Should I open the windows in this smog?** Chhat turns free weather + air-quality forecasts into these household decisions every morning, in Roman Urdu, in the voice of Ammi, a PTV anchor, or a Gen Z cousin — and makes a shareable card for WhatsApp.

**Evidence for judges (use on Landing/Science pages):**
- UK Met Office research (Oct 2025): the most popular reason people check the forecast is to decide whether to hang out the washing.
  https://www.metoffice.gov.uk/about-us/news-and-media/media-centre/weather-and-climate-news/2025/laundry-and-outfit-planning-among-the-leading-motivations-behind-checking-the-forecast-research-reveals
- UK forecasters (Netweather/Brabantia, MetDesk) publish laundry drying indexes; New Zealand's MetService calls Penman-Monteith the best model for drying: https://blog.metservice.com/node/1165
- Pakistan: no equivalent tool found.

**Tagline:** "Mausam nahi, ghar ke faisle."
**Sub-tagline:** "Kapray kab daalo, kab utaaro, razai kab dhoop mein rakho, smog mein khidki kab kholo — har subah, tumhare shehar ke liye."

---

## 2. Hard rules (never break)

1. **Zero cost.** Only free, keyless APIs: Open-Meteo Forecast, Air Quality, Geocoding. No backend, no database, no paid services, no analytics, no login.
2. **Never a blank screen.** Ship **DEMO MODE** with bundled Lahore JSON. Any API error/timeout → demo data + visible "Demo data" badge.
3. **Cache** API responses in localStorage (30 min single city, 60 min the 20-city map). A normal visit makes ≤ 3 network calls.
4. **Privacy:** location stays in localStorage only. No tracking.
5. **Attribution:** footer "Weather data by Open-Meteo.com (CC BY 4.0)" with link.
6. **Mobile-first:** Android Chrome first, iPhone Safari second. Perfect at 360px width.
7. **Language:** Roman Urdu default, English toggle. All strings via i18n.
8. **Honesty:** drying times are "andaza" (estimates). Never claim certainty. No medical advice in air-quality text.
9. **Logic is pure + tested.** All science/scoring in `src/lib/*` as pure functions with vitest tests.
10. **Every task ends with:** `npm run build` and `npm test` passing, plus a short summary of what changed and how to test it by hand.

---

## 3. Features (priority order) with acceptance criteria

Priority: **P0 = must ship**, **P1 = should ship**, **P2 = only if time**.

### P0-1. Aaj ka Dhulai card (`#today`)
- Dhulai score **0–10** in a big animated ring.
- Persona headline (see §8), e.g. "Kapray abhi daal do, warna shaam ko geelay hi pehnoge!"
- "**Daalo:** 11:00 · **Utaaro:** 3:30 se pehle".
- Per-fabric rows with icon: halke (lawn/cotton), mota (thick kameez/towel), jeans, kambal (blanket wash) → "~2 ghante · 1:10 tak" or "Aaj nahi sookhega".
- Hour strip 07:00–19:00: bar per hour for drying rate + icon (sun/fog/rain/night), best window highlighted.
- "Kyun?" reason chips (dhoop tez, hawa achhi, nami zyada, dhund, baarish ka khatra).
- Last updated time + Refresh button.
- ✅ Done when: works for any of 20 cities + geolocation; falls back to demo with badge; numbers match `drying.js` tests.

### P0-2. "Kab tak chahiye?" — deadline planner
- Inputs: item preset (halke / mota / jeans / kambal / "School uniform" = mota / "Shaadi ka jora" = mota + "naazuk kapra, saaye mein sukhao" note) and deadline (chips: "Aaj shaam 6", "Kal subah 8", "Parson", or date-time picker).
- Output (persona voice): "Aaj **11:30 tak** dho kar daal do — **3:15** tak sookh jayega." Shows latest safe start and earliest good start.
- Impossible case: "Dhoop se nahi hoga 😬 — andar pankhe ke neeche sukhao ya istri ka plan banao."
- ✅ Done when: deadline tests in §5.4 pass and UI handles past deadlines gracefully.

### P0-3. Personas — Ammi / PTV Anchor / Gen Z
- 3 emoji chips in header: 👩‍👧 Ammi (default), 📺 Anchor, 😎 Gen Z. Saved in localStorage.
- Every user-facing message key has 2–3 variants per persona, chosen deterministically by date (changes daily, stable within a day).
- ✅ Done when: switching persona changes every headline/alert instantly; no persona text is mean, sexist, or about religion/body.

### P0-4. Share — image card + text forward
- **Image:** 1080×1920 (9:16) card for WhatsApp Status: city, date, score, headline, daalo/utaaro, razai day, khidki verdict, one fun line, clothesline art, footer "chhat — ghar ka mausam" + URL. Export PNG (html-to-image). Use Web Share API with file if available, else download + hint "WhatsApp Status par lagao".
- **Text forward** ("Family group ke liye copy karo") — copies:
  ```
  🧺 Chhat · Lahore · 20 Dec
  Dhulai: 8/10 ☀️ 11 baje daalo, 3:30 tak utaaro
  🛏️ Razai ka din: Mangal
  🌫️ Khidki: 1–2 baje kholo
  😋 Pakoray: aaj nahi
  Ammi kehti hain: abhi daal do!
  chhat.vercel.app
  ```
- ✅ Done when: works on Android Chrome (share sheet) and iPhone Safari (download fallback); fonts render in the image.

### P0-5. Demo mode + city picker
- "Meri location" (geolocation) + search (Open-Meteo geocoding, prefer PK) + quick chips for 20 cities.
- First visit without permission → Lahore demo with prompt "Apna shehar chuno".
- ✅ Done when: with network blocked in DevTools, every page still renders with demo data and badge.

### P1-1. Hafta (`#week`) + Razai ka din
- 7-day list: daily dhulai score, rain warning, min/max temp.
- **Razai ka din** (sun-airing, not washing): best day by hours of strong sun + low humidity + no rain → 👑 crown + reason.

### P1-2. Khidki (air quality) card
- From hourly `us_aqi` / `pm2_5`: best 1–2 consecutive daytime hours (lowest AQI, tie-break higher wind).
- Verdict by US AQI: ≤100 "Khidki kholo"; 101–150 "Sirf thori der kholo"; >150 "Aaj band hi rakho — sab se kam bura waqt 2–3 baje". One neutral note: "Smog mein subah aur raat aksar sab se kharab hoti hai." No health advice.

### P1-3. Dupatta alert (wind)
- If any daytime `wind_gusts_10m` ≥ 35 km/h: "Aaj hawa tez hai — dupatta padosi ki chhat par ja sakta hai. Clip lagao 📎".

### P1-4. "Pakistan ki Chhat" (`#pakistan`) — national map
- 20 cities fetched in as few calls as possible (Open-Meteo accepts comma-separated lat/lon lists — verify). Cache 60 min.
- Inline SVG Pakistan outline + city dots coloured by score; ranked list: "Aaj ki chhat ka champion: Karachi 9/10 🏆" and last place "Lahore 3/10 — aaj dhund jeet gayi 😭".
- **Big number (landing + map):** "Aaj Pakistan ke 20 bade shehron mein lagbhag **X crore** logon ke liye dhulai ka din hai" = sum of populations of cities with score ≥ 6. Populations from Pakistan Census 2023 (PBS) with source link in `cities.json`; if unsure, mark approximate.
- Share card of the ranking.

### P1-5. "Kya sookh gaya?" — feedback loop + accuracy
- "Maine kapray daal diye" button per fabric → store `{fabric, start, predictedFinish, city}`.
- After predicted finish, on next open: "Kurta sookh gaya?" [Haan] [Abhi geela hai] [Pehle hi sookh gaya].
- Per-device multiplier per fabric, bounded 0.6–1.6, step ±8%, used by `simulateDrying`.
- Show "Tumhari chhat par Chhat ki accuracy: 84% (12 me se 10 sahi)" after ≥3 answers. Persona reply on "geela": "Hum sharminda hain 🙇 Agli baar behtar andaza."

### P1-6. Dhoop & fun indexes
- Dhoop sekhne ka waqt: daytime, no rain, high radiation, 12–28 °C → "11:30–1:30".
- One-liners 0–10: Pakoray index (rain + cool = high), Razai se nikalne ka index (cold morning = high), Chai index. Kind, light humour.

### P2-1. Din ka Replay (wow animation)
- SVG rooftop + clothesline with kurta, jeans, kambal. Slider 08:00–18:00 + autoplay. Items go from wet (darker, dripping) to dry by cumulative drying fraction. Fog/sun/rain overlays. Banner "🏁 Pehle sookha: Kurta 1:40". 60fps on mid Android, respects reduced motion.

### P2-2. PWA install + offline shell
- vite-plugin-pwa, name "Chhat", sun-over-clothesline icon; offline shows last cached forecast with "Purana data".

### Pages
- `#landing` (judges' first screen), `#today` (default for returning users), `#week`, `#pakistan`, `#science`.
- Bottom nav (mobile): Aaj · Hafta · Pakistan · Kaise?

---

## 4. Data — Open-Meteo (free, no key)

> Verify exact parameter names in the official docs before coding (https://open-meteo.com/en/docs, /en/docs/air-quality-api, /en/docs/geocoding-api). Use the real names if any differ.

**Forecast** `https://api.open-meteo.com/v1/forecast`
- `latitude, longitude, timezone=auto, forecast_days=7`
- hourly: `temperature_2m, relative_humidity_2m, wind_speed_10m, wind_gusts_10m, precipitation_probability, precipitation, cloud_cover, shortwave_radiation, vapour_pressure_deficit, et0_fao_evapotranspiration, is_day`
- daily: `sunrise, sunset, precipitation_probability_max, temperature_2m_max, temperature_2m_min`
- Multi-city: comma-separated lists of latitudes/longitudes → array response.

**Air quality** `https://air-quality-api.open-meteo.com/v1/air-quality`
- hourly: `pm2_5, us_aqi`, `timezone=auto`, `forecast_days=5`

**Geocoding** `https://geocoding-api.open-meteo.com/v1/search?name=...&count=5`

**Normalized shapes (`src/lib/api.js`):**
```js
Forecast = {
  isDemo, fetchedAt, location: { name, lat, lon, timezone },
  hours: [{ time, temp, rh, wind, gust, rainProb, rain, cloud, radiation, vpd, et0, isDay }],
  days:  [{ date, sunrise, sunset, rainProbMax, tMax, tMin }]
}
AirQuality = { isDemo, hours: [{ time, pm25, aqi }] }
```
- 8 s timeout; on any failure return demo JSON with `isDemo: true`.
- `src/data/demo-lahore-forecast.json`, `demo-lahore-aqi.json`: real snapshot for Lahore (31.5204, 74.3587) if fetchable, else realistic December values (foggy mornings, sun 11–3, humid evenings, high PM2.5).
- `src/data/cities.json`: 20 cities `{ name, nameUr, lat, lon, population, populationSource }` — Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar, Quetta, Hyderabad, Sialkot, Gujranwala, Bahawalpur, Sargodha, Sukkur, Abbottabad, Mardan, Gujrat, Sahiwal, Larkana, Muzaffarabad.

---

## 5. The science engine (`src/lib/drying.js`) — explain this to judges

**Idea:** wet cloth on a line dries like a wet surface evaporating. FAO-56 **Penman-Monteith reference evapotranspiration (ET0, mm/hour)** already combines sun (radiation), air dryness (vapour pressure deficit), wind and temperature. We use ET0 as the base drying rate, then apply real-life rooftop corrections. Comment this in the code in plain English.

### 5.1 `hourlyDryingRate(hour, fabricMultiplier = 1)` → `{ rate, reasons[] }`
```
if rainProb >= 50 or rain > 0.1      → rate 0, reason "baarish ka khatra"
base = et0 (mm/h)
if et0 missing: base = 0.02 * vpd_kPa * (1 + 0.15 * wind_ms) + 0.00055 * radiation_Wm2
  (coefficients fitted to real Open-Meteo ET0, Lahore Dec 2026; the first
   draft 0.6 / 0.0015 was ~5x too large)
penalties (multiply):
  night (isDay = 0)                   × 0.35   reason "raat"
  rh >= 90                            × 0.20   reason "nami bohot zyada"
  fog-like: rh>=85 & wind<5km/h & radiation<100  × 0.30  reason "dhund"
positive reasons for chips: radiation>400 "dhoop tez", wind 8–30 km/h "hawa achhi"
```
(Convert wind km/h → m/s by /3.6.)

**Timing:** Open-Meteo hourly ET0 / radiation / rain describe the *preceding* hour
(the 13:00 row = 12:00–13:00; verified: sunset 17:02 but the 17:00 row has sun).
The engine treats every row as the interval [time − 1 h, time).

### 5.2 Fabrics (top-of-file constants, mm-equivalent water to evaporate)
```
halke 0.62 | mota 0.80 | jeans 1.00 | kambal 2.00   (calibrated, Prompt 2)
```
Calibrated on real Lahore data (19 Dec 2026, hung 11:00): halke 2.3 h, mota 3.1 h, jeans 4.7 h, kambal finishes next day. Re-tune with the Sunday rooftop test. Effective requirement = constant × device multiplier (§3 P1-5).

### 5.3 Functions
- `simulateDrying(hours, startTime, fabric, multipliers)` → `{ finishTime | null, hoursNeeded, interruptedByRain }` by accumulating hourly rates (partial hours interpolated).
- `dayLaundryReport(hours, dateISO, multipliers)` →
  - candidate starts every hour 08:00–15:00; **bestWindow** = start minimising "mota" drying time without rain; end = its finish.
  - **score 0–10** = `clamp(round(10 * D / 1.6), 0, 10)` where D = sum of rates 09:00–17:00 (tunable `D_GOOD = 1.6`). If rain expected between 10:00–16:00 → cap score at 2.
  - **bringInBy** = earlier of (sunset − 30 min) or first hour after 12:00 with rh ≥ 80 or rain.
  - **perFabric** finish times if hung at bestWindow.start.
  - **band**: high (≥7), mid (4–6), low (1–3), none (0) → drives persona headline key.
- `weekRazaiDay(hours, days)` → best day for sun-airing: count hours with radiation > 350, rh < 70, no rain; return date + reason.

### 5.4 Deadline (`src/lib/deadline.js`)
- `planForDeadline(hours, fabric, deadline, now, multipliers)` → `{ latestStart, earliestStart, finishAt, possible, message key }`. Search start times from now (rounded up to next 30 min) during daylight; latest start that still finishes before deadline.

### 5.5 Other pure modules
- `windows.js`: `bestVentilationHours(aqiHours, weatherHours, date)`, `bestSunHours(weatherHours, date)`, `windAlert(hours, date)` (gust ≥ 35 km/h daytime).
- `fun.js`: `pakorayIndex(day)`, `razaiSeNikalnaIndex(morningHours)`, `chaiIndex(day)` → 0–10.
- `feedback.js`: store attempts, update multipliers (bounded 0.6–1.6, ±8%), compute accuracy.
- `national.js`: scores for 20 cities + `peopleWithGoodDhulai(cities, threshold=6)`.

### 5.6 Required tests (vitest, synthetic hour arrays)
drying: sunny dry day; foggy morning then sun; rainy afternoon (score ≤ 2); humid all day; night-only; missing et0 fallback; kambal slower than jeans slower than mota slower than halke; more wind never slower; bringInBy before sunset; score monotonic with ET0.
deadline: met on sunny day; deadline before any daylight → impossible; rain blocks afternoon; kambal needs two days.
windows: AQI bands; tie-break on wind; gust threshold.
feedback: multiplier bounds; accuracy math.

---

## 6. Architecture

- **Stack:** Vite + React (JavaScript) + Tailwind CSS; vitest; html-to-image; vite-plugin-pwa (P2).
- **No router library:** hash navigation (`#landing #today #week #pakistan #science`).
- **State:** React context for location, persona, language, data. localStorage for prefs, cache, feedback.
```
src/
  App.jsx  main.jsx  index.css
  pages/       Landing.jsx Today.jsx Week.jsx Pakistan.jsx Science.jsx
  components/  ScoreRing.jsx HourStrip.jsx FabricRow.jsx DeadlinePlanner.jsx
               PersonaSwitch.jsx CityPicker.jsx DemoBadge.jsx ShareCard.jsx
               TextForward.jsx AlertCard.jsx PakistanMap.jsx ReplayScene.jsx
               FeedbackPrompt.jsx Footer.jsx BottomNav.jsx
  lib/         api.js cache.js drying.js deadline.js windows.js fun.js
               feedback.js national.js personas.js i18n.js time.js share.js
  data/        demo-lahore-forecast.json demo-lahore-aqi.json cities.json
               demo-national.json
tests/         drying.test.js deadline.test.js windows.test.js feedback.test.js
```
- Times: always use the API's local timezone (`timezone=auto`); Pakistan has no DST. Keep a small `time.js` for formatting "3:30" style (12-hour, no seconds).

---

## 7. Design system (Design = 20 points) — "Dhoop & Neel"

> Refined after studying designade's Pakistani food-brand work (Cakes & Bakes,
> Sugreve, Snap, Fuse, Yay). Their shared language: **one bold hero colour +
> warm cream paper + one small pop accent**, chunky display type next to clean
> body text, sticker/starburst shapes, playful Roman Urdu-English copy.
> Tokens live in `src/index.css` (`@theme`). Use tokens, never raw hex in JSX.

- **Mood:** a sunny winter rooftop. Warm, playful, bold, clean. Not a generic weather app.
- **Colours:**
  | Token | Hex | Use |
  |---|---|---|
  | `neel` | `#1D2FD0` | hero blue: primary buttons, wordmark, big moments (rooftop water tank / winter sky) |
  | `neel-deep` | `#0E1A6B` | pressed state, shadow under blue buttons |
  | `neel-soft` | `#E4E8FF` | tinted chips/tiles |
  | `ink` / `ink-soft` | `#141938` / `#4B5170` | text (16:1 / 7:1 on cream) |
  | `dhoop` / `dhoop-soft` | `#FFB81C` / `#FFE7A8` | sun accent, active nav pill, marker highlight |
  | `cream` / `paper` | `#FFF4E2` / `#FFFBF3` | page / cards |
  | `sky` | `#CFE2FF` | top of background gradient |
  | `blush` | `#FFDCC9` | warm secondary surface |
  | `sabz` (`sabz-ink`) | `#12A05E` (`#0A6E40`) | score good (fill / text) |
  | `narangi` (`narangi-ink`) | `#F07D1A` (`#A24A00`) | score mid |
  | `dhund` | `#A3AAC0` | score poor / fog |
  | `mirch` (`mirch-ink`) | `#E2412B` (`#B12A17`) | alerts |
  Status fills are not text colours: use the `*-ink` variant for text.
- **Type:** Bricolage Grotesque Variable (display + body, weights 400–800, tight tracking on big headings) and **Shrikhand** for the "Chhat" wordmark only. Both self-hosted via @fontsource (latin subsets) so offline and share images work. Big numbers (score 64–80px) in Bricolage 800.
- **Motif:** inline SVG clothesline in the header: kurta, jeans, dupatta swing like pendulums from their pegs with an occasional gust; sun rays turn slowly; clouds drift. Starburst sticker ("Pakistan mein pehli dafa") and yellow marker highlight on key words.
- **Hero = rooftop sky (Design pass 2):** the Today hero is a full neel panel. The score is the **Dhoop-meter**: a sun disc with the number in Shrikhand and 10 rays, one lit per point; lit rays switch on one by one on load (the page's single orchestrated moment). Neel panels end in a **jaali munder** (rooftop parapet with a lattice of dhoop diamonds), reused on the Pakistan big number. Spend boldness only there.
- **Labels:** sentence case, no tracked ALL-CAPS eyebrows. Secondary info (khidki, dhoop/mood) uses `card-quiet` (no shadow) so the main cards lead.
- **Cards:** 24px radius, paper background, hairline border + soft shadow, generous padding; one idea per card. Icon tiles are 48px rounded squares in neel/dhoop/blush.
- **Buttons:** pill, ≥52px tall, tactile: a solid offset shadow they sink into on press (`btn btn-primary`, `btn btn-ghost`).
- **Bottom nav:** floating dark ink bar; a dhoop pill slides behind the active tab with a slight spring.
- **Icons:** simple inline SVGs, 2–2.2px round strokes (shirt, kameez, jeans, blanket, sun, fog, rain, window, wind/dupatta, pakora).
- **Motion:** tokens `--ease-out` (settle), `--ease-spring` (tiny overshoot), `--dur-fast` 160 ms, `--dur-ui` 280 ms, `--dur-enter` 380 ms. UI motion < 400 ms; only ambient loops (clothes, sun, clouds) are long and slow. Page content rises in with a 50 ms stagger. Animate only transform/opacity. Everything stops under `prefers-reduced-motion`.
- **Accessibility:** contrast ≥ 4.5:1 for text, labels on inputs, visible dhoop focus ring, tap targets ≥ 44px.
- **Empty/error states** are friendly and in persona voice; never raw errors.

---

## 8. Copy & personas (`src/lib/personas.js`)

Message keys (each needs 2–3 variants × 3 personas, Roman Urdu; English versions in i18n):
`headline.high | headline.mid | headline.low | headline.none | bringIn | razaiDay | khidki.open | khidki.short | khidki.closed | wind | rain | deadline.ok | deadline.impossible | feedback.wet | pakoray.high | pakoray.low`

Tone examples:
- 👩‍👧 **Ammi** — caring-scolding: "Kapray abhi daal do, warna shaam ko geelay hi pehnoge!" · "Razai bhi uthao, kab se keh rahi hoon!" · "Aaj andar hi sukhao, baadal dekh rahe ho?"
- 📺 **PTV Anchor** — formal: "Naazireen, aaj dhulai ka imkaan nihayat roshan hai." · "Mausmiyat ke mutabiq dopahar mein baarish mutawaqqe hai."
- 😎 **Gen Z** — playful: "Bestie, aaj ka drying arc lowkey iconic hai ☀️" · "Fog said: not today 💀"

Rules: kind humour only; no insults, no body/religion jokes, no stereotypes beyond the loving Ammi tone.

---

## 9. Landing page (`#landing`) — first screen judges see

1. Header clothesline animation + "Chhat".
2. H1: **"Mausam nahi, ghar ke faisle."** Sub: the sub-tagline (§1).
3. Live big number: "Aaj Pakistan ke 20 bade shehron mein lagbhag **X crore** logon ke liye dhulai ka din hai ☀️".
4. Buttons: **"Aaj ka card dekho"** → `#today` · secondary **"Lahore demo"** (forces demo).
5. Three feature cards: Dhulai score · Kab tak chahiye? · Khidki & smog.
6. "Kyun?" strip with sources: Met Office laundry research; UK drying indexes; "Pakistan mein pehli dafa".
7. "Aaj ghar ki chhat, kal kisaan ka khet." (Potential line).
8. Footer: Open-Meteo attribution · privacy line (Banao/GitHub line removed on request, 20 Dec).

## 9b. Science page (`#science`) — "Yeh kaise kaam karta hai?"
- Plain-language ET0 / VPD / wind / fog / rain rules + fabric constants table.
- Links: MetService Penman-Monteith blog; Open-Meteo; Met Office research.
- **"Hum ne khud test kiya"** table (filled by the builder on Sunday): date · city · fabric · app estimate · actual.
- "Tumhari chhat par accuracy" (from feedback loop).
- **Imaandari se:** estimates, not guarantees; AQI is a model forecast; razai day is about sun-airing.

---

## 10. Potential (pitch, not to build)
Same engine → **Fasal Sukhao** (farmers sun-drying chillies, dates, grain: when to spread, when to cover), laundries/dhobi businesses, hotels. National map shows the platform already scales to all cities. Daily share card = organic growth loop.

---

## 11. Quality bar (Execution = 30 points)
- Never a blank screen; demo fallback everywhere.
- No console errors; build has no warnings you can fix.
- All `src/lib` tests green.
- Loads fast on mid Android: no heavy libraries, images optimised, lazy-load P2 replay.
- Works in incognito, on a second phone, with geolocation denied, and offline (demo/cached).

## 12. Cut list (if behind schedule, cut in this order)
P2 Replay → P2 PWA → fun indexes → Dhoop card → Pakistan map share card → Week page.
**Never cut:** Dhulai card, deadline planner, personas, image + text share, demo mode, landing.

## 13. Definition of done (submission)
- [ ] Public Vercel URL opens in incognito and on another phone without login
- [ ] Demo mode works with network blocked
- [ ] Share image + text forward work on Android and iPhone
- [ ] Science page has the real rooftop test table filled
- [ ] Footer attribution present
- [ ] Submitted on the Banao dashboard **before 8:00 PM Sunday**
- [ ] Daily vlog clips posted (Pics or it didn't happen)

**Submission description:**
> **Chhat — ghar ka mausam.** Mausam nahi, ghar ke faisle: kapray kab daalo aur kab utaaro, kal ka jora aaj kab dhona hai, razai kis din dhoop mein rakho, smog mein khidki kab kholo — Ammi ki awaaz mein. FAO-56 Penman-Monteith science par mabni, free, bina login. UK mein laundry forecast aam hai; Pakistan mein pehli dafa.
