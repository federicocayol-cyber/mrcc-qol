// Service Worker — mRCC QoL PWA
// Versión del caché — incrementar para forzar actualización
const CACHE_NAME = "mrcc-qol-v1";

// Archivos a cachear para funcionamiento offline
const ASSETS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/icon-192.png",
  "/icon-512.png",
];

// Instalación: pre-cachear assets
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// Activación: limpiar cachés viejos
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Fetch: cache-first para assets, network-first para API calls
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Llamadas a la API de Anthropic siempre van por red
  if (url.hostname === "api.anthropic.com") {
    event.respondWith(fetch(event.request));
    return;
  }

  // Google Drive MCP también siempre por red
  if (url.hostname.includes("googleapis.com")) {
    event.respondWith(fetch(event.request));
    return;
  }

  // Para el resto: cache-first con fallback a red
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        // Cachear respuestas válidas
        if (response && response.status === 200 && response.type === "basic") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      });
    })
  );
});
