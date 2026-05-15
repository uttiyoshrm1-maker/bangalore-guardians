const CACHE = 'bg-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  // Network first for Firebase/Leaflet CDN, cache first for app files
  const url = new URL(e.request.url);
  const isExternal = url.origin !== self.location.origin;

  if (isExternal) {
    e.respondWith(
      fetch(e.request).catch(() => caches.match(e.request))
    );
  } else {
    e.respondWith(
      caches.match(e.request).then(cached => cached || fetch(e.request).then(resp => {
        const clone = resp.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
        return resp;
      }))
    );
  }
});

// Push notification support
self.addEventListener('push', e => {
  const data = e.data ? e.data.json() : {};
  e.waitUntil(
    self.registration.showNotification(data.title || '🚨 Emergency Nearby!', {
      body:    data.body  || 'Someone needs your help right now.',
      icon:    '/icon-192.png',
      badge:   '/icon-192.png',
      tag:     'sos-alert',
      vibrate: [200, 100, 200, 100, 400],
      requireInteraction: true,
      actions: [
        { action: 'respond', title: '🏃 Respond' },
        { action: 'dismiss', title: 'Dismiss'    }
      ],
      data: data
    })
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  if (e.action === 'respond') {
    e.waitUntil(clients.openWindow('/?action=respond&sosId=' + (e.notification.data.sosId || '')));
  }
});
