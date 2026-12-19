// "Ek din, ek chhat" in real 3D (three.js / WebGL).
//
// Lazy-loaded by StoryScroll only on the landing page, only when WebGL is
// available and the user has not asked for reduced motion. Scroll progress
// p (0 → 1) is the day: dhund at 7 AM → the sun becomes the Dhoop-meter →
// washing dries as the sun crosses → school uniform → evening smog → night
// over the city. A damped camera flies a smooth spline through the scene.
// The loop only runs while the story is on screen.
import {
  AmbientLight, BoxGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry,
  DirectionalLight, DoubleSide, Float32BufferAttribute, Fog, Group, HemisphereLight, InstancedMesh,
  Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PCFShadowMap, PerspectiveCamera,
  PlaneGeometry, Points, PointsMaterial, QuadraticBezierCurve3, RGBADepthPacking, RepeatWrapping, Scene, ShaderMaterial, BackSide,
  SphereGeometry, SRGBColorSpace, TubeGeometry, Vector3, WebGLRenderer, BufferGeometry,
  NeutralToneMapping,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const C = {
  neel: '#1D2FD0', neelDeep: '#0E1A6B', dhoop: '#FFB81C', dhoopSoft: '#FFE7A8', cream: '#FFF4E2',
  paper: '#FFFBF3', ink: '#141938', blush: '#FFDCC9', sabz: '#12A05E', narangi: '#F07D1A', mirch: '#E2412B',
}

const clamp01 = (x) => Math.min(1, Math.max(0, x))
const smooth = (a, b, p) => {
  const x = clamp01((p - a) / (b - a))
  return x * x * (3 - 2 * x)
}

// ── Time-of-day keyframes (p → sky, fog, light) ─────────────────────
const SKY = [
  { p: 0.0, sky: '#DDE3EC', fog: '#E7EAF0', near: 0.5, far: 13, sun: 0.15, sunCol: '#FFF4E2', hemi: 1.1, hemiSky: '#EEF2FA', hemiGround: '#C8BFAF' },
  { p: 0.2, sky: '#CFE2FF', fog: '#DCE8FB', near: 20, far: 95, sun: 2.9, sunCol: '#FFF1D2', hemi: 0.75, hemiSky: '#DCEBFF', hemiGround: '#D8C6A8' },
  { p: 0.46, sky: '#B9D3FF', fog: '#CFE0FA', near: 25, far: 110, sun: 3.3, sunCol: '#FFF6E4', hemi: 0.75, hemiSky: '#DCEBFF', hemiGround: '#D8C6A8' },
  { p: 0.64, sky: '#FFD6B0', fog: '#F6D2B5', near: 18, far: 90, sun: 2.0, sunCol: '#FFC27A', hemi: 0.9, hemiSky: '#FFE2C8', hemiGround: '#C9A98A' },
  { p: 0.77, sky: '#C2A585', fog: '#B99D7E', near: 4, far: 40, sun: 0.9, sunCol: '#FF9450', hemi: 0.8, hemiSky: '#D6BFA2', hemiGround: '#8C7A66' },
  { p: 0.92, sky: '#0E1A6B', fog: '#121F6E', near: 20, far: 95, sun: 0.0, sunCol: '#FF9450', hemi: 0.45, hemiSky: '#3346E0', hemiGround: '#141938' },
]
function skyAt(p) {
  let i = 0
  while (i < SKY.length - 2 && p > SKY[i + 1].p) i++
  const a = SKY[i]
  const b = SKY[i + 1]
  const k = smooth(a.p, b.p, p)
  const col = (x, y) => new Color(x).lerp(new Color(y), k)
  const num = (x, y) => x + (y - x) * k
  return {
    sky: col(a.sky, b.sky), fog: col(a.fog, b.fog), near: num(a.near, b.near), far: num(a.far, b.far),
    sun: num(a.sun, b.sun), sunCol: col(a.sunCol, b.sunCol), hemi: num(a.hemi, b.hemi),
    hemiSky: col(a.hemiSky, b.hemiSky), hemiGround: col(a.hemiGround, b.hemiGround),
  }
}

// ── Camera path: positions and look targets at key moments ──────────
const CAM_KEYS = [0, 0.15, 0.33, 0.55, 0.7, 0.86, 1]
const CAM_POS = [
  [2.6, 4.6, 10.4], [-1.0, 2.6, 8.8], [-3.4, 3.4, 9.8], [3.8, 3.0, 8.8], [-1.6, 2.9, 9.6], [0, 9.5, 15.5], [0, 12.5, 18.5],
].map((v) => new Vector3(...v))
const CAM_LOOK = [
  [0, 2.1, 0], [-1.4, 6.6, -8], [-0.2, 1.5, 1], [0.3, 1.55, 1], [5.2, 3.6, -12], [0, -1.2, -12], [0, -2.4, -16],
].map((v) => new Vector3(...v))
const posCurve = new CatmullRomCurve3(CAM_POS, false, 'centripetal')
const lookCurve = new CatmullRomCurve3(CAM_LOOK, false, 'centripetal')
function camU(p) {
  // map story progress to curve parameter (keys are evenly spaced on the curve)
  let i = 0
  while (i < CAM_KEYS.length - 2 && p > CAM_KEYS[i + 1]) i++
  const k = smooth(CAM_KEYS[i], CAM_KEYS[i + 1], p)
  return (i + k) / (CAM_KEYS.length - 1)
}

// ── Small canvas textures ───────────────────────────────────────────
function canvasTex(w, h, draw, color = true) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new CanvasTexture(c)
  if (color) t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}
const jaaliTex = () => {
  const t = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = C.neelDeep
    g.fillRect(0, 0, w, h)
    g.strokeStyle = C.dhoop
    g.lineWidth = 9
    g.beginPath()
    g.moveTo(64, 14); g.lineTo(110, 64); g.lineTo(64, 114); g.lineTo(18, 64); g.closePath()
    g.stroke()
    g.fillStyle = C.dhoop
    g.beginPath(); g.arc(64, 64, 7, 0, Math.PI * 2); g.fill()
  })
  t.wrapS = t.wrapT = RepeatWrapping
  return t
}
const floorTex = () => {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#EADBC3'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = 'rgba(120,96,70,0.18)'
    g.lineWidth = 3
    for (let i = 0; i <= 4; i++) {
      g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke()
      g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke()
    }
  })
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(4, 4)
  return t
}
const niwarTex = () => {
  const t = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#F4E4C4'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#D9A441'
    for (let i = 0; i < 8; i++) { g.fillRect(i * 16, 0, 8, h) }
    g.fillStyle = 'rgba(29,47,208,0.55)'
    for (let i = 0; i < 8; i++) { g.fillRect(0, i * 16, w, 6) }
  })
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(3, 5)
  return t
}

// Cloth silhouettes as alpha maps (white = cloth).
const SHAPES = {
  kurta: (g, w, h) => {
    g.beginPath()
    g.moveTo(w * 0.3, 0); g.lineTo(w * 0.7, 0); g.lineTo(w, h * 0.12); g.lineTo(w * 0.9, h * 0.25)
    g.lineTo(w * 0.76, h * 0.18); g.lineTo(w * 0.78, h); g.lineTo(w * 0.22, h); g.lineTo(w * 0.24, h * 0.18)
    g.lineTo(w * 0.1, h * 0.25); g.lineTo(0, h * 0.12); g.closePath(); g.fill()
  },
  jeans: (g, w, h) => {
    g.beginPath()
    g.moveTo(w * 0.08, 0); g.lineTo(w * 0.92, 0); g.lineTo(w, h); g.lineTo(w * 0.58, h)
    g.lineTo(w * 0.5, h * 0.32); g.lineTo(w * 0.42, h); g.lineTo(0, h); g.closePath(); g.fill()
  },
  dupatta: (g, w, h) => {
    g.fillRect(0, 0, w, h * 0.96)
    for (let x = 4; x < w; x += 12) g.fillRect(x, h * 0.96, 5, h * 0.04) // fringe
  },
  uniform: (g, w, h) => SHAPES.kurta(g, w, h * 0.75),
}
const shapeTex = (kind) => canvasTex(128, 192, (g, w, h) => { g.fillStyle = '#fff'; SHAPES[kind](g, w, h) }, false)

// ── Scene ───────────────────────────────────────────────────────────
export function createStory3D(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' })
  // Adaptive quality: start sharp, step the resolution down if a phone
  // can't keep ~30 fps.
  const RATIOS = [1.75, 1.35, 1, 0.8].filter((r, i) => i > 0 || (window.devicePixelRatio || 1) >= 1.75)
  let ratioStep = 0
  const baseRatio = () => Math.min(window.devicePixelRatio || 1, RATIOS[ratioStep])
  renderer.setPixelRatio(baseRatio())
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  // neutral tone mapping keeps the brand colours but rolls off highlights softly
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1.05

  const scene = new Scene()
  scene.background = new Color(SKY[0].sky)
  scene.fog = new Fog(SKY[0].fog, SKY[0].near, SKY[0].far)
  const camera = new PerspectiveCamera(46, 1, 0.1, 400)
  camera.position.copy(CAM_POS[0])
  const look = CAM_LOOK[0].clone()

  // Sky dome: a soft vertical gradient instead of a flat colour
  const skyUniforms = { top: { value: new Color(SKY[0].sky) }, bottom: { value: new Color(SKY[0].fog) } }
  const dome = new Mesh(
    new SphereGeometry(190, 32, 16),
    new ShaderMaterial({
      uniforms: skyUniforms,
      side: BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: 'varying float vY; void main(){ vY = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: [
        'uniform vec3 top;',
        'uniform vec3 bottom;',
        'varying float vY;',
        'void main() {',
        '  float k = smoothstep(-0.05, 0.55, vY);',
        '  gl_FragColor = vec4(mix(bottom, top, k), 1.0);',
        '  #include <colorspace_fragment>',
        '}',
      ].join('\n'),
    }),
  )
  scene.add(dome)

  // Two patang (kites) for the daytime sky
  const kites = []
  for (const [x, y, z, col] of [[-7.5, 8.6, -18, C.mirch], [5.5, 10.8, -24, C.neel]]) {
    const k = new Group()
    const body = new Mesh(new PlaneGeometry(1.2, 1.2), new MeshBasicMaterial({ color: col, side: DoubleSide, fog: false }))
    body.rotation.z = Math.PI / 4
    const tail = new Mesh(new PlaneGeometry(0.08, 1.6), new MeshBasicMaterial({ color: C.dhoop, side: DoubleSide, fog: false }))
    tail.position.y = -1.3
    k.add(body, tail)
    k.position.set(x, y, z)
    k.userData.base = new Vector3(x, y, z)
    scene.add(k)
    kites.push(k)
  }

  const hemi = new HemisphereLight('#EEF2FA', '#C8BFAF', 1.1)
  scene.add(hemi)
  const ambient = new AmbientLight('#ffffff', 0.15)
  scene.add(ambient)
  const sunLight = new DirectionalLight('#FFF1D2', 2.4)
  sunLight.castShadow = true
  sunLight.shadow.mapSize.set(1024, 1024)
  Object.assign(sunLight.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 90 })
  sunLight.shadow.bias = -0.0008
  sunLight.shadow.normalBias = 0.03
  scene.add(sunLight, sunLight.target)
  // cool back light: outlines the clothes and walls against the sky
  const rim = new DirectionalLight('#BFD4FF', 0.7)
  rim.position.set(2, 5, -8)
  scene.add(rim)

  const mat = (color, extra = {}) => new MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...extra })
  const add = (mesh, cast = true, receive = true) => {
    mesh.castShadow = cast
    mesh.receiveShadow = receive
    scene.add(mesh)
    return mesh
  }

  // Rooftop slab + parapet (munder) with jaali
  const floor = add(new Mesh(new BoxGeometry(14, 0.4, 14), mat('#ffffff', { map: floorTex() })), false, true)
  floor.position.y = -0.2
  const body = add(new Mesh(new BoxGeometry(14, 10, 14), mat('#F1D3BC')), false, true)
  body.position.y = -5.4
  const jt = jaaliTex()
  const wallMat = mat('#ffffff', { map: jt })
  const capMat = mat(C.dhoop, { roughness: 0.6 })
  const walls = [
    [0, -6.85, 14, 0.3], [0, 6.85, 14, 0.3], [-6.85, 0, 0.3, 14], [6.85, 0, 0.3, 14],
  ]
  for (const [x, z, w, d] of walls) {
    const m = new Mesh(new BoxGeometry(w, 1.1, d), wallMat.clone())
    m.material.map = jt.clone()
    m.material.map.needsUpdate = true
    m.material.map.repeat.set(Math.max(w, d) / 0.9, 1.2)
    m.position.set(x, 0.55, z)
    add(m)
    const cap = add(new Mesh(new RoundedBoxGeometry(w + 0.12, 0.16, d + 0.12, 2, 0.06), capMat))
    cap.position.set(x, 1.16, z)
  }

  // Mumty (stair room) with a neel door, and the black water tank on top
  const mumty = add(new Mesh(new RoundedBoxGeometry(2.6, 2.6, 2.6, 3, 0.12), mat(C.blush)))
  mumty.position.set(-5, 1.3, -5)
  const door = add(new Mesh(new BoxGeometry(1.1, 2, 0.06), mat(C.neel)), false)
  door.position.set(-4.6, 1.0, -3.68)
  const tank = add(new Mesh(new CylinderGeometry(0.85, 0.85, 1.5, 28), mat('#22263A', { roughness: 0.5 })))
  tank.position.set(-5, 3.35, -5)
  const lid = add(new Mesh(new CylinderGeometry(0.35, 0.35, 0.14, 20), mat('#22263A')))
  lid.position.set(-5, 4.15, -5)
  for (const y of [2.9, 3.35, 3.8]) {
    const rib = add(new Mesh(new CylinderGeometry(0.87, 0.87, 0.05, 28), mat('#353A52')), false)
    rib.position.set(-5, y, -5)
  }

  // Charpai (woven bed) in the corner
  const charpai = new Group()
  const wood = mat('#9A5B2A', { roughness: 0.7 })
  const top = new Mesh(new RoundedBoxGeometry(1.4, 0.1, 2.3, 2, 0.04), mat('#ffffff', { map: niwarTex() }))
  top.position.y = 0.55
  charpai.add(top)
  for (const [x, z] of [[-0.66, -1.1], [0.66, -1.1], [-0.66, 1.1], [0.66, 1.1]]) {
    const leg = new Mesh(new CylinderGeometry(0.07, 0.06, 0.55, 8), wood)
    leg.position.set(x, 0.27, z)
    charpai.add(leg)
  }
  charpai.traverse((o) => { o.castShadow = true; o.receiveShadow = true })
  charpai.position.set(4.6, 0, -3.6)
  charpai.rotation.y = 0.25
  scene.add(charpai)

  // Gamlay (flower pots) along the front wall
  for (const [x, col] of [[-5.6, C.narangi], [-4.7, C.sabz], [5.4, C.narangi]]) {
    const pot = add(new Mesh(new CylinderGeometry(0.28, 0.2, 0.45, 14), mat('#C2603A')))
    pot.position.set(x, 0.22, 6.2)
    const plant = add(new Mesh(new SphereGeometry(0.36, 14, 10), mat(col === C.sabz ? '#2E8B57' : '#3E9B5F')))
    plant.position.set(x, 0.66, 6.2)
    const flower = add(new Mesh(new SphereGeometry(0.1, 8, 6), mat(col)), false)
    flower.position.set(x + 0.12, 0.95, 6.3)
  }

  // Clothesline: two poles + a sagging rope
  const poleMat = mat(C.ink, { roughness: 0.5 })
  for (const x of [-4, 4]) {
    const pole = add(new Mesh(new CylinderGeometry(0.06, 0.06, 2.8, 10), poleMat))
    pole.position.set(x, 1.4, 1)
  }
  const ropeCurve = new QuadraticBezierCurve3(new Vector3(-4, 2.72, 1), new Vector3(0, 2.25, 1), new Vector3(4, 2.72, 1))
  add(new Mesh(new TubeGeometry(ropeCurve, 40, 0.022, 6, false), mat('#2A2F45')), true, false)
  const ropeY = (x) => ropeCurve.getPoint((x + 4) / 8).y

  // Clothes: shaped, waving planes. Wet = darker, heavier (less sway).
  const clothes = []
  // Each cloth gets real volume: a body bulge (a kurta is round, jeans have
  // two round legs) plus soft vertical folds that deepen towards the hem.
  const BULGE = { kurta: 0.22, uniform: 0.2, jeans: 0.13, dupatta: 0 }
  function restZ(kind, x, y, w, h) {
    const hang = -y / h
    const u = (2 * x) / w // -1 … 1 across the cloth
    let z = 0
    if (kind === 'jeans') {
      const leg = Math.min(Math.abs(u + 0.5), Math.abs(u - 0.5)) * 2 // 0 at each leg centre
      z += BULGE.jeans * Math.max(0, 1 - leg * leg) * (0.5 + 0.5 * hang)
    } else {
      z += BULGE[kind] * Math.max(0, 1 - u * u) * (1 - 0.35 * hang)
    }
    const folds = kind === 'dupatta' ? 0.08 : 0.05
    z += Math.sin(u * (kind === 'dupatta' ? 9 : 6) + 0.7) * folds * (0.25 + hang)
    return z
  }
  function makeCloth(kind, x, w, h, wet, dry, key) {
    const geo = new PlaneGeometry(w, h, 18, 22)
    geo.translate(0, -h / 2, 0)
    const alphaMap = shapeTex(kind)
    const m = new MeshPhysicalMaterial({
      color: wet, side: DoubleSide, alphaMap, alphaTest: 0.5, roughness: 0.9,
      sheen: 1, sheenRoughness: 0.55, sheenColor: new Color('#ffffff').multiplyScalar(0.35),
    })
    const mesh = new Mesh(geo, m)
    mesh.customDepthMaterial = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, alphaMap, alphaTest: 0.5 })
    mesh.castShadow = true
    mesh.position.set(x, ropeY(x) + 0.02, 1)
    scene.add(mesh)
    // pegs
    for (const dx of [-w * 0.32, w * 0.32]) {
      const peg = add(new Mesh(new RoundedBoxGeometry(0.07, 0.18, 0.07, 1, 0.025), mat('#D98E00')), false)
      peg.position.set(x + dx, ropeY(x + dx) - 0.02, 1)
      mesh.userData.pegs = [...(mesh.userData.pegs || []), peg]
    }
    const base = Float32Array.from(geo.attributes.position.array)
    const rest = new Float32Array(base.length / 3)
    for (let i = 0; i < rest.length; i++) rest[i] = restZ(kind, base[i * 3], base[i * 3 + 1], w, h)
    // drips under each wet cloth
    const n = 7
    const dgeo = new BufferGeometry()
    const dp = new Float32Array(n * 3)
    const seeds = []
    for (let i = 0; i < n; i++) seeds.push({ x: (Math.random() - 0.5) * w * 0.7, t: Math.random() })
    dgeo.setAttribute('position', new Float32BufferAttribute(dp, 3))
    const drips = new Points(dgeo, new PointsMaterial({ color: '#4FA8FF', size: 0.07, transparent: true, opacity: 0.9, depthWrite: false }))
    scene.add(drips)
    mesh.receiveShadow = true
    const c = { mesh, geo, base, rest, wet: new Color(wet), dry: new Color(dry), key, x, h, drips, seeds, phase: Math.random() * 6 }
    clothes.push(c)
    return c
  }
  makeCloth('dupatta', -2.8, 0.75, 1.75, '#8A2B4F', '#E2577F', 'd1')
  makeCloth('kurta', -1.2, 1.15, 1.45, '#0B4A2E', '#14A862', 'd2')
  makeCloth('jeans', 0.55, 0.9, 1.5, '#0E1A6B', '#3B55E6', 'd3')
  const uniform = makeCloth('uniform', 2.45, 1.05, 1.3, '#E2E5EE', '#FFFFFF', 'uni')

  // Neighbourhood: other rooftops (instanced), their tanks, and night lights
  const N = 70
  const houses = new InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.04), mat('#ffffff'), N)
  const tanks = new InstancedMesh(new CylinderGeometry(0.6, 0.6, 1.1, 14), mat('#22263A'), N)
  houses.receiveShadow = true
  const dummy = new Object3D()
  const palette = ['#F4D9B8', '#FFDCC9', '#E8E1D4', '#CFE0F5', '#F1C9A5', '#E3D3F0', '#FFF4E2']
  const lights = []
  let rnd = 7
  const rand = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647)
  let placed = 0
  for (let i = 0; placed < N && i < 400; i++) {
    const ang = rand() * Math.PI * 2
    const dist = 14 + rand() * 52
    const x = Math.cos(ang) * dist
    const z = Math.sin(ang) * dist
    const w = 5 + rand() * 7
    const d = 5 + rand() * 7
    const hgt = 6 + rand() * 4.5 // tops between -4.5 and 0
    dummy.position.set(x, hgt / 2 - 10.5, z)
    dummy.scale.set(w, hgt, d)
    dummy.rotation.y = (rand() - 0.5) * 0.3
    dummy.updateMatrix()
    houses.setMatrixAt(placed, dummy.matrix)
    houses.setColorAt(placed, new Color(palette[placed % palette.length]))
    dummy.position.set(x + (rand() - 0.5) * w * 0.5, hgt - 10.5 + 0.55, z + (rand() - 0.5) * d * 0.5)
    dummy.scale.set(1, 1, 1)
    dummy.updateMatrix()
    tanks.setMatrixAt(placed, dummy.matrix)
    for (let k = 0; k < 6; k++) lights.push(x + (rand() - 0.5) * w * 0.9, hgt - 10.5 + 0.3, z + (rand() - 0.5) * d * 0.9)
    placed++
  }
  scene.add(houses, tanks)
  const cityLights = new Points(
    new BufferGeometry().setAttribute('position', new Float32BufferAttribute(lights, 3)),
    new PointsMaterial({ color: C.dhoopSoft, size: 0.75, transparent: true, opacity: 0, depthWrite: false }),
  )
  scene.add(cityLights)

  // Stars
  const starPos = []
  for (let i = 0; i < 260; i++) {
    const a = rand() * Math.PI * 2
    const e = 0.15 + rand() * 1.2
    starPos.push(Math.cos(a) * Math.cos(e) * 160, Math.sin(e) * 160, Math.sin(a) * Math.cos(e) * 160)
  }
  const stars = new Points(
    new BufferGeometry().setAttribute('position', new Float32BufferAttribute(starPos, 3)),
    new PointsMaterial({ color: '#FFF4E2', size: 1.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }),
  )
  scene.add(stars)

  // The sun, which becomes the Dhoop-meter: disc + 10 rays + the score
  const sun = new Group()
  const glow = new Mesh(new CircleGeometry(2.1, 40), new MeshBasicMaterial({ color: C.dhoopSoft, transparent: true, opacity: 0.3, fog: false, depthWrite: false }))
  const disc = new Mesh(new CircleGeometry(1.6, 40), new MeshBasicMaterial({ color: C.dhoop, fog: false }))
  glow.position.z = -0.08
  glow.renderOrder = 1
  disc.renderOrder = 2
  sun.add(glow, disc)
  const rays = []
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 - (i * Math.PI) / 5
    const r = new Mesh(new PlaneGeometry(0.34, 0.95), new MeshBasicMaterial({ color: C.dhoop, transparent: true, fog: false, depthWrite: false }))
    r.position.set(Math.cos(a) * 2.45, Math.sin(a) * 2.45, 0.04)
    r.renderOrder = 3
    r.rotation.z = a - Math.PI / 2
    sun.add(r)
    rays.push(r)
  }
  const scoreTex = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h)
    g.fillStyle = C.ink
    g.textAlign = 'center'
    g.font = '150px Shrikhand, serif'
    g.fillText('8', w / 2, h * 0.68)
    g.font = '800 34px "Bricolage Grotesque Variable", sans-serif'
    g.fillText('/10', w / 2, h * 0.9)
  })
  const score = new Mesh(new PlaneGeometry(2.6, 2.6), new MeshBasicMaterial({ map: scoreTex, transparent: true, fog: false, depthWrite: false }))
  score.position.z = 0.08
  score.renderOrder = 4
  sun.add(score)
  scene.add(sun)
  // redraw the "8" once the brand fonts are ready
  if (document.fonts?.load) {
    Promise.all([document.fonts.load('150px Shrikhand'), document.fonts.load('800 34px "Bricolage Grotesque Variable"')])
      .then(() => {
        const g = scoreTex.image.getContext('2d')
        const { width: w, height: h } = scoreTex.image
        g.clearRect(0, 0, w, h)
        g.fillStyle = C.ink
        g.textAlign = 'center'
        g.font = '150px Shrikhand'
        g.fillText('8', w / 2, h * 0.68)
        g.font = '800 34px "Bricolage Grotesque Variable"'
        g.fillText('/10', w / 2, h * 0.9)
        scoreTex.needsUpdate = true
      })
      .catch(() => {})
  }

  // ── State + loop ─────────────────────────────────────────────────
  let target = 0
  let p = 0
  let active = false
  let raf = 0
  let last = performance.now()
  let width = 0
  let height = 0
  const camPos = CAM_POS[0].clone()
  const tmp = new Vector3()

  function resize() {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h || (w === width && h === height)) return
    width = w
    height = h
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // portrait phones: widen the view a little so the line fits
    camera.fov = w / h < 0.7 ? 62 : 48
    // the chapter card covers the top of the frame, so shift the view:
    // the look target lands ~64% down instead of in the middle
    camera.setViewOffset(w, h * 1.28, 0, 0, w, h)
    camera.updateProjectionMatrix()
  }

  let slowEma = 1 / 60
  let frames = 0
  function frame(now) {
    raf = 0
    const raw = (now - last) / 1000
    const dt = Math.min(0.05, raw)
    last = now
    if (active && raw < 0.5) {
      slowEma += (raw - slowEma) * 0.05
      if (++frames > 90 && slowEma > 1 / 30 && ratioStep < RATIOS.length - 1) {
        ratioStep++
        renderer.setPixelRatio(baseRatio())
        width = 0 // force resize with the new ratio
        frames = 0
        slowEma = 1 / 45
      }
    }
    resize()
    // ease the story position toward the scroll position (buttery scroll)
    p += (target - p) * (1 - Math.exp(-dt * 7))
    const t = now / 1000

    // sky, fog, light
    const s = skyAt(p)
    scene.background.copy(s.sky)
    skyUniforms.top.value.copy(s.sky)
    skyUniforms.bottom.value.copy(s.fog)
    dome.position.copy(camera.position)
    kites.forEach((k, i) => {
      k.position.copy(k.userData.base)
      k.position.x += Math.sin(t * 0.6 + i * 2) * 0.8
      k.position.y += Math.sin(t * 0.9 + i) * 0.5
      k.quaternion.copy(camera.quaternion)
      k.rotateZ(Math.sin(t * 1.1 + i) * 0.25)
      k.visible = p > 0.16 && p < 0.7
    })
    scene.fog.color.copy(s.fog)
    scene.fog.near = s.near
    scene.fog.far = s.far
    hemi.intensity = s.hemi
    hemi.color.copy(s.hemiSky)
    hemi.groundColor.copy(s.hemiGround)
    sunLight.color.copy(s.sunCol)
    sunLight.intensity = s.sun

    // sun arc (east → west), the meter moment brings it close and big
    const sunT = smooth(0.02, 0.66, p)
    const ang = Math.PI * (0.08 + 0.84 * sunT)
    const set = smooth(0.79, 0.9, p)
    const meter = smooth(0.15, 0.21, p) * (1 - smooth(0.31, 0.37, p))
    sun.position.set(-Math.cos(ang) * 17, 2.5 + Math.sin(ang) * 15 - set * 16, -34)
    sun.position.lerp(tmp.set(-1.8, 8.4, -20), meter)
    sun.quaternion.copy(camera.quaternion)
    sun.scale.setScalar(1 + meter * 0.35)
    const lit = smooth(0.17, 0.3, p) * 8
    rays.forEach((r, i) => {
      const on = Math.max(clamp01(lit - i), 1 - meter)
      r.material.color.set(on > 0.5 ? C.dhoop : '#FFF4E2')
      r.material.opacity = 0.25 + 0.75 * on
      r.scale.y = 0.75 + 0.35 * on
    })
    score.material.opacity = meter
    const sunVis = 1 - smooth(0.82, 0.9, p)
    sun.visible = sunVis > 0.01
    disc.material.color.set(p > 0.68 ? '#FF9A4D' : C.dhoop)
    glow.material.opacity = 0.3 * sunVis
    sunLight.position.set(sun.position.x * 0.5, Math.max(2, sun.position.y * 0.6 + 4), sun.position.z * 0.3 + 6)
    sunLight.target.position.set(0, 0, 1)

    const night = smooth(0.84, 0.94, p)
    // clothes: drying + wind
    const dryness = { d1: smooth(0.35, 0.42, p), d2: smooth(0.36, 0.46, p), d3: smooth(0.38, 0.53, p), uni: 0 }
    const uniIn = smooth(0.55, 0.61, p)
    uniform.mesh.visible = uniIn > 0.01
    uniform.mesh.scale.y = Math.max(0.01, uniIn)
    uniform.mesh.userData.pegs.forEach((g) => (g.visible = uniform.mesh.visible))
    const gust = 0.6 + 0.4 * Math.sin(t * 0.7) * Math.sin(t * 0.23)
    for (const c of clothes) {
      const d = dryness[c.key]
      c.mesh.material.color.copy(c.wet).lerp(c.dry, c.key === 'uni' ? 0.5 + 0.5 * smooth(0.6, 0.7, p) : d)
      // a little self-light so back-lit cloth keeps its colour
      c.mesh.material.emissive.copy(c.mesh.material.color).multiplyScalar((c.key === 'uni' ? 0.28 : 0.1) * (1 - night))
      const amp = (0.05 + 0.17 * (c.key === 'uni' ? 1 : d)) * gust
      const pos = c.geo.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const bx = c.base[i * 3]
        const by = c.base[i * 3 + 1]
        const hang = -by / c.h // 0 at the rope → 1 at the hem
        const wave = Math.sin(t * 2.3 + bx * 2.2 + by * 1.6 + c.phase) * amp * hang
        pos.setZ(i, c.rest[i] + wave + Math.sin(t * 1.1 + c.phase) * 0.04 * hang)
        pos.setX(i, bx + Math.sin(t * 1.7 + by * 2 + c.phase) * 0.02 * hang)
      }
      pos.needsUpdate = true
      c.geo.computeVertexNormals()
      // the whole piece swings on the rope like a pendulum (true 3D motion)
      c.mesh.rotation.x = Math.sin(t * 1.3 + c.phase) * 0.12 * amp * 4
      c.mesh.rotation.y = Math.sin(t * 0.6 + c.phase) * 0.06
      // drips while wet
      const wet = c.key === 'uni' ? 0 : 1 - d
      c.drips.visible = wet > 0.08 && p > 0.12
      if (c.drips.visible) {
        const dp = c.drips.geometry.attributes.position
        c.seeds.forEach((sd, i) => {
          sd.t += dt * (1.2 + (i % 3) * 0.3)
          if (sd.t > 1) sd.t -= 1
          dp.setXYZ(i, c.x + sd.x, c.mesh.position.y - c.h * 0.95 - sd.t * 1.3, 1 + Math.sin(i) * 0.05)
        })
        dp.needsUpdate = true
        c.drips.material.opacity = 0.9 * wet
      }
    }

    // night
    cityLights.material.opacity = night
    stars.material.opacity = night
    ambient.intensity = 0.15 + night * 0.25
    rim.intensity = 0.7 * (1 - night * 0.6)

    // camera: follow the spline, damped
    const u = camU(p)
    posCurve.getPoint(u, tmp)
    tmp.x += Math.sin(t * 0.25) * 0.15 // gentle handheld drift
    tmp.y += Math.sin(t * 0.31) * 0.08
    camPos.lerp(tmp, 1 - Math.exp(-dt * 4))
    camera.position.copy(camPos)
    lookCurve.getPoint(u, tmp)
    look.lerp(tmp, 1 - Math.exp(-dt * 4))
    camera.lookAt(look)

    renderer.render(scene, camera)
    if (active) raf = requestAnimationFrame(frame)
  }

  function start() {
    if (!raf) {
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
  }

  // first frame immediately so the canvas is never blank
  resize()
  p = target
  frame(performance.now())

  return {
    setProgress(v) {
      target = clamp01(v)
    },
    setActive(v) {
      active = v
      if (v) start()
      else if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    },
    dispose() {
      active = false
      cancelAnimationFrame(raf)
      scene.traverse((o) => {
        o.geometry?.dispose?.()
        const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
        ms.forEach((m) => {
          m.map?.dispose?.()
          m.alphaMap?.dispose?.()
          m.dispose?.()
        })
      })
      renderer.dispose()
    },
  }
}

