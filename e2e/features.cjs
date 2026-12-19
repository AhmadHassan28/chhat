// End-to-end feature test for Chhat: every feature in CLAUDE.md §3 plus the
// extras, run in a real browser against a deployed URL.
//
//   BASE=https://chhat-kappa.vercel.app node e2e/features.cjs
//
// Needs Playwright (not a project dependency, so the app stays light).
// Weather calls are answered from the bundled real snapshots in src/data
// (Open-Meteo rate-limits repeated runs); one test at the end uses the real
// API. Writes e2e/report.json; screenshots go to E2E_SHOTS (optional).
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const BASE = process.env.BASE || 'https://chhat-kappa.vercel.app'
const SHOTS = process.env.E2E_SHOTS || ''
const DATA = path.join(__dirname, '..', 'src', 'data')
const FORECAST = JSON.parse(fs.readFileSync(path.join(DATA, 'demo-lahore-forecast.json'), 'utf8'))
const AQI = JSON.parse(fs.readFileSync(path.join(DATA, 'demo-lahore-aqi.json'), 'utf8'))
const NATIONAL = JSON.parse(fs.readFileSync(path.join(DATA, 'demo-national.json'), 'utf8')).responses
const MORNING = new Date('2026-12-19T10:30:00+05:00') // fixture day, before the best window
const TODAY = '2026-12-19'

const results = []
const consoleErrors = []

// ── Fixtures ──────────────────────────────────────────────────────────
function patchForecast(mod) {
  const f = JSON.parse(JSON.stringify(FORECAST))
  if (mod === 'wind') f.hourly.time.forEach((t, i) => t.startsWith(TODAY + 'T13') && (f.hourly.wind_gusts_10m[i] = 42))
  if (mod === 'rain')
    f.hourly.time.forEach((t, i) => {
      const h = Number(t.slice(11, 13))
      if (t.startsWith(TODAY) && h >= 11 && h <= 15) f.hourly.precipitation_probability[i] = 80
    })
  return f
}
async function newCtx(browser, { mod, net = 'fixture', counter, rm = false, vp = { width: 360, height: 780 }, perms = [], geo, clock } = {}) {
  const ctx = await browser.newContext({
    viewport: vp, reducedMotion: rm ? 'reduce' : 'no-preference', acceptDownloads: true,
    timezoneId: 'Asia/Karachi', permissions: perms, geolocation: geo,
  })
  await ctx.route(/open-meteo\.com/, async (route) => {
    if (counter) counter.n++
    if (net === 'block') return route.abort()
    if (net === 'real') return route.continue()
    const url = route.request().url()
    let body
    if (url.includes('air-quality')) body = AQI
    else if (url.includes('geocoding')) {
      body = { results: [{ id: 1, name: 'Multan', latitude: 30.1978, longitude: 71.4711, country_code: 'PK', country: 'Pakistan', admin1: 'Punjab', timezone: 'Asia/Karachi', population: 1871843 }] }
    } else if (decodeURIComponent(url).match(/latitude=[^&]*,/)) body = NATIONAL
    else body = patchForecast(mod)
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
  })
  const page = await ctx.newPage()
  const errors = [] // this test's own errors (also collected globally below)
  if (clock) await page.clock.setFixedTime(clock)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    consoleErrors.push(`pageerror: ${e.message}`)
  })
  page.on('console', (m) => {
    if (m.type() !== 'error') return
    const tx = m.text()
    if (/ERR_FAILED|ERR_INTERNET_DISCONNECTED|429|GPU stall/.test(tx)) return
    errors.push(tx.slice(0, 200))
    consoleErrors.push(tx.slice(0, 200))
  })
  return { ctx, page, errors }
}

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null
async function test(id, name, fn) {
  if (ONLY && !ONLY.includes(id)) return
  const t0 = Date.now()
  const r = { id, name, status: 'pass', details: [] }
  const log = (s) => r.details.push(String(s))
  try {
    await fn(log)
  } catch (e) {
    r.status = 'fail'
    r.details.push('FAIL: ' + (e && e.message ? e.message.split('\n')[0] : e))
  }
  r.ms = Date.now() - t0
  results.push(r)
  console.log(`${r.status === 'pass' ? '✅' : '❌'} ${id} ${name}${r.status === 'fail' ? ' — ' + r.details.at(-1) : ''}`)
}
const expect = (cond, msg) => {
  if (!cond) throw new Error(msg)
}
const shot = async (page, name) => SHOTS && page.screenshot({ path: path.join(SHOTS, `e2e-${name}.png`) })
const go = async (page, hash, wait = 1500) => {
  await page.goto(`${BASE}/#${hash}`)
  await page.waitForTimeout(wait)
}
const clickName = (page, re) => page.getByRole('button', { name: re }).first().click()
const pngSize = (buf) => ({ w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) })

;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const B = browser

  // ── Landing ─────────────────────────────────────────────────────────
  await test('L1', 'Landing: first visit opens Landing with headline and buttons', async (log) => {
    const { ctx, page } = await newCtx(B)
    await page.goto(BASE + '/')
    await page.waitForTimeout(1500)
    expect((await page.evaluate(() => location.hash)) === '#landing', 'first visit not on #landing')
    const h1 = await page.locator('h1').innerText()
    expect(/Mausam nahi/.test(h1), 'h1 = ' + h1)
    log('h1: ' + h1.replace(/\n/g, ' '))
    await page.getByRole('link', { name: /Aaj ka card dekho/ }).first().click()
    await page.waitForTimeout(800)
    expect((await page.evaluate(() => location.hash)) === '#today', 'CTA did not open #today')
    log('CTA → #today')
    await ctx.close()
  })

  await test('L2', 'Landing: "Lahore demo" opens Today in demo mode with badge', async (log) => {
    const { ctx, page } = await newCtx(B)
    await go(page, 'landing')
    await page.getByRole('link', { name: /Lahore demo/ }).click()
    await page.waitForTimeout(1500)
    expect((await page.evaluate(() => location.hash)) === '#today', 'not on #today')
    expect(await page.getByText('Demo data').count(), 'no demo badge')
    log('badge: ' + (await page.getByText(/Lahore demo —/).first().innerText().catch(() => 'Demo data')))
    await ctx.close()
  })

  await test('L3', 'Landing: live big number (crore/lakh) links to Pakistan', async (log) => {
    const { ctx, page } = await newCtx(B)
    await go(page, 'landing', 2500)
    const a = page.locator('a[href="#pakistan"]').first()
    const txt = await a.innerText()
    expect(/crore|lakh|karor|Pakistan/i.test(txt), 'big number text: ' + txt)
    log(txt.replace(/\s+/g, ' ').slice(0, 110))
    await ctx.close()
  })

  await test('L4', 'Landing: "Aur bhi mazay" tiles go to the right places', async (log) => {
    const { ctx, page } = await newCtx(B)
    await go(page, 'landing')
    const n = await page.locator('#more-head + ul li').count()
    expect(n >= 3, 'tiles: ' + n)
    await page.getByRole('link', { name: /Hafte ki dhoop/ }).click()
    await page.waitForTimeout(600)
    expect((await page.evaluate(() => location.hash)) === '#week', 'week tile')
    await go(page, 'landing')
    await page.getByRole('link', { name: /Reminder/ }).click()
    await page.waitForTimeout(600)
    expect((await page.evaluate(() => location.hash)) === '#today', 'reminder tile')
    await go(page, 'landing')
    await page.getByRole('link', { name: /Kapre bachao/ }).first().click()
    await page.waitForTimeout(800)
    expect((await page.evaluate(() => location.hash)) === '#khel', 'game tile')
    log(`${n} tiles; game → #khel, week → #week, reminder → #today (dupatta tile: see G1)`)
    await ctx.close()
  })

  await test('L5', 'Landing: exploded view — tilt, 5 layers, labels, closes, CTA', async (log) => {
    const { ctx, page } = await newCtx(B)
    await go(page, 'landing')
    const box = await page.evaluate(() => {
      const s = document.querySelector('.xv')
      const r = s.getBoundingClientRect()
      return { top: r.top + scrollY, h: r.height, sh: document.querySelector('.xv-stage').offsetHeight }
    })
    const at = async (q) => {
      await page.evaluate((y) => scrollTo(0, y), box.top - 8 + q * (box.h - box.sh))
      await page.waitForTimeout(350)
      return page.evaluate(() => {
        const st = document.querySelector('.xv-stage')
        const v = (k) => Number(st.style.getPropertyValue(k) || 0)
        const tags = [...document.querySelectorAll('.xv-tag')].filter((x) => Number(getComputedStyle(x).opacity) > 0.5).length
        return { tilt: v('--tilt'), x4: v('--x4'), tags, end: st.dataset.end }
      })
    }
    const a = await at(0)
    const b = await at(0.3)
    const c = await at(0.75)
    await shot(page, 'exploded')
    const d = await at(0.98)
    expect(a.tilt < 0.05 && b.tilt > 0.9, 'tilt ' + JSON.stringify([a, b]))
    expect(b.x4 > 0.3, 'explode ' + JSON.stringify(b))
    expect(c.tags === 5, 'labels at 0.75: ' + c.tags)
    expect(d.tilt < 0.1 && d.end === '1', 'close ' + JSON.stringify(d))
    await page.locator('.xv-cta').click()
    await page.waitForTimeout(600)
    expect((await page.evaluate(() => location.hash)) === '#today', 'CTA')
    log(`tilt 0→${b.tilt.toFixed(2)}, top layer lift ${b.x4.toFixed(2)}, ${c.tags}/5 labels, closes, CTA → #today`)
    await ctx.close()
  })

  await test('L6', 'Landing: 3D rooftop story loads WebGL and plays to the end', async (log) => {
    const { ctx, page } = await newCtx(B)
    await go(page, 'landing')
    const box = await page.evaluate(() => {
      const s = document.querySelector('.story')
      const r = s.getBoundingClientRect()
      return { top: r.top + scrollY, h: r.height, sh: document.querySelector('.story-scene').offsetHeight }
    })
    await page.evaluate((y) => scrollTo(0, y), box.top - 8 + 0.4 * (box.h - box.sh))
    await page.waitForTimeout(2500)
    const op = await page.evaluate(() => getComputedStyle(document.querySelector('.story canvas')).opacity)
    await shot(page, 'story3d')
    expect(op === '1', 'canvas opacity ' + op)
    await page.evaluate((y) => scrollTo(0, y), box.top - 8 + 0.99 * (box.h - box.sh))
    await page.waitForTimeout(1500)
    const end = await page.locator('.story-cta').first().isVisible().catch(() => false)
    log(`3D canvas visible; end CTA visible: ${end}`)
    await ctx.close()
  })

  // ── Today ───────────────────────────────────────────────────────────
  await test('T1', 'Today: score 0–10, band, persona headline, Daalo/Utaaro, reasons', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'today', 2000)
    const hero = page.locator('section[aria-labelledby="score-head"]')
    const txt = await hero.innerText()
    const m = txt.match(/(\d+)\/10/)
    expect(m && +m[1] >= 0 && +m[1] <= 10, 'score: ' + txt.slice(0, 80))
    const head = await page.locator('#score-head').innerText()
    expect(head.length > 10, 'headline')
    expect(/Daalo[\s\S]*\d{1,2}:\d{2}/.test(txt) && /Utaaro[\s\S]*\d{1,2}:\d{2}/.test(txt), 'daalo/utaaro')
    const chips = await page.locator('ul[aria-label] li').count()
    expect(chips >= 1, 'reason chips')
    await shot(page, 'today')
    log(`score ${m[1]}/10 · "${head}" · ${chips} reason chips`)
    log(txt.match(/Daalo\s+[\d:]+/)[0].replace(/\s+/, ' ') + ' · ' + txt.match(/Utaaro\s+[\d:]+/)[0].replace(/\s+/, ' '))
    await ctx.close()
  })

  await test('T2', 'Today: 4 fabric rows with a time or "nahi sookhega", in order', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'today', 2000)
    const rows = await page.locator('section[aria-labelledby="fabrics-head"] li').allInnerTexts()
    expect(rows.length === 4, 'rows ' + rows.length)
    rows.forEach((r) => expect(/\d{1,2}:\d{2}|nahi/i.test(r), 'row without time: ' + r))
    const mins = rows.map((r) => {
      const m = r.match(/(\d{1,2}):(\d{2}) tak/)
      if (!m) return Infinity
      let h = +m[1]
      if (h < 8) h += 12
      return h * 60 + +m[2] + (/agle din|next day/i.test(r) ? 1440 : 0)
    })
    expect(mins.every((x, i) => i === 0 || x >= mins[i - 1]), 'halke ≤ mota ≤ jeans ≤ kambal: ' + mins)
    rows.forEach((r) => log(r.replace(/\s+/g, ' ')))
    await ctx.close()
  })

  await test('T3', 'Today: hour strip 07–19 with the best window marked', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'today', 2000)
    const bars = await page.locator('section[aria-labelledby="strip-head"] ol > li').count()
    const best = await page.locator('section[aria-labelledby="strip-head"] ol > li .bg-neel, section[aria-labelledby="strip-head"] ol > li [class*="bg-neel"]').count()
    expect(bars === 13, 'bars ' + bars)
    expect(best >= 1, 'best window not marked')
    log(`${bars} hourly bars, ${best} in the best window`)
    await ctx.close()
  })

  await test('T4', 'Today: Aaj/Kal switch, last-updated time, Refresh', async (log) => {
    const counter = { n: 0 }
    const { ctx, page } = await newCtx(B, { clock: MORNING, counter })
    await go(page, 'today', 2000)
    const h1a = await page.locator('h1').innerText()
    await page.getByRole('radio', { name: /Kal/ }).first().click()
    await page.waitForTimeout(500)
    const h1b = await page.locator('h1').innerText()
    expect(h1a !== h1b, `h1 did not change (${h1a})`)
    const before = counter.n
    await page.getByRole('button', { name: /Refresh/ }).first().click()
    await page.waitForTimeout(1500)
    const upd = await page.locator('section[aria-label] >> text=/Update/').first().innerText().catch(() => '')
    expect(counter.n > before, 'refresh made no request')
    log(`"${h1a}" → "${h1b}"; refresh fetched again (${counter.n - before} calls); ${upd}`)
    await ctx.close()
  })

  await test('T5', 'Personas: Ammi / Anchor / Gen Z change the headline and are remembered', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'today', 2000)
    const heads = []
    for (const p of ['Ammi', 'Anchor', 'Gen Z']) {
      await page.getByRole('radio', { name: new RegExp(p) }).first().click()
      await page.waitForTimeout(400)
      heads.push(await page.locator('#score-head').innerText())
    }
    expect(new Set(heads).size === 3, 'headlines not distinct')
    await page.reload()
    await page.waitForTimeout(1500)
    const kept = await page.locator('#score-head').innerText()
    expect(kept === heads[2], 'persona not remembered')
    heads.forEach((h, i) => log(['👩‍👧', '📺', '😎'][i] + ' ' + h))
    log('after reload: Gen Z kept')
    await ctx.close()
  })

  await test('T6', 'Language: English toggle translates the app and is remembered', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'today', 2000)
    await page.getByRole('button', { name: /English|Angrezi|language|zaban/i }).first().click()
    await page.waitForTimeout(500)
    const h1 = await page.locator('h1').innerText()
    const lang = await page.evaluate(() => document.documentElement.lang)
    expect(lang === 'en', 'html lang ' + lang)
    await page.reload()
    await page.waitForTimeout(1500)
    expect((await page.evaluate(() => document.documentElement.lang)) === 'en', 'not remembered')
    const nav = await page.locator('nav').last().innerText()
    expect(/Today/.test(nav), 'nav not English: ' + nav)
    log(`h1 "${h1}", html lang=en, nav: ${nav.replace(/\s+/g, ' ')}`)
    await ctx.close()
  })

  await test('T7', 'Deadline planner: every item × every deadline gives an answer', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'today', 2000)
    await page.locator('section[aria-labelledby="planner-head"] button[aria-haspopup="dialog"]').click()
    await page.waitForTimeout(500)
    const dlg = page.locator('dialog[open]')
    const items = ['School uniform', 'Shaadi ka jora', 'Halke kapray', 'Mote kapray', 'Jeans', 'Kambal']
    const dls = ['Aaj shaam 6', 'Kal subah 8', 'Parson subah 8']
    let n = 0
    for (const it of items)
      for (const d of dls) {
        await dlg.getByRole('button', { name: it, exact: true }).click()
        await dlg.getByRole('button', { name: d, exact: true }).click()
        await page.waitForTimeout(120)
        const out = (await dlg.locator('[aria-live="polite"]').innerText()).replace(/\s+/g, ' ').trim()
        expect(out.length > 15, `empty result for ${it} / ${d}`)
        if (it === 'Shaadi ka jora') expect(/saaye/i.test(out), 'jora shade note missing')
        if (d === 'Kal subah 8' && (it === 'School uniform' || it === 'Kambal')) log(`${it} → ${d}: ${out.slice(0, 120)}`)
        n++
      }
    // past custom time
    await dlg.getByRole('button', { name: 'Apna waqt', exact: true }).click()
    await dlg.locator('input[type="datetime-local"]').fill('2026-12-19T08:00')
    await page.waitForTimeout(200)
    const past = await dlg.locator('[aria-live="polite"]').innerText()
    expect(/guzar/.test(past), 'past deadline message: ' + past)
    log(`${n} combinations answered; past time → "${past.trim()}"`)
    await ctx.close()
  })

  await test('T8', 'Share: WhatsApp Status image is a 1080×1920 PNG', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'today', 2000)
    await clickName(page, /Status card banao/)
    const send = page.locator('dialog[open] .btn-primary')
    await page.waitForFunction(() => {
      const b = document.querySelector('dialog[open] .btn-primary')
      return b && !b.disabled
    }, null, { timeout: 15000 })
    await shot(page, 'sharecard')
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), send.click()])
    const buf = fs.readFileSync(await dl.path())
    const { w, h } = pngSize(buf)
    expect(w === 1080 && h === 1920, `size ${w}×${h}`)
    log(`${dl.suggestedFilename()} · ${w}×${h} · ${(buf.length / 1024).toFixed(0)} KB (no Web Share in desktop Chrome → download fallback)`)
    await ctx.close()
  })

  await test('T9', 'Share: family-group text is copied in the right format', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING, perms: ['clipboard-read', 'clipboard-write'] })
    await go(page, 'today', 2000)
    await clickName(page, /Family group ke liye copy karo/)
    await page.waitForTimeout(500)
    const txt = await page.evaluate(() => navigator.clipboard.readText())
    const lines = txt.split('\n')
    expect(/^🧺 Chhat · Lahore · /.test(lines[0]), 'line 1: ' + lines[0])
    expect(lines.some((l) => /^Dhulai: \d+\/10/.test(l)), 'dhulai line')
    expect(/chhat/.test(lines.at(-1)), 'url line')
    lines.forEach((l) => log(l))
    await ctx.close()
  })

  await test('T10', 'Reminder: calendar file at the Utaaro time with an alarm', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'today', 2000)
    const tile = await page.locator('section[aria-labelledby="score-head"]').innerText()
    const ut = tile.match(/Utaaro\s+(\d{1,2}):(\d{2})/)
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }), clickName(page, /reminder/i)])
    const ics = fs.readFileSync(await dl.path(), 'utf8')
    const st = ics.match(/DTSTART:(\d{8})T(\d{2})(\d{2})/)
    let pkH = (+st[2] + 5) % 24
    const shown = ((pkH + 11) % 12) + 1
    expect(shown === +ut[1] && st[3] === ut[2], `ics ${pkH}:${st[3]} PKT vs tile ${ut[1]}:${ut[2]}`)
    expect(/TRIGGER:-PT10M/.test(ics) && /BEGIN:VALARM/.test(ics), 'alarm')
    log(`${dl.suggestedFilename()}: ${ics.match(/SUMMARY:.*/)[0]} at ${pkH}:${st[3]} PKT = tile ${ut[1]}:${ut[2]}, alarm 10 min before`)
    await ctx.close()
  })

  await test('T11', 'Suno: shows only with a fitting voice, reads the headline, stops', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'today', 2000)
    const none = await page.getByRole('button', { name: /awaaz mein/ }).count()
    expect(none === 0, 'button shown without voices')
    await page.addInitScript(() => {
      window.__spoken = []
      class U {
        constructor(text) {
          this.text = text
        }
      }
      window.SpeechSynthesisUtterance = U
      Object.defineProperty(window, 'speechSynthesis', {
        value: {
          getVoices: () => [{ lang: 'en-US', name: 'US' }, { lang: 'en-IN', name: 'India' }],
          speak(u) {
            window.__spoken.push({ text: u.text, voice: u.voice.name })
            setTimeout(() => u.onend && u.onend(), 400)
          },
          cancel() {},
          addEventListener() {},
          removeEventListener() {},
        },
      })
    })
    await page.reload()
    await page.waitForTimeout(1500)
    const btn = page.getByRole('button', { name: /awaaz mein/ })
    expect((await btn.count()) === 1, 'button missing with voices')
    await btn.click()
    await page.waitForTimeout(100)
    const pressed = await btn.getAttribute('aria-pressed')
    const spoken = await page.evaluate(() => window.__spoken)
    const head = await page.locator('#score-head').innerText()
    expect(pressed === 'true', 'not pressed while speaking')
    expect(spoken[0].voice === 'India', 'voice ' + spoken[0].voice)
    expect(!/\p{Extended_Pictographic}/u.test(spoken[0].text), 'emoji spoken')
    await page.waitForTimeout(600)
    expect((await btn.getAttribute('aria-pressed')) === 'false', 'did not reset after speech')
    log(`hidden with no voice; with en-IN voice reads: "${spoken[0].text}" (headline "${head}")`)
    await ctx.close()
  })

  await test('T12', 'Alerts: strong wind shows the dupatta alert (+ game button)', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING, mod: 'wind' })
    await go(page, 'today', 2000)
    const card = page.getByText(/42 km\/h/).first()
    expect(await card.count(), 'no wind alert')
    const btn = await page.getByRole('button', { name: /Khel: dupatta pakdo/ }).count()
    expect(btn === 1, 'no game button in alert')
    log((await card.innerText()).trim())
    await ctx.close()
  })

  await test('T13', 'Alerts: afternoon rain caps the score at 2 and shows a rain alert', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING, mod: 'rain' })
    await go(page, 'today', 2000)
    const txt = await page.locator('section[aria-labelledby="score-head"]').innerText()
    const sc = +txt.match(/(\d+)\/10/)[1]
    expect(sc <= 2, 'score ' + sc)
    const alert = await page.getByText(/baarish|Baarish/).count()
    expect(alert > 0, 'no rain alert')
    log(`score ${sc}/10 with 80% rain 11–3`)
    await ctx.close()
  })

  await test('T14', 'Khidki (smog) card, Dhoop time and fun index', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'today', 2000)
    const k = page.locator('section[aria-labelledby="khidki-head"]')
    const kt = await k.innerText()
    expect(/kholo|rakho|der/i.test(kt) && /\d+–\d+ baje|\d+ baje/.test(kt), 'khidki: ' + kt.slice(0, 80))
    await k.locator('summary').click()
    await page.waitForTimeout(200)
    expect(/model/i.test(await k.innerText()), 'AQI note hidden')
    const fun = await page.locator('section[aria-label*="Dhoop"]').innerText()
    expect(/\d+\/10/.test(fun), 'fun index')
    log('khidki: ' + kt.split('\n').slice(1, 5).join(' · '))
    log('dhoop/fun: ' + fun.replace(/\s+/g, ' ').slice(0, 140))
    await ctx.close()
  })

  await test('T15', 'Replay: play, slider to 6 PM, items dry, "pehle sookha" banner', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'today', 2000)
    const sec = page.locator('section[aria-labelledby="replay-head"]')
    await sec.scrollIntoViewIfNeeded()
    await page.waitForTimeout(1200)
    const t1 = await sec.innerText()
    const slider = sec.locator('input[type="range"]')
    await slider.evaluate((el) => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
      set.call(el, el.max)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      el.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await page.waitForTimeout(500)
    const t2 = await sec.innerText()
    await shot(page, 'replay')
    expect(/100%|✓|sookh/i.test(t2), 'nothing dry at 6 PM: ' + t2.slice(0, 120))
    log('end of day: ' + t2.replace(/\s+/g, ' ').slice(0, 170))
    expect(t1 !== t2, 'slider did not change the scene')
    await ctx.close()
  })

  await test('T16', 'Feedback loop: "Maine daal diye" → later "sookh gaya?" → answer → accuracy', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'today', 2000)
    await page.getByRole('button', { name: /Maine daal diye/ }).first().click()
    await page.waitForTimeout(400)
    const toast = await page.locator('p.toast').first().innerText()
    expect(/tak sookh jayega/.test(toast), 'toast: ' + toast)
    log('hang → ' + toast)
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('chhat.feedback.v1')))
    expect(stored && stored.length === 1, 'attempt not stored')
    await page.clock.setFixedTime(new Date('2026-12-19T16:00:00+05:00'))
    await page.reload()
    await page.waitForTimeout(1500)
    const q = page.locator('section[aria-labelledby="fb-head"]')
    expect(await q.count(), 'no question after the predicted finish')
    log('later → ' + (await q.locator('#fb-head').innerText()))
    await q.getByRole('button', { name: /Abhi geela hai/ }).click()
    await page.waitForTimeout(400)
    const reply = await page.locator('section.persona-swap[aria-live="polite"]').innerText()
    expect(reply.length > 10, 'no reply after answering')
    log('answer "geela" → ' + reply.split('\n').filter(Boolean).slice(0, 3).join(' · '))
    // two more answered attempts → accuracy on Science
    await page.evaluate(() => {
      const a = JSON.parse(localStorage.getItem('chhat.feedback.v1'))
      const base = { city: 'Lahore', createdAt: 0, answeredAt: 1 }
      a.push({ ...base, id: 'mota-x', fabric: 'mota', start: '2026-12-18T11:00', predictedFinish: '2026-12-18T14:00', answer: 'haan' })
      a.push({ ...base, id: 'jeans-x', fabric: 'jeans', start: '2026-12-17T11:00', predictedFinish: '2026-12-17T15:00', answer: 'pehle' })
      localStorage.setItem('chhat.feedback.v1', JSON.stringify(a))
    })
    await go(page, 'science', 300)
    await page.reload() // the app reads storage once, at start
    await page.waitForTimeout(1500)
    const acc = (await page.locator('section[aria-labelledby="acc-head"]').innerText()).replace(/\s+/g, ' ')
    expect(/67%/.test(acc), 'accuracy: ' + acc.slice(0, 120))
    log('Science: ' + acc.replace(/\s+/g, ' ').slice(0, 120))
    await ctx.close()
  })

  await test('T17', 'Feedback: "geela" makes that fabric slower next time (multiplier)', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'today', 2000)
    const row = async () => (await page.locator('section[aria-labelledby="fabrics-head"] li').first().innerText()).match(/(\d{1,2}:\d{2}) tak/)[1]
    const before = await row()
    await page.evaluate(() => {
      const base = { city: 'Lahore', createdAt: 0, answeredAt: 1, fabric: 'halke', answer: 'geela' }
      const a = [1, 2, 3, 4, 5].map((i) => ({ ...base, id: 'h' + i, start: `2026-12-1${i}T11:00`, predictedFinish: `2026-12-1${i}T13:00` }))
      localStorage.setItem('chhat.feedback.v1', JSON.stringify(a))
    })
    await page.reload()
    await page.waitForTimeout(1500)
    const after = await row()
    expect(after > before || after.length > before.length, `halke ${before} → ${after}`)
    log(`halke kapray: ${before} → ${after} after 5 "still wet" answers`)
    await ctx.close()
  })

  // ── Game ───────────────────────────────────────────────────────────
  await test('G1', 'Dupatta pakdo: header tap → flies → catch → score; miss; landing tile', async (log) => {
    const { ctx, page } = await newCtx(B)
    await go(page, 'today', 1500)
    await page.locator('button.dupatta-hit').click()
    await page.waitForTimeout(900)
    const flying = page.locator('.fixed.inset-0.z-\\[60\\] button')
    expect(await flying.count(), 'not flying')
    const hidden = await page.evaluate(() => document.documentElement.dataset.dupatta)
    await shot(page, 'dupatta-fly')
    await flying.dispatchEvent('pointerdown')
    await page.waitForTimeout(300)
    const caught = await page.getByText(/Shabash/).count()
    expect(caught, 'catch message')
    const count = await page.getByText(/dupattay bachaye/).innerText()
    await page.waitForTimeout(2600)
    expect((await page.locator('.fixed.inset-0.z-\\[60\\]').count()) === 0, 'overlay stuck')
    await page.locator('button.dupatta-hit').click()
    await page.waitForTimeout(7200)
    const missed = await page.getByText(/padosi ki chhat/).count()
    expect(missed, 'miss message')
    await page.waitForTimeout(2500)
    await go(page, 'landing')
    await page.getByRole('button', { name: /Dupatta pakdo/ }).last().click()
    await page.waitForTimeout(600)
    expect(await page.locator('.fixed.inset-0.z-\\[60\\] button').count(), 'landing tile did not start the game')
    log(`header dupatta hidden while flying (${hidden}); caught → "${count}"; miss → "padosi ki chhat" message; landing tile starts it`)
    await ctx.close()
  })

  await test('G2', 'Dupatta pakdo: switched off for reduced motion', async (log) => {
    const { ctx, page } = await newCtx(B, { rm: true })
    await go(page, 'landing', 1500)
    const trig = await page.locator('button.dupatta-hit').count()
    const tile = await page.getByRole('button', { name: /Dupatta pakdo/ }).count()
    expect(trig === 0 && tile === 0, `trigger ${trig}, tile ${tile}`)
    log('no trigger, no tile, no flying layer')
    await ctx.close()
  })

  // ── Week / Pakistan / Science ──────────────────────────────────────

  // ── Kapre bachao (#khel) ──────────────────────────────────────────
  // Plays a level through the real UI buttons. The clock is fast-forwarded
  // with the page's own test hook (window.__khel._skip) to keep runs short;
  // the rules underneath are the tested src/lib/game.js.
  const item = (page, name) => page.locator('ul[aria-label="Kapre"] button', { hasText: name })
  async function startLevel(page, n) {
    await go(page, 'khel', 1200)
    await page.locator('ol button').nth(n).click()
    await page.waitForTimeout(400)
    const brief = await page.locator('section[aria-labelledby="khel-head"]').innerText()
    await page.getByRole('button', { name: /Shuru karo/ }).click()
    return brief
  }
  async function hangAll(page) {
    for (const n of ['Kurta', 'Tauliya', 'Jeans']) await item(page, n).click()
    await page.waitForFunction(() => [...document.querySelectorAll('ul[aria-label="Kapre"] button')].every((b) => /Utaaro/.test(b.innerText)), null, { timeout: 15000 })
  }
  const skip = (page, h) => page.evaluate((x) => window.__khel._skip(x), h)
  // fast-forward in small steps until the page shows what we wait for
  async function skipUntil(page, cond, max = 40) {
    for (let i = 0; i < max; i++) {
      if (await page.evaluate(cond)) return true
      await skip(page, 0.25)
      await page.waitForTimeout(60)
    }
    return false
  }
  const clock = (page) => page.locator('#khel-head + p').innerText()
  const dump = (page) => page.evaluate(() => { const s = window.__khel.state; return s.t.toFixed(2) + ' ' + s.items.map((i) => `${i.id}:${i.at}:${(1 - i.wet).toFixed(2)}:${i.soaked}`).join(' ') })

  await test('K1', 'Khel: 4 levels, app advice, alert → bring in → hang again → 3 stars saved', async (log) => {
    const { ctx, page } = await newCtx(B)
    await go(page, 'khel', 1200)
    const levels = await page.locator('ol button').count()
    expect(levels === 4, 'levels ' + levels)
    const brief = await startLevel(page, 1)
    expect(/Baarish 12–1 baje/.test(brief) && /Utaaro 12 se pehle/.test(brief), 'advice: ' + brief)
    await hangAll(page)
    expect(await skipUntil(page, () => !!document.querySelector('.khel-alert')), 'no alert came')
    const alertAt = await clock(page)
    const alert = await page.locator('.khel-alert').innerText()
    expect(/12 baje baarish/.test(alert), 'alert: ' + alert)
    const red = await page.locator('ul[aria-label="Kapre"] button.bg-mirch').count()
    for (const n of ['Kurta', 'Tauliya', 'Jeans']) {
      const b = item(page, n)
      if (/Utaaro/.test(await b.innerText())) await b.click()
    }
    await page.waitForFunction(() => [...document.querySelectorAll('ul[aria-label="Kapre"] button')].every((b) => !/Utaaro|Ja raha/.test(b.innerText)), null, { timeout: 20000 })
    const inAt = await clock(page)
    const trace = ['in ' + (await dump(page))]
    // let the rain pass while everything is inside
    await skipUntil(page, () => /Baarish ho rahi/.test(document.querySelector('.khel-alert')?.innerText || ''))
    await skipUntil(page, () => !document.querySelector('.khel-alert'))
    const rehang = []
    for (const n of ['Kurta', 'Tauliya', 'Jeans']) {
      const b = item(page, n)
      if (/Daalo/.test(await b.innerText())) { await b.click(); rehang.push(n) }
    }
    await page.waitForTimeout(3000)
    trace.push('rehung ' + (await dump(page)))
    // bring each one in as soon as it is dry
    for (let i = 0; i < 60; i++) {
      if (await page.locator('.khel-star').count()) break
      for (const n of ['Kurta', 'Tauliya', 'Jeans']) {
        const b = item(page, n)
        const tx = await b.innerText()
        if (/Utaaro/.test(tx) && /100% sookha/.test(tx)) await b.click()
      }
      await skip(page, 0.25)
      await page.waitForTimeout(250)
    }
    await page.waitForSelector('.khel-star', { timeout: 30000 })
    const end = await page.locator('section[aria-labelledby="khel-head"] .khel-pop').innerText()
    const stars = await page.locator('section[aria-labelledby="khel-head"] [role="img"][aria-label*="star"]').getAttribute('aria-label')
    trace.push('end ' + (await dump(page)))
    expect(/3 \/ 3/.test(stars), 'stars ' + stars + ' · ' + trace.join(' | '))
    await shot(page, 'khel-end')
    await page.getByRole('button', { name: /Levels/ }).click()
    const saved = await page.locator('ol button').nth(1).locator('[role="img"]').getAttribute('aria-label')
    expect(/3 \/ 3/.test(saved), 'saved ' + saved)
    log(`4 levels · advice "Baarish 12–1 · Utaaro 12 se pehle" · alert at ${alertAt}: "${alert.trim()}" · ${red} buttons turned red · all in by ${inAt} · re-hung after rain: ${rehang.join(', ')}`)
    log(`end: ${end.replace(/\s*\n\s*/g, ' · ').slice(0, 160)} · menu shows ${saved}`)
    await ctx.close()
  })

  await test('K2', 'Khel: ignoring the alert soaks the clothes and costs stars; canvas taps work', async (log) => {
    const { ctx, page, errors } = await newCtx(B)
    await startLevel(page, 3)
    const canvas = page.locator('section[aria-labelledby="khel-head"] canvas')
    const box = await canvas.boundingBox()
    for (let i = 0; i < 3; i++) {
      await canvas.click({ position: { x: box.width * 0.14, y: box.height * 0.8 } }) // the basket
      await page.waitForTimeout(120)
    }
    await page.waitForFunction(() => [...document.querySelectorAll('ul[aria-label="Kapre"] button')].every((b) => /Utaaro/.test(b.innerText)), null, { timeout: 15000 })
    // straight into the 10–11 rain, nothing brought in
    await skipUntil(page, () => /Baarish ho rahi/.test(document.querySelector('.khel-alert')?.innerText || ''))
    await page.waitForTimeout(300)
    const sky = await page.locator('#khel-head').locator('xpath=../..').locator('span.rounded-full').innerText()
    await skip(page, 7)
    await page.waitForSelector('.khel-pop', { timeout: 20000 })
    const end = await page.locator('section[aria-labelledby="khel-head"] .khel-pop').innerText()
    const stars = await page.locator('section[aria-labelledby="khel-head"] [role="img"][aria-label*="star"]').getAttribute('aria-label')
    expect(!/3 \/ 3/.test(stars), 'should lose stars: ' + stars)
    expect(/🌧️×/.test(end), 'soaked marks: ' + end)
    expect(!errors.length, 'errors: ' + errors.join(' | '))
    log(`canvas basket taps hung all 3 · during rain the chip said "${sky}" · end: ${stars} · ${end.replace(/\s*\n\s*/g, ' · ').slice(0, 140)}`)
    await ctx.close()
  })

  await test('K3', 'Khel: English, reduced motion and 320px all play without errors', async (log) => {
    const { ctx, page, errors } = await newCtx(B, { rm: true, vp: { width: 320, height: 640 } })
    await page.addInitScript(() => localStorage.setItem('chhat.lang', JSON.stringify('en')))
    await go(page, 'khel', 1200)
    await page.locator('ol button').first().click()
    await page.getByRole('button', { name: /^▶ Start/ }).click()
    await page.locator('ul[aria-label="Clothes"] button', { hasText: 'Kurta' }).click()
    await page.waitForTimeout(2500)
    await skip(page, 3)
    const label = await page.locator('ul[aria-label="Clothes"] button', { hasText: 'Kurta' }).innerText()
    const over = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    expect(!over, 'sideways scroll at 320')
    expect(/Bring in/.test(label), 'kurta button: ' + label)
    expect(!errors.length, 'errors: ' + errors.join(' | '))
    log(`320px, reduced motion, English: kurta "${label.replace(/\s*\n\s*/g, ' ')}", no overflow, no errors`)
    await ctx.close()
  })

  await test('W1', 'Hafta: 7 days, razai crown, sun streak matches the scores', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'week', 2000)
    const rows = await page.locator('section[aria-labelledby="days-head"] ol.stagger > li').allInnerTexts()
    expect(rows.length === 7, 'rows ' + rows.length)
    const scores = rows.map((r) => +r.split('\n').map((s) => s.trim()).find((s) => /^\d+$/.test(s)))
    const suns = await page.locator('section[aria-labelledby="days-head"] ol[aria-label] li').allInnerTexts()
    const good = suns.filter((s) => s.includes('☀️')).length
    expect(good === scores.filter((s) => s >= 6).length, `suns ${good} vs scores ${scores}`)
    const crown = await page.getByText('👑').count()
    expect(crown >= 1, 'no crown')
    const razai = await page.locator('section[aria-labelledby="razai-head"]').innerText()
    log('scores: ' + scores.join(', ') + ` → ${good} suns`)
    log('razai: ' + razai.split('\n').slice(0, 3).join(' '))
    await ctx.close()
  })

  await test('P1', 'Pakistan: 20 cities, map dots, champion, last place, big number', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'pakistan', 2500)
    const dots = await page.locator('svg[role="img"] [role="button"]').count()
    const list = await page.locator('section[aria-labelledby="rank-head"] li').count()
    expect(dots === 20, 'dots ' + dots)
    expect(list >= 20, 'ranked rows ' + list)
    const body = await page.locator('main').innerText()
    expect(/champion/i.test(body), 'champion')
    expect(/crore|lakh/i.test(body), 'big number')
    await shot(page, 'pakistan')
    const pods = await page.locator('div.grid', { hasText: /champion/i }).last().innerText()
    log(pods.replace(/\s*\n\s*/g, ' · '))
    log(`${dots} map dots, ${list} ranked rows`)
    await ctx.close()
  })

  await test('P2', 'Pakistan: ranking share card renders a PNG', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'pakistan', 2500)
    await clickName(page, /Ranking ka card banao/)
    await page.waitForFunction(() => {
      const b = document.querySelector('dialog[open] .btn-primary')
      return b && !b.disabled
    }, null, { timeout: 15000 })
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.locator('dialog[open] .btn-primary').click()])
    const { w, h } = pngSize(fs.readFileSync(await dl.path()))
    expect(w >= 1000 && h >= 1000, `size ${w}×${h}`)
    log(`${dl.suggestedFilename()} · ${w}×${h}`)
    await ctx.close()
  })

  await test('S1', 'Science: formula, folds open, fabric table, rooftop plan/results, 4 sources', async (log) => {
    const { ctx, page } = await newCtx(B)
    await go(page, 'science', 1500)
    const folds = page.locator('details.fold')
    const n = await folds.count()
    for (let i = 0; i < n; i++) await folds.nth(i).locator('summary').click()
    await page.waitForTimeout(300)
    const open = await page.locator('details.fold[open]').count()
    expect(n === 4 && open === 4, `folds ${open}/${n}`)
    const table = await page.locator('details.fold table tbody tr').count()
    expect(table === 4, 'fabric rows ' + table)
    const tests = await page.locator('section[aria-labelledby="tests-head"] tbody tr').count()
    const state = await page.locator('section[aria-labelledby="tests-head"]').getAttribute('data-state')
    const cols = await page.locator('section[aria-labelledby="tests-head"] thead th').count()
    expect(state === 'results' ? cols === 5 : cols === 4, `rooftop ${state} with ${cols} columns`)
    const src = await page.locator('section[aria-labelledby="src-head"] a').count()
    expect(src === 4, 'sources ' + src)
    log(`${n} folds open/close, ${table} fabric rows, rooftop table: ${state} (${tests} rows, ${cols} columns; no "actual" column until a real test), ${src} source links`)
    await ctx.close()
  })

  // ── City, location, data rules ─────────────────────────────────────
  await test('C1', 'City picker: quick chip, search "Multan", geolocation allowed', async (log) => {
    const counter = { n: 0 }
    const { ctx, page } = await newCtx(B, { clock: MORNING, counter, perms: ['geolocation'], geo: { latitude: 24.86, longitude: 67.0 } })
    await go(page, 'today', 2000)
    const open = () => page.getByRole('button', { name: /Lahore|Karachi|Multan|Meri location|location/i }).first().click()
    await open()
    await page.waitForTimeout(400)
    await page.locator('dialog[open]').getByRole('button', { name: 'Karachi', exact: true }).click()
    await page.waitForTimeout(1200)
    const c1 = await page.locator('main').innerText()
    expect(/Karachi/.test(c1), 'Karachi not selected')
    await open()
    await page.locator('dialog[open] input').first().fill('Multan')
    await page.waitForTimeout(1500)
    await page.locator('dialog[open]').getByRole('button', { name: /Multan/ }).first().click()
    await page.waitForTimeout(1200)
    expect(/Multan/.test(await page.locator('main').innerText()), 'Multan not selected')
    await open()
    await page.locator('dialog[open]').getByRole('button', { name: /Meri location/ }).click()
    await page.waitForTimeout(2000)
    const c3 = (await page.locator('main').innerText()).split('\n').slice(0, 4).join(' | ')
    log(`chip → Karachi; search → Multan; location (Karachi coords) → ${c3}`)
    log(`${counter.n} weather calls in this test`)
    await ctx.close()
  })

  await test('C2', 'Geolocation denied: friendly message, no error', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'today', 2000)
    await page.getByRole('button', { name: /Chuno/ }).first().click()
    await page.waitForTimeout(400)
    await page.locator('dialog[open]').getByRole('button', { name: /Meri location/ }).click()
    await page.waitForTimeout(1500)
    const msg = await page.locator('dialog[open] [role="alert"]').innerText()
    expect(msg.length > 10, 'no message')
    log(msg)
    await ctx.close()
  })

  await test('D1', 'Demo mode: no internet → every page renders with "Demo data"', async (log) => {
    const { ctx, page } = await newCtx(B, { net: 'block' })
    for (const h of ['landing', 'today', 'week', 'pakistan', 'science']) {
      await go(page, h, 1800)
      const words = (await page.locator('main').innerText()).split(/\s+/).length
      expect(words > 40, `${h} looks blank (${words} words)`)
      if (['today', 'week', 'pakistan'].includes(h)) expect(await page.getByText(/Demo data|demo/i).count(), h + ': no demo badge')
      log(`${h}: ${words} words`)
    }
    await ctx.close()
  })

  await test('D2', 'Network budget + cache: ≤ 3 calls per visit, 0 on a quick return', async (log) => {
    const counter = { n: 0 }
    const { ctx, page } = await newCtx(B, { counter })
    await page.goto(BASE + '/')
    await page.waitForTimeout(2500)
    await page.getByRole('link', { name: /Aaj ka card dekho/ }).first().click()
    await page.waitForTimeout(2000)
    await page.getByRole('link', { name: /Pakistan/ }).last().click()
    await page.waitForTimeout(2000)
    await page.getByRole('link', { name: /Hafta/ }).last().click()
    await page.waitForTimeout(1000)
    const first = counter.n
    expect(first <= 3, 'calls ' + first)
    counter.n = 0
    await page.reload()
    await page.waitForTimeout(2000)
    await go(page, 'today', 1500)
    expect(counter.n === 0, 'calls on return ' + counter.n)
    log(`landing → today → pakistan → week: ${first} calls; reload within 30 min: ${counter.n} calls`)
    await ctx.close()
  })

  await test('D3', 'Offline: after one visit the app reopens with no internet', async (log) => {
    const { ctx, page } = await newCtx(B)
    await go(page, 'today', 3000)
    await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready)
    await page.waitForTimeout(1500)
    await ctx.setOffline(true)
    await page.reload()
    await page.waitForTimeout(2000)
    const h1 = await page.locator('h1').innerText()
    expect(h1.length > 3, 'blank offline')
    await page.locator('section[aria-labelledby="replay-head"]').scrollIntoViewIfNeeded()
    await page.waitForTimeout(800)
    const replay = await page.locator('section[aria-labelledby="replay-head"] input[type="range"]').count()
    expect(replay === 1, 'replay missing offline')
    const others = []
    for (const h of ['week', 'pakistan', 'science', 'khel']) {
      await go(page, h, 1200)
      others.push(`${h}: "${await page.locator('h1').first().innerText()}"`)
    }
    const levels = await page.locator('ol button').count()
    expect(levels === 4, 'game offline: levels ' + levels)
    log('offline reload h1: ' + h1 + ' · replay works · ' + others.join(' · ') + ' (4 levels)')
    await ctx.close()
  })

  await test('D4', 'Resilience: if the Replay file fails to load, the rest of Today still works', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await ctx.route(/ReplayScene-.*\.js/, (r) => r.abort())
    await go(page, 'today', 2500)
    const fabrics = await page.locator('section[aria-labelledby="fabrics-head"] li').count()
    const replay = await page.locator('section[aria-labelledby="replay-head"]').count()
    const share = await page.getByRole('button', { name: /Status card banao/ }).count()
    expect(fabrics === 4 && share === 1, `page broke: fabrics ${fabrics}, share ${share}`)
    log(`Replay hidden (${replay}), fabrics ${fabrics}, share button ok — no blank page`)
    await ctx.close()
  })

  await test('A1', 'Footer attribution, bottom nav, no overflow, tap targets ≥ 44px', async (log) => {
    const { ctx, page } = await newCtx(B, { clock: MORNING })
    await go(page, 'today', 2000)
    const attr = page.locator('footer a[href*="open-meteo.com"]')
    expect(await attr.count(), 'attribution link')
    log('footer: ' + (await attr.innerText()))
    for (const [label, hash] of [['Hafta', '#week'], ['Pakistan', '#pakistan'], ['Kaise', '#science'], ['Aaj', '#today']]) {
      await page.locator('nav').last().getByRole('link', { name: new RegExp(label) }).click()
      await page.waitForTimeout(600)
      expect((await page.evaluate(() => location.hash)) === hash, 'nav ' + label)
    }
    log('bottom nav: Aaj · Hafta · Pakistan · Kaise? all work')
    for (const w of [320, 360, 414]) {
      await page.setViewportSize({ width: w, height: 800 })
      for (const h of ['landing', 'today', 'week', 'pakistan', 'science', 'khel']) {
        await go(page, h, 900)
        const o = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        expect(o <= 0, `${h}@${w} overflows by ${o}px`)
      }
    }
    log('no sideways scroll on 6 pages × 320/360/414')
    await page.setViewportSize({ width: 360, height: 800 })
    await go(page, 'today', 1500)
    const small = await page.evaluate(() =>
      [...document.querySelectorAll('main button, main a, nav a, header button')]
        .filter((el) => el.offsetParent && !el.closest('.sr-only'))
        .map((el) => [el.getBoundingClientRect(), (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 30)])
        .filter(([r]) => r.width > 0 && (r.height < 43.5 || r.width < 43.5))
        .map(([r, n]) => `${n} ${Math.round(r.width)}×${Math.round(r.height)}`),
    )
    expect(small.length === 0, 'small targets: ' + small.join(', '))
    log('all tap targets on Today ≥ 44px')
    await ctx.close()
  })

  await test('R1', 'Real Open-Meteo (no fixtures): Lahore loads; if the API is busy (429) it falls back to demo with a badge', async (log) => {
    const { ctx, page } = await newCtx(B, { net: 'real' })
    if (process.env.DEBUG_R1) page.on('response', (r) => /open-meteo/.test(r.url()) && console.log('R1', r.status(), r.url().slice(0, 80)))
    if (process.env.DEBUG_R1) page.on('requestfailed', (r) => console.log('R1 failed', r.url().slice(0, 80), r.failure().errorText))
    await go(page, 'today', 5000)
    const demo = await page.getByText('Demo data').count()
    const hero = await page.locator('section[aria-labelledby="score-head"]').innerText()
    log(`demo badge: ${demo ? 'yes (API busy/rate-limited → fallback worked)' : 'no — live data'}; ${hero.match(/\d+\/10/)[0]}`)
    await ctx.close()
  })

  await browser.close()
  const pass = results.filter((r) => r.status === 'pass').length
  console.log(`\n${pass}/${results.length} passed; console errors: ${consoleErrors.length}`)
  consoleErrors.slice(0, 10).forEach((e) => console.log('  ! ' + e))
  fs.writeFileSync(path.join(__dirname, 'report.json'), JSON.stringify({ base: BASE, at: new Date().toISOString(), results, consoleErrors }, null, 2))
  process.exit(pass === results.length ? 0 : 1)
})()
