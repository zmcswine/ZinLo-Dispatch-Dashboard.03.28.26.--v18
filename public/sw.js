self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open('zinfinite-dispatch-v1').then((cache) => {
      return cache.addAll(['/', '/manifest.webmanifest', '/favicon.png', '/logo.png'])
    })
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request).catch(() => cached)
    })
  )
})
