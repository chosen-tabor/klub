const CACHE_NAME = 'chosen-club-v43';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/app.js',
  './js/api.js',
  './js/config.js',
  './js/store.js'
];

// 1. Instalace – okamžité stažení základních souborů a přeskočení čekání
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
});

// 2. Aktivace – smazání starých verzí cache a okamžité převzetí otevřených oken
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

// 3. Načítání souborů – Network-First pro soubory aplikace, ignorování volání na Google Apps Script
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Požadavky na Google Apps Script (tabulku) necháváme jít vždy přímo bez cache
  if (url.hostname.includes('script.google.com') || url.hostname.includes('googleusercontent.com')) {
    return;
  }

  // Zpracováváme pouze vlastní GET požadavky aplikace
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    // cache: 'no-cache' zajistí, že prohlížeč nepodstrčí starý config.js ze své HTTP mezipaměti
    fetch(event.request, { cache: 'no-cache' })
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // Offline režim – použijeme uloženou kopii z cache
        return caches.match(event.request);
      })
  );
});