// Dukaan Sathi service worker.
// Only here so phones treat the site as an installable app. It caches nothing and never
// answers requests itself: every request goes to the network exactly as without it.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', () => {})
