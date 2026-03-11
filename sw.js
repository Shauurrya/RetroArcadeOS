// Service Worker for PWA - Offline Gaming Support
const CACHE_NAME = 'retro-arcade-v3.0';
const urlsToCache = [
    './',
    './index.html',
    './css/desktop.css',
    './js/pixel-sprites.js',
    './js/aaa-graphics.js',
    './js/world-system.js',
    './js/advanced-ai.js',
    './js/sound-system.js',
    './js/shop-system.js',
    './js/sprite-engine.js',
    './js/gameplay-systems.js',
    './js/progression.js',
    './js/script.js',
    './js/game-upgrade.js',
    './js/game-polish.js',
    './js/desktop-os.js',
    './manifest.json',
    'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap'
];

// Install event - cache all assets
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('🎮 Caching game assets for offline play');
                return cache.addAll(urlsToCache);
            })
    );
    self.skipWaiting();
});

// Activate event - clean old caches
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('🗑️ Removing old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request)
            .then(response => {
                // Cache hit - return response
                if (response) {
                    return response;
                }

                // Clone request for network
                const fetchRequest = event.request.clone();

                return fetch(fetchRequest).then(response => {
                    // Check if valid response
                    if (!response || response.status !== 200 || response.type !== 'basic') {
                        return response;
                    }

                    // Clone response for cache
                    const responseToCache = response.clone();

                    caches.open(CACHE_NAME)
                        .then(cache => {
                            cache.put(event.request, responseToCache);
                        });

                    return response;
                });
            })
    );
});

console.log('🚀 Retro Arcade Service Worker loaded!');
