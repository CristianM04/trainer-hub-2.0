// REGOLA DI RELEASE: incrementa CACHE_NAME (es. v2, v3, ...) a ogni modifica dei file in ASSETS
// così l'evento "activate" elimina automaticamente le cache precedenti.
const CACHE_NAME = "trainer-hub-v4";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./js/catalogo.js",
  "./js/storico.js",
  "./js/stato.js",
  "./js/timer.js",
  "./js/ui.js",
  "./js/schede.js",
  "./js/import-export.js",
  "./script.js",
  "./manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
