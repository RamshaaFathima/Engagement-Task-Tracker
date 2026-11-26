const STATIC_CACHE = "wedding-tracker-v1"
const STATIC_ASSETS = ["/offline.html"]

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(STATIC_ASSETS))
  )
  self.skipWaiting()
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k))
      )
    )
  )
  self.clients.claim()
})

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url)

  // Skip non-GET, cross-origin, API routes, auth pages
  if (event.request.method !== "GET") return
  if (url.origin !== location.origin) return
  if (url.pathname.startsWith("/api/")) return
  if (url.pathname === "/login" || url.pathname === "/change-password") return

  // Cache-first for Next.js static assets
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(event.request).then(
        (cached) => cached ?? fetch(event.request).then((res) => {
          const clone = res.clone()
          caches.open(STATIC_CACHE).then((cache) => cache.put(event.request, clone))
          return res
        })
      )
    )
    return
  }

  // Network-first for pages — never cache authenticated content
  event.respondWith(
    fetch(event.request).catch(() =>
      caches.match("/offline.html").then((r) => r ?? new Response("Offline", { status: 503 }))
    )
  )
})
