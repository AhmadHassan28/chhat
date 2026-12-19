// Canvas side of "Kapre bachao". The rules and the drying science live in
// src/lib/game.js (pure, tested); this file only animates them.
//
// Built on a few well-known game-feel practices:
// - Fixed timestep (Glenn Fiedler, "Fix Your Timestep!"): the simulation
//   always advances in 1/60 s steps, so every phone plays the same day;
//   the frame delta is capped so a slow frame can't spiral.
// - Layering (MDN "Optimizing canvas"): skyline + roof are drawn once to an
//   offscreen canvas; only the sky, clothes, character and rain redraw.
// - DPR capped at 2 and Pointer Events + touch-action: manipulation.
// - "Juice" in moderation: squash & stretch and anticipation on the
//   character, the sky darkening before rain (anticipation for the player),
//   one short world-only shake + flash when rain starts (never the HUD),
//   pooled particles for drops, splashes and steam. All of it is off or
//   toned down under prefers-reduced-motion.
import { ITEMS, SLOTS, SEC_PER_HOUR, ALERT_LEAD_H, DRY_EPS, newGame, hang, takeIn, step, rainAlert, isRainingAt, dryFractionPerHour } from '../lib/game.js'

const W = 360
const H = 300
const FLOOR = 254
const POLE_L = 104
const POLE_R = 348
const LINE_Y = 116
const SLOT_X = [156, 228, 300]
const BASKET_X = 52
const STEP = 1 / 60
const WALK = 260 // px per real second

const COLORS = {
  kurta: '#FF8A6B',
  tauliya: '#FFB81C',
  jeans: '#3D5AD8',
  ink: '#141938',
  neel: '#1D2FD0',
  neelDeep: '#0E1A6B',
  paper: '#FFFBF3',
  cream: '#FFF4E2',
  dhoop: '#FFB81C',
  sabz: '#12A05E',
  skin: '#C98B5E',
  hair: '#2A1B14',
}

const lineY = (x) => LINE_Y + 12 * Math.sin((Math.PI * (x - POLE_L)) / (POLE_R - POLE_L))
const lerp = (a, b, t) => a + (b - a) * t
const clamp01 = (x) => Math.max(0, Math.min(1, x))
const ease = (t) => t * t * (3 - 2 * t)

function mix(c1, c2, t) {
  const a = parseInt(c1.slice(1), 16)
  const b = parseInt(c2.slice(1), 16)
  const r = Math.round(lerp(a >> 16, b >> 16, t))
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t))
  const bl = Math.round(lerp(a & 255, b & 255, t))
  return `rgb(${r},${g},${bl})`
}
const mixHex = (c1, c2, t) => {
  const m = mix(c1, c2, t).match(/\d+/g).map(Number)
  return '#' + m.map((v) => v.toString(16).padStart(2, '0')).join('')
}

// Sky top/bottom colours through the day.
const SKY = [
  [7, '#9FB6E8', '#FFD9B0'],
  [9.5, '#86B2FF', '#DCEBFF'],
  [14, '#7FAEFF', '#E3EEFF'],
  [16, '#8E9FE0', '#FFD6A8'],
  [17.5, '#5A5FA8', '#FFB07A'],
]
function skyAt(t) {
  if (t <= SKY[0][0]) return [SKY[0][1], SKY[0][2]]
  for (let i = 1; i < SKY.length; i++) {
    if (t <= SKY[i][0]) {
      const k = ease((t - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0]))
      return [mixHex(SKY[i - 1][1], SKY[i][1], k), mixHex(SKY[i - 1][2], SKY[i][2], k)]
    }
  }
  const l = SKY[SKY.length - 1]
  return [l[1], l[2]]
}

// ── Garment shapes (origin = point on the line, y down) ─────────────

function garmentPath(id) {
  const p = new Path2D()
  if (id === 'kurta') {
    p.moveTo(-8, 2)
    p.quadraticCurveTo(0, 9, 8, 2)
    p.lineTo(22, 5)
    p.lineTo(32, 22)
    p.lineTo(24, 27)
    p.lineTo(19, 19)
    p.lineTo(20, 62)
    p.quadraticCurveTo(0, 66, -20, 62)
    p.lineTo(-19, 19)
    p.lineTo(-24, 27)
    p.lineTo(-32, 22)
    p.lineTo(-22, 5)
    p.closePath()
  } else if (id === 'tauliya') {
    p.roundRect(-21, 1, 42, 54, 3)
  } else {
    p.moveTo(-18, 2)
    p.lineTo(18, 2)
    p.lineTo(20, 68)
    p.lineTo(5, 68)
    p.lineTo(0, 24)
    p.lineTo(-5, 68)
    p.lineTo(-20, 68)
    p.closePath()
  }
  return p
}
const PATHS = typeof Path2D === 'function' ? Object.fromEntries(ITEMS.map((i) => [i.id, garmentPath(i.id)])) : {}
const GARMENT_H = { kurta: 64, tauliya: 56, jeans: 68 }

function drawGarment(ctx, id, wet, time, dry) {
  const path = PATHS[id]
  ctx.fillStyle = COLORS[id]
  ctx.fill(path)
  // details
  ctx.save()
  ctx.clip(path)
  if (id === 'tauliya') {
    ctx.fillStyle = '#FFFBF3'
    ctx.fillRect(-21, 38, 42, 4)
    ctx.fillStyle = '#1D2FD0'
    ctx.fillRect(-21, 44, 42, 3)
  } else if (id === 'kurta') {
    ctx.strokeStyle = 'rgba(255,251,243,0.85)'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(0, 7)
    ctx.lineTo(0, 24)
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,184,28,0.9)'
    ctx.fillRect(-20, 56, 40, 3)
  } else {
    ctx.strokeStyle = 'rgba(255,214,140,0.8)'
    ctx.setLineDash([2, 2])
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(-18, 9)
    ctx.lineTo(18, 9)
    ctx.moveTo(-11, 26)
    ctx.lineTo(-13, 66)
    ctx.moveTo(11, 26)
    ctx.lineTo(13, 66)
    ctx.stroke()
    ctx.setLineDash([])
  }
  // Wet = darker cloth; the darkness drains from the top (water runs down).
  if (wet > 0.001) {
    const h = GARMENT_H[id]
    const g = ctx.createLinearGradient(0, 0, 0, h)
    const a = 0.42 * wet
    g.addColorStop(0, `rgba(14,26,107,${a * 0.55})`)
    g.addColorStop(1, `rgba(14,26,107,${a})`)
    ctx.fillStyle = g
    ctx.fillRect(-34, 0, 68, h + 4)
  }
  // Dry sparkle sweep
  if (dry) {
    const x = ((time * 40) % 120) - 60
    const g = ctx.createLinearGradient(x - 10, 0, x + 10, 0)
    g.addColorStop(0, 'rgba(255,255,255,0)')
    g.addColorStop(0.5, 'rgba(255,255,255,0.35)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(-34, 0, 68, 72)
  }
  ctx.restore()
  ctx.strokeStyle = 'rgba(20,25,56,0.35)'
  ctx.lineWidth = 1.2
  ctx.stroke(path)
}

function drawPeg(ctx, x, y) {
  ctx.fillStyle = '#B97A3C'
  ctx.beginPath()
  ctx.roundRect(x - 2.5, y - 5, 5, 10, 1.5)
  ctx.fill()
}

// ── Static layer: skyline + roof ──────────────────────────────────────

function drawStatic(ctx) {
  // distant rooftops
  const far = [
    [0, 176, 48], [44, 188, 40], [80, 168, 56], [132, 184, 44], [172, 172, 52], [220, 190, 40], [256, 166, 58], [310, 182, 50],
  ]
  ctx.fillStyle = 'rgba(29,47,208,0.16)'
  for (const [x, y, w] of far) {
    ctx.fillRect(x, y, w, FLOOR - y)
    ctx.fillRect(x + w * 0.62, y - 12, 12, 12) // water tank
    ctx.fillRect(x + w * 0.6, y - 14, 16, 3)
  }
  ctx.fillStyle = 'rgba(29,47,208,0.10)'
  ctx.fillRect(0, 214, W, FLOOR - 214)
  // roof floor
  const g = ctx.createLinearGradient(0, FLOOR - 6, 0, H)
  g.addColorStop(0, '#F3D9B8')
  g.addColorStop(1, '#E2BE95')
  ctx.fillStyle = g
  ctx.fillRect(0, FLOOR - 6, W, H - FLOOR + 6)
  ctx.strokeStyle = 'rgba(162,74,0,0.13)'
  ctx.lineWidth = 1
  for (let x = -40; x < W; x += 34) {
    ctx.beginPath()
    ctx.moveTo(x + 20, FLOOR - 6)
    ctx.lineTo(x - 6, H)
    ctx.stroke()
  }
  // poles
  for (const x of [POLE_L, POLE_R]) {
    ctx.fillStyle = '#4B5170'
    ctx.fillRect(x - 2.5, LINE_Y - 10, 5, FLOOR - LINE_Y + 6)
    ctx.fillStyle = '#141938'
    ctx.fillRect(x - 6, LINE_Y - 12, 12, 4)
  }
  // jaali munder (front parapet), the app's motif
  const top = H - 22
  ctx.fillStyle = '#1D2FD0'
  ctx.fillRect(0, top, W, 22)
  ctx.fillStyle = '#FFB81C'
  for (let x = 6; x < W; x += 18) {
    ctx.beginPath()
    ctx.moveTo(x + 6, top + 5)
    ctx.lineTo(x + 12, top + 11)
    ctx.lineTo(x + 6, top + 17)
    ctx.lineTo(x, top + 11)
    ctx.closePath()
    ctx.fill()
  }
  ctx.fillStyle = '#0E1A6B'
  ctx.fillRect(0, top - 3, W, 3)
}

function drawBasket(ctx, items) {
  const x = BASKET_X
  const y = FLOOR - 2
  // items peeking out
  let k = 0
  for (const it of items) {
    if (it.at !== 'basket' || it.carried) continue
    ctx.fillStyle = COLORS[it.id]
    ctx.beginPath()
    ctx.ellipse(x - 14 + k * 14, y - 30, 10, 8, -0.3 + k * 0.3, 0, Math.PI * 2)
    ctx.fill()
    if (it.wet > DRY_EPS) {
      ctx.fillStyle = `rgba(14,26,107,${0.35 * it.wet})`
      ctx.fill()
    } else {
      ctx.fillStyle = '#12A05E'
      ctx.beginPath()
      ctx.arc(x - 14 + k * 14, y - 42, 4.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(x - 16 + k * 14, y - 42)
      ctx.lineTo(x - 14.5 + k * 14, y - 40.5)
      ctx.lineTo(x - 11.5 + k * 14, y - 43.5)
      ctx.stroke()
    }
    k++
  }
  ctx.fillStyle = '#C98A45'
  ctx.beginPath()
  ctx.moveTo(x - 28, y - 30)
  ctx.lineTo(x + 28, y - 30)
  ctx.lineTo(x + 22, y)
  ctx.lineTo(x - 22, y)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#9A6328'
  ctx.lineWidth = 1.4
  for (let i = 1; i < 4; i++) {
    ctx.beginPath()
    ctx.moveTo(x - 28 + i * 1.5, y - 30 + i * 7.5)
    ctx.lineTo(x + 28 - i * 1.5, y - 30 + i * 7.5)
    ctx.stroke()
  }
  ctx.fillStyle = '#9A6328'
  ctx.fillRect(x - 30, y - 33, 60, 4)
}

// ── The character ("Guddu") ───────────────────────────────────────────

function drawGuddu(ctx, g, time) {
  const { x, face, walkPhase, moving, arms, squash, mood, carry } = g
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 2.2 : Math.sin(time * 2.2) * 0.6
  ctx.save()
  ctx.translate(x, FLOOR - 2)
  ctx.scale(face * (2 - squash) * 0.5 + face * 0.5, squash) // squash & stretch, volume-ish preserving
  ctx.rotate(moving ? 0.05 * face : 0)
  // shadow
  ctx.fillStyle = 'rgba(20,25,56,0.18)'
  ctx.beginPath()
  ctx.ellipse(0, 1, 16, 3.5, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.translate(0, -bob)
  // legs (shalwar)
  const swing = moving ? Math.sin(walkPhase) * 0.45 : 0
  ctx.fillStyle = '#1D2FD0'
  for (const [s, dx] of [[swing, -5], [-swing, 5]]) {
    ctx.save()
    ctx.translate(dx, -30)
    ctx.rotate(s)
    ctx.beginPath()
    ctx.roundRect(-4.5, 0, 9, 28, 4)
    ctx.fill()
    ctx.fillStyle = '#141938'
    ctx.beginPath()
    ctx.ellipse(1.5, 28, 5.5, 2.6, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1D2FD0'
    ctx.restore()
  }
  // body (kurta)
  ctx.fillStyle = '#FFB81C'
  ctx.beginPath()
  ctx.roundRect(-13, -64, 26, 38, [10, 10, 6, 6])
  ctx.fill()
  ctx.fillStyle = '#FFE7A8'
  ctx.fillRect(-1, -62, 2, 14)
  // arms: 0 = down, 1 = straight up
  const armAngle = lerp(0.18, Math.PI - 0.25, arms) + (moving ? Math.sin(walkPhase) * 0.3 * (1 - arms) : 0)
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(side * 11, -58)
    ctx.rotate(side === 1 ? -armAngle : armAngle)
    ctx.fillStyle = '#FFB81C'
    ctx.beginPath()
    ctx.roundRect(-3.5, 0, 7, 12, 3)
    ctx.fill()
    ctx.fillStyle = COLORS.skin
    ctx.beginPath()
    ctx.roundRect(-3, 10, 6, 12, 3)
    ctx.fill()
    ctx.restore()
  }
  // head
  ctx.translate(0, -76)
  ctx.fillStyle = COLORS.skin
  ctx.beginPath()
  ctx.arc(0, 0, 12.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = COLORS.hair
  ctx.beginPath()
  ctx.arc(0, -2, 12.8, Math.PI * 1.02, Math.PI * 1.98)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(4, -13, 5, 3, -0.5, 0, Math.PI * 2) // tuft
  ctx.fill()
  // face (looks where it walks)
  const blink = (time % 3.4) < 0.12
  ctx.fillStyle = COLORS.ink
  const eyeY = mood === 'alarm' ? -1 : 0
  for (const ex of [3, 8.5]) {
    ctx.beginPath()
    if (blink && mood !== 'alarm') ctx.fillRect(ex - 1.6, eyeY, 3.2, 1.1)
    else ctx.arc(ex - 2.5, eyeY, mood === 'alarm' ? 2.1 : 1.6, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.strokeStyle = COLORS.ink
  ctx.lineWidth = 1.5
  ctx.beginPath()
  if (mood === 'alarm') ctx.arc(3, 6.5, 2.4, 0, Math.PI * 2)
  else if (mood === 'sad') ctx.arc(3, 9, 3.2, Math.PI * 1.15, Math.PI * 1.85)
  else ctx.arc(3, 4.5, 3.4, Math.PI * 0.15, Math.PI * 0.85)
  ctx.stroke()
  ctx.fillStyle = 'rgba(226,65,43,0.25)'
  ctx.beginPath()
  ctx.arc(9.5, 4, 2.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // carried garment above the hands (drawn unflipped)
  if (carry) {
    ctx.save()
    // held out in front at hand height while walking; lifted to the line when reaching
    const lift = lerp(-50, -118, arms)
    ctx.translate(x + face * lerp(20, 4, arms), FLOOR + lift - bob)
    ctx.scale(0.55, 0.55)
    drawGarment(ctx, carry.id, carry.wet, time, false)
    ctx.restore()
  }
  if (mood === 'alarm') {
    ctx.fillStyle = '#E2412B'
    ctx.font = '800 18px "Bricolage Grotesque Variable", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('!', x + 16, FLOOR - 104 + Math.sin(time * 18) * 1.5)
  }
}

// ── Particles (pooled) ────────────────────────────────────────────────

function makePool(n) {
  return Array.from({ length: n }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, kind: 0, size: 1 }))
}
function spawn(pool, kind, x, y, vx, vy, life, size = 1) {
  for (const p of pool) {
    if (p.on) continue
    p.on = true
    p.kind = kind
    p.x = x
    p.y = y
    p.vx = vx
    p.vy = vy
    p.life = life
    p.max = life
    p.size = size
    return p
  }
  return null
}
const RAIN = 0
const SPLASH = 1
const DRIP = 2
const STEAM = 3
const SPARK = 4

// ── Main ──────────────────────────────────────────────────────────────

/**
 * Start a level on `canvas`. Returns controls. Callbacks:
 *  onHud({ t, alert, items, queue })  ~10×/s for the DOM HUD
 *  onEnd(state)                        once, when the day is over
 *  onEvent(name, id)                   'dry' | 'soaked' | 'rainStart'
 */
export function startGame(canvas, { level, hours, reduced = false, onHud, onEnd, onEvent, labels = {} }) {
  const ctx = canvas.getContext('2d')
  const bg = document.createElement('canvas')
  let scale = 1
  let raf = 0
  let last = 0
  let acc = 0
  let paused = false
  let ended = false
  let realTime = 0
  let hudClock = 0

  const sim = { state: newGame(level) }

  const g = { x: 196, target: 196, face: 1, walkPhase: 0, moving: false, arms: 0, squash: 1, mood: 'happy', carry: null, act: null, actT: 0 }
  const queue = []
  const carried = new Set() // items visually in Guddu's hands
  const pool = makePool(reduced ? 90 : 240)
  const floats = [] // { text, x, y, life }
  let storm = 0
  let fog = 0
  let shake = 0
  let flash = 0
  let wasRaining = false
  const cloudSeed = [0, 90, 210, 300].map((x, i) => ({ x, y: 34 + (i % 2) * 22, s: 0.8 + (i % 3) * 0.2 }))

  function resize() {
    const rect = canvas.getBoundingClientRect()
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const cssW = Math.max(1, rect.width)
    scale = (cssW / W) * dpr
    canvas.width = Math.round(cssW * dpr)
    canvas.height = Math.round((cssW * H) / W * dpr)
    bg.width = canvas.width
    bg.height = canvas.height
    const b = bg.getContext('2d')
    b.setTransform(scale, 0, 0, scale, 0, 0)
    drawStatic(b)
  }

  // ── actions ──
  function enqueue(type, id) {
    if (ended || sim.state.over) return
    if (queue.some((q) => q.id === id) || (g.act && g.act.id === id)) return
    const it = sim.state.items.find((i) => i.id === id)
    if (!it) return
    if (type === 'hang' && (it.at !== 'basket' || it.wet <= DRY_EPS)) return
    if (type === 'take' && it.at !== 'line') return
    queue.push({ type, id })
    emitHud(true)
  }
  function nextAct() {
    const q = queue.shift()
    if (!q) return
    const it = sim.state.items.find((i) => i.id === q.id)
    if (q.type === 'hang') {
      if (it.at !== 'basket' || it.wet <= DRY_EPS) return nextAct()
      g.act = { ...q, phase: 'toBasket' }
      g.target = BASKET_X + 24
    } else {
      if (it.at !== 'line') return nextAct()
      g.act = { ...q, phase: 'toLine' }
      g.target = SLOT_X[it.slot]
    }
  }
  function reach(dt, onPeak) {
    // anticipation (squash down) → stretch up with arms → settle
    g.actT += dt
    const t = g.actT
    if (t < 0.09) g.squash = 1 - 0.07 * ease(t / 0.09)
    else if (t < 0.3) {
      const k = ease((t - 0.09) / 0.21)
      g.squash = lerp(0.93, 1.06, k)
      g.arms = k
    } else {
      if (!g.act.peaked) {
        g.act.peaked = true
        onPeak()
      }
      const k = ease(clamp01((t - 0.3) / 0.18))
      g.squash = lerp(1.06, 1, k)
      g.arms = lerp(1, g.act.type === 'hang' ? 0 : 0.35, k)
      if (t >= 0.48) return true
    }
    return false
  }
  function updateGuddu(dt) {
    if (!g.act) nextAct()
    const dx = g.target - g.x
    if (Math.abs(dx) > 1) {
      g.moving = true
      g.face = dx > 0 ? 1 : -1
      const speed = WALK * (g.mood === 'alarm' ? 1.35 : 1)
      g.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt)
      g.walkPhase += dt * (g.mood === 'alarm' ? 17 : 12)
      return
    }
    g.moving = false
    if (!g.act) {
      g.squash = lerp(g.squash, 1, 0.2)
      g.arms = lerp(g.arms, 0, 0.15)
      return
    }
    const a = g.act
    if (a.type === 'hang') {
      if (a.phase === 'toBasket') {
        // quick dip to pick it up
        if (reachDown(dt)) {
          a.phase = 'toSlot'
          g.actT = 0
          const it = sim.state.items.find((i) => i.id === a.id)
          carried.add(a.id)
          g.carry = { id: a.id, wet: it.wet }
          const slot = predictSlot()
          if (slot === null) {
            carried.delete(a.id)
            g.carry = null
            g.act = null
            return
          }
          a.slot = slot
          g.target = SLOT_X[slot]
        }
      } else if (a.phase === 'toSlot') {
        if (
          reach(dt, () => {
            sim.state = hang(sim.state, a.id)
            carried.delete(a.id)
            g.carry = null
            burst(SLOT_X[a.slot], lineY(SLOT_X[a.slot]) + 8, '#FFFBF3', 6)
          })
        ) {
          g.act = null
          g.actT = 0
        }
      }
    } else if (a.phase === 'toLine') {
      if (
        reach(dt, () => {
          const it = sim.state.items.find((i) => i.id === a.id)
          if (it.at !== 'line') return
          const wet = it.wet
          sim.state = takeIn(sim.state, a.id)
          carried.add(a.id)
          g.carry = { id: a.id, wet }
        })
      ) {
        a.phase = 'toBasketDrop'
        g.actT = 0
        g.target = BASKET_X + 24
      }
    } else if (a.phase === 'toBasketDrop') {
      if (reachDown(dt)) {
        carried.delete(a.id)
        const it = sim.state.items.find((i) => i.id === a.id)
        if (it && it.wet <= DRY_EPS) addFloat(labels.collected ?? '✓', BASKET_X, FLOOR - 64, '#0A6E40')
        g.carry = null
        g.act = null
        g.actT = 0
      }
    }
  }
  function reachDown(dt) {
    g.actT += dt
    const t = g.actT
    g.squash = t < 0.12 ? lerp(1, 0.9, ease(t / 0.12)) : lerp(0.9, 1, ease(clamp01((t - 0.12) / 0.14)))
    return t >= 0.26
  }
  function predictSlot() {
    const used = new Set(sim.state.items.filter((i) => i.at === 'line').map((i) => i.slot))
    for (let s = 0; s < SLOTS; s++) if (!used.has(s)) return s
    return null
  }

  // ── effects ──
  function burst(x, y, color, n) {
    if (reduced) return
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n
      const p = spawn(pool, SPARK, x, y, Math.cos(a) * 60, Math.sin(a) * 60 - 20, 0.45, 2)
      if (p) p.color = color
    }
  }
  function addFloat(text, x, y, color) {
    floats.push({ text, x, y, life: 1.3, color })
  }

  // ── fixed-step update ──
  function update(dt) {
    realTime += dt
    const st = sim.state
    const prev = st.items.map((i) => i.wet)
    const prevIn = st.items.map((i) => i.inRain)
    sim.state = step(st, hours, dt / SEC_PER_HOUR)
    const s = sim.state
    const t = s.t
    const raining = isRainingAt(hours, t)
    const alert = rainAlert(hours, t)

    // mood
    g.mood = alert ? (s.items.some((i) => i.at === 'line') ? 'alarm' : 'happy') : 'happy'
    if (raining && s.items.some((i) => i.at === 'line')) g.mood = 'sad'

    // events: dried / soaked
    s.items.forEach((it, k) => {
      if (it.at !== 'line') return
      const x = SLOT_X[it.slot]
      if (prev[k] > DRY_EPS && it.wet <= DRY_EPS) {
        burst(x, lineY(x) + 30, '#FFB81C', 10)
        addFloat(labels.dry ?? 'Dry!', x, lineY(x) - 10, '#0A6E40')
        onEvent?.('dry', it.id)
      }
      if (!prevIn[k] && it.inRain) onEvent?.('soaked', it.id)
    })
    if (raining && !wasRaining) {
      onEvent?.('rainStart')
      if (!reduced) {
        shake = 0.25
        flash = 0.14
      }
    }
    wasRaining = raining

    // weather smoothing (anticipation: the sky darkens as rain gets close)
    const target = raining ? 1 : alert ? 0.25 + 0.6 * (1 - alert.inHours / ALERT_LEAD_H) : 0
    storm += (target - storm) * Math.min(1, dt * 2)
    const fogT = level.fog && t >= level.fog[0] && t < level.fog[1] ? 1 : 0
    fog += (fogT - fog) * Math.min(1, dt * 1.2)
    shake = Math.max(0, shake - dt)
    flash = Math.max(0, flash - dt)

    // particles
    const wind = (level.wind ?? 8) / 22
    if (raining) {
      const n = reduced ? 1 : 4
      for (let i = 0; i < n; i++) spawn(pool, RAIN, Math.random() * (W + 80) - 40, -10, -40 - wind * 120, 520 + Math.random() * 120, 1.2)
    }
    s.items.forEach((it) => {
      if (it.at !== 'line') return
      const x = SLOT_X[it.slot]
      const y0 = lineY(x)
      if (it.wet > 0.25 && Math.random() < it.wet * dt * (reduced ? 2 : 6)) {
        spawn(pool, DRIP, x + (Math.random() - 0.5) * 30, y0 + GARMENT_H[it.id] - 2, 0, 30, 1.2, 1.6)
      }
      const rate = dryFractionPerHour(hours, t, it.fabric)
      if (!reduced && !raining && it.wet > 0.15 && rate > 0.25 && Math.random() < dt * 2.2) {
        spawn(pool, STEAM, x + (Math.random() - 0.5) * 26, y0 + 18, (Math.random() - 0.5) * 6 - wind * 8, -16, 1.6, 3 + Math.random() * 3)
      }
    })
    for (const p of pool) {
      if (!p.on) continue
      p.life -= dt
      if (p.life <= 0) {
        p.on = false
        continue
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.kind === DRIP || p.kind === SPARK) p.vy += 420 * dt
      if (p.kind === STEAM) p.size += dt * 4
      if ((p.kind === RAIN || p.kind === DRIP) && p.y >= FLOOR - 4 + (p.kind === RAIN ? Math.random() * 30 : 0)) {
        p.on = false
        if (!reduced && Math.random() < 0.5) spawn(pool, SPLASH, p.x, p.y, 0, 0, 0.22, 1)
      }
    }
    for (let i = floats.length - 1; i >= 0; i--) {
      floats[i].life -= dt
      floats[i].y -= dt * 22
      if (floats[i].life <= 0) floats.splice(i, 1)
    }

    updateGuddu(dt)

    hudClock += dt
    if (hudClock > 0.1) emitHud()

    if (s.over && !ended && !g.act && !queue.length) {
      ended = true
      emitHud(true)
      onEnd?.(s)
    }
  }

  function emitHud(force) {
    if (!force && hudClock <= 0.1) return
    hudClock = 0
    const s = sim.state
    onHud?.({
      t: s.t,
      alert: rainAlert(hours, s.t),
      raining: isRainingAt(hours, s.t),
      items: s.items.map((i) => ({ id: i.id, at: i.at, wet: i.wet, soaked: i.soaked })),
      busy: [...queue.map((q) => q.id), ...(g.act ? [g.act.id] : [])],
    })
  }

  // ── draw ──
  function draw() {
    const s = sim.state
    const t = s.t
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    const sx = shake > 0 ? (Math.random() - 0.5) * 6 * (shake / 0.25) * scale : 0
    const sy = shake > 0 ? (Math.random() - 0.5) * 4 * (shake / 0.25) * scale : 0
    ctx.setTransform(scale, 0, 0, scale, sx, sy)

    // sky
    let [top, bottom] = skyAt(t)
    top = mix(top, '#59607E', storm * 0.75)
    bottom = mix(bottom, '#9FA6BE', storm * 0.7)
    const sky = ctx.createLinearGradient(0, 0, 0, FLOOR)
    sky.addColorStop(0, top)
    sky.addColorStop(1, bottom)
    ctx.fillStyle = sky
    ctx.fillRect(-10, -10, W + 20, H + 20)

    // sun on its arc
    const k = clamp01((t - 7) / 10.5)
    const sunX = lerp(18, 342, k)
    const sunY = 150 - 118 * Math.sin(Math.PI * k)
    const sunA = 1 - Math.max(storm, fog * 0.8) * 0.85
    ctx.globalAlpha = sunA
    ctx.fillStyle = 'rgba(255,231,168,0.55)'
    ctx.beginPath()
    ctx.arc(sunX, sunY, 26 + (reduced ? 0 : Math.sin(realTime * 2) * 2), 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#FFB81C'
    ctx.beginPath()
    ctx.arc(sunX, sunY, 16, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1

    // clouds (more and darker with storm)
    const wind = (level.wind ?? 8) / 22
    for (const c of cloudSeed) {
      const x = ((c.x + realTime * (6 + wind * 26) * c.s) % (W + 120)) - 60
      drawCloud(ctx, x, c.y, c.s, mix('#FFFFFF', '#6E7591', storm))
    }
    if (storm > 0.05) {
      ctx.globalAlpha = storm
      for (let i = 0; i < 4; i++) drawCloud(ctx, i * 100 - 20 + Math.sin(realTime * 0.3 + i) * 8, 18 + (i % 2) * 10, 1.25, '#5B6180')
      ctx.globalAlpha = 1
    }

    // static layer
    ctx.setTransform(1, 0, 0, 1, sx, sy)
    ctx.drawImage(bg, 0, 0)
    ctx.setTransform(scale, 0, 0, scale, sx, sy)

    // fog, heavy layer: hides the city and sun, not the play area
    if (fog > 0.02) {
      ctx.fillStyle = `rgba(226,229,238,${0.62 * fog})`
      ctx.fillRect(-10, -10, W + 20, H + 20)
    }

    // line
    ctx.strokeStyle = '#4B5170'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    for (let x = POLE_L; x <= POLE_R; x += 6) (x === POLE_L ? ctx.moveTo : ctx.lineTo).call(ctx, x, lineY(x))
    ctx.stroke()

    // garments on the line, swaying like pendulums from their pegs
    for (const it of s.items) {
      if (it.at !== 'line' || carried.has(it.id)) continue
      const x = SLOT_X[it.slot]
      const y = lineY(x)
      const amp = reduced ? 0 : 0.035 + wind * 0.08 + storm * 0.05
      const ang = Math.sin(realTime * (1.4 + wind) + it.slot * 1.7) * amp
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(ang)
      drawGarment(ctx, it.id, it.wet, realTime + it.slot, it.wet <= DRY_EPS)
      ctx.restore()
      drawPeg(ctx, x - 12, y + 1)
      drawPeg(ctx, x + 12, y + 1)
      // progress pill
      const pw = 40
      const py = y + GARMENT_H[it.id] + 8
      ctx.fillStyle = 'rgba(20,25,56,0.25)'
      ctx.beginPath()
      ctx.roundRect(x - pw / 2, py, pw, 5, 2.5)
      ctx.fill()
      ctx.fillStyle = it.wet <= DRY_EPS ? COLORS.sabz : it.inRain ? '#E2412B' : COLORS.paper
      ctx.beginPath()
      ctx.roundRect(x - pw / 2, py, it.wet <= DRY_EPS ? pw : Math.max(5, pw * Math.min(0.99, 1 - it.wet)), 5, 2.5)
      ctx.fill()
    }

    drawBasket(ctx, s.items.map((i) => ({ ...i, carried: carried.has(i.id) })))
    drawGuddu(ctx, { ...g, carry: g.carry && { ...g.carry, wet: g.carry.wet } }, realTime)

    // particles
    for (const p of pool) {
      if (!p.on) continue
      const a = p.life / p.max
      if (p.kind === RAIN) {
        ctx.strokeStyle = 'rgba(214,226,255,0.75)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(p.x + p.vx * 0.02, p.y + p.vy * 0.02)
        ctx.stroke()
      } else if (p.kind === SPLASH) {
        ctx.strokeStyle = `rgba(214,226,255,${a})`
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.ellipse(p.x, p.y, 6 * (1 - a) + 1, 1.6 * (1 - a) + 0.4, 0, 0, Math.PI * 2)
        ctx.stroke()
      } else if (p.kind === DRIP) {
        ctx.fillStyle = `rgba(29,47,208,${0.55 * a + 0.2})`
        ctx.beginPath()
        ctx.ellipse(p.x, p.y, 1.3, 2.2, 0, 0, Math.PI * 2)
        ctx.fill()
      } else if (p.kind === STEAM) {
        ctx.fillStyle = `rgba(255,255,255,${0.32 * a})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fill()
      } else if (p.kind === SPARK) {
        ctx.fillStyle = p.color || '#FFB81C'
        ctx.globalAlpha = a
        ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3)
        ctx.globalAlpha = 1
      }
    }

    // fog, light layer in front so the clothes and Guddu stay readable
    if (fog > 0.02) {
      ctx.fillStyle = `rgba(226,229,238,${0.22 * fog})`
      ctx.fillRect(-10, -10, W + 20, H + 20)
    }
    // evening warmth
    if (t > 15.5) {
      ctx.fillStyle = `rgba(240,125,26,${Math.min(0.14, (t - 15.5) * 0.08)})`
      ctx.fillRect(-10, -10, W + 20, H + 20)
    }
    // float texts
    ctx.textAlign = 'center'
    ctx.font = '800 13px "Bricolage Grotesque Variable", system-ui, sans-serif'
    for (const f of floats) {
      ctx.globalAlpha = Math.min(1, f.life * 2)
      ctx.lineWidth = 3
      ctx.strokeStyle = '#FFFBF3'
      ctx.strokeText(f.text, f.x, f.y)
      ctx.fillStyle = f.color
      ctx.fillText(f.text, f.x, f.y)
      ctx.globalAlpha = 1
    }
    if (flash > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.fillStyle = `rgba(255,255,255,${(flash / 0.14) * 0.55})`
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame)
    if (!last) last = now
    let dt = (now - last) / 1000
    last = now
    if (paused) return
    dt = Math.min(dt, 0.1) // no spiral of death after a slow frame
    acc += dt
    while (acc >= STEP) {
      update(STEP)
      acc -= STEP
    }
    draw()
  }

  // ── input: tap a garment on the line, or the basket ──
  function onPointer(e) {
    const rect = canvas.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * W
    const y = ((e.clientY - rect.top) / rect.height) * H
    for (const it of sim.state.items) {
      if (it.at !== 'line') continue
      const sx = SLOT_X[it.slot]
      const sy = lineY(sx)
      if (Math.abs(x - sx) < 34 && y > sy - 14 && y < sy + GARMENT_H[it.id] + 18) return enqueue('take', it.id)
    }
    // generous target: the basket and the floor around it (fingers are not precise)
    if (x < BASKET_X + 48 && y > FLOOR - 72) {
      const next = sim.state.items.find((i) => i.at === 'basket' && i.wet > DRY_EPS && !queue.some((q) => q.id === i.id) && g.act?.id !== i.id)
      if (next) enqueue('hang', next.id)
    }
  }

  const ro = new ResizeObserver(() => {
    resize()
    if (paused || ended) draw()
  })
  ro.observe(canvas)
  resize()
  canvas.addEventListener('pointerdown', onPointer)
  const onVis = () => {
    if (document.hidden) paused = true
  }
  document.addEventListener('visibilitychange', onVis)
  raf = requestAnimationFrame(frame)
  emitHud(true)

  return {
    hang: (id) => enqueue('hang', id),
    take: (id) => enqueue('take', id),
    pause() {
      paused = true
    },
    resume() {
      paused = false
      last = 0
    },
    get paused() {
      return paused
    },
    get state() {
      return sim.state
    },
    destroy() {
      cancelAnimationFrame(raf)
      ro.disconnect()
      canvas.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('visibilitychange', onVis)
    },
    // test hook: jump the clock (used by e2e to keep runs short)
    _skip(hoursAhead) {
      const n = Math.round((hoursAhead * SEC_PER_HOUR) / STEP)
      for (let i = 0; i < n; i++) update(STEP)
    },
  }
}

function drawCloud(ctx, x, y, s, color) {
  ctx.fillStyle = color
  for (const [dx, dy, rx, ry] of [[0, 0, 26, 10], [14, -7, 16, 11], [-12, -4, 12, 8]]) {
    ctx.beginPath()
    ctx.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, Math.PI * 2)
    ctx.fill()
  }
}
