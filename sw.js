const CACHE_NAME = 'nandal-v1';
const urlsToCache = [
  '/nandal-mindlab/',
  '/nandal-mindlab/index.html',
  '/nandal-mindlab/css/style.css',
  '/nandal-mindlab/js/storage.js',
  '/nandal-mindlab/js/simulator.js',
  '/nandal-mindlab/js/app.js',
  '/nandal-mindlab/data/simulators/boy-comes.json',
  '/nandal-mindlab/data/simulators/safe-deposit.json',
  '/nandal-mindlab/data/simulators/philosophy-intro.json',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => response || fetch(event.request))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      )
    )
  );
});
