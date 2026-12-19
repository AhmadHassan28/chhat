// Chhat offline shell (CLAUDE.md §3 P2-2, §11). Deliberately tiny:
// - page loads: network first, fall back to the cached page when offline,
//   so a new deploy is always picked up when there is internet;
// - /assets/* files have hashed names, so cache first is safe;
// - weather APIs are never touched here (the app keeps its own
//   localStorage cache and demo data).
const CACHE = 'chhat-shell-v2'

// Precache the page plus the hashed JS/CSS it names, so the very first
// visit is already enough to reopen the app offline.
self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      const c = await caches.open(CACHE)
      const res = await fetch('/', { cache: 'no-store' })
      const html = await res.clone().text()
      await c.put('/', res)
      const assets = [...new Set(html.match(/\/assets\/[^"']+/g) || [])]
      // fonts are named inside the CSS, not the HTML
      for (const css of assets.filter((a) => a.endsWith('.css'))) {
        const text = await (await fetch(css)).text()
        for (const m of text.match(/\/assets\/[^)"']+\.woff2/g) || []) if (/-latin-(wght|400)/.test(m)) assets.push(m)
      }
      // lazy chunks (Replay, share image) are named inside the entry JS as
      // "./Name-hash.js"; cache them too so Today works offline after one
      // visit. The big 3D story chunk is left out: landing falls back to 2D.
      for (const js of assets.filter((a) => a.endsWith('.js'))) {
        const text = await (await fetch(js)).text()
        for (const m of text.match(/\.\/[\w-]+\.js/g) || []) if (!/story3d/.test(m)) assets.push('/assets/' + m.slice(2))
      }
      await c.addAll([...new Set(assets), '/favicon.svg'])
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put('/', copy))
          return res
        })
        .catch(() => caches.match('/', { ignoreVary: true })),
    )
    return
  }

  if (url.pathname.startsWith('/assets/') || /\.(png|svg|webmanifest)$/.test(url.pathname)) {
    e.respondWith(
      // ignoreVary: a server that adds "Vary: Origin" must not break offline
      caches.match(req, { ignoreVary: true }).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone()
              caches.open(CACHE).then((c) => c.put(req, copy))
            }
            return res
          }),
      ),
    )
  }
})
