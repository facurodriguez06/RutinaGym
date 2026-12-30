const CACHE_NAME = "gym-rutina-v42"; // Incrementar versión para forzar actualización
const urlsToCache = [
  "./",
  "./index.html",
  "./privacy.html",
  "./styles.css",
  "./auth-core.js",
  "./admin-core.js",
  "./duo-core.js",
  "./catalog-core.js",
  "./routine-builder.js",
  "./progression-core.js",
  "./ai-routine-core.js",
  "./nutrition-core.js",
  "./barcode-scanner.js",
  "./script.js",
  "./favicon.svg",
];

/**
 * Return true when a request must bypass Cache Storage reads and writes.
 * Covers non-GET mutations, /api/* routes, Supabase auth/rest endpoints, and non-http(s) schemes.
 */
function shouldBypassCache(request) {
  if (!request || (request.method || "GET").toUpperCase() !== "GET") {
    return true;
  }

  let parsedUrl;
  try {
    const baseOrigin = self.location && self.location.origin ? self.location.origin : "http://localhost";
    parsedUrl = new URL(request.url, baseOrigin);
  } catch {
    return true;
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    return true;
  }

  const { pathname } = parsedUrl;
  return (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/auth/v1/") ||
    pathname.startsWith("/rest/v1/")
  );
}

self.addEventListener("install", (event) => {
  self.skipWaiting(); // Force activation
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache);
    }),
  );
});

// Network First Strategy: siempre intenta buscar del servidor primero
// Solo usa caché si no hay conexión (para que funcione offline)
self.addEventListener("fetch", (event) => {
  if (shouldBypassCache(event.request)) {
    event.respondWith(fetch(event.request));
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Si la respuesta es válida, guardarla en caché y devolverla
        if (response && response.status === 200) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        // Si falla la red, usar el caché (modo offline)
        return caches.match(event.request);
      }),
  );
});

self.addEventListener("activate", (event) => {
  // Eliminar cachés viejos
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              console.log("Eliminando caché viejo:", cacheName);
              return caches.delete(cacheName);
            }
          }),
        );
      })
      .then(() => {
        return self.clients.claim(); // Take control immediately
      }),
  );
});
