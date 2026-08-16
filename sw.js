// Service Worker for PWA — Offline Gaming Support
const CACHE_NAME = 'retro-arcade-v5.1';
const urlsToCache = [
    './',
    './index.html',
    './css/desktop.css',
    './js/sound-system.js',
    './js/shop-system.js',
    './js/script.js',
    './js/games.js',
    './js/desktop-os.js',
    './manifest.json',
    './icon-192.png',
    './icon-512.png',
    './screenshot1.png'
];

// Install — cache the app shell. Network requests for the Google Fonts
// stylesheet aren't pre-cached (cross-origin opaque responses can fail
// addAll outright); they're picked up opportunistically on first fetch.
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('🎮 Caching game assets for offline play');
                return cache.addAll(urlsToCache);
            })
            .catch(err => console.warn('Cache pre-populate failed:', err))
    );
    self.skipWaiting();
});

// Activate — drop any cache from a previous version.
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames =>
            Promise.all(cacheNames.map(name => {
                if (name !== CACHE_NAME) {
                    console.log('🗑️ Removing old cache:', name);
                    return caches.delete(name);
                }
            }))
        )
    );
    self.clients.claim();
});

// Fetch — cache-first for same-origin app files, network-first fallback
// for everything else (so a stale cached font/CDN asset can't get stuck).
self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;

    event.respondWith(
        caches.match(event.request).then(cached => {
            if (cached) return cached;

            return fetch(event.request.clone()).then(response => {
                if (!response || response.status !== 200) return response;
                // Only cache same-origin basic responses — opaque cross-origin
                // responses can't be safely inspected or re-served.
                if (response.type === 'basic') {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
                }
                return response;
            }).catch(() => cached);
        })
    );
});

console.log('🚀 Retro Arcade Service Worker loaded!');
