const CACHE_VERSION = "app-cache-v3";
const CORE_CACHE = `${CACHE_VERSION}-core`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;
const IMAGE_CACHE = `${CACHE_VERSION}-images`;
const DATA_CACHE = `${CACHE_VERSION}-data`;

const CORE_ASSETS = [
  "./index.html",
  "./resume.html",
  "./offline.html",
  "./404.html",
  "./css/styles.css",
  "./js/main.js",
  "./data/en.json",
  "./data/fa.json",
  "./data/ar.json",
  "./data/ur.json",
  "./data/zh.json",
  "./data/hi.json",
  "./data/es.json",
  "./data/fr.json",
  "./data/bn.json",
  "./data/pt.json",
  "./data/ru.json",
  "./data/content-en.json",
  "./data/content-fa.json",
  "./data/content-ar.json",
  "./data/content-ur.json",
  "./data/content-zh.json",
  "./data/content-hi.json",
  "./data/content-es.json",
  "./data/content-fr.json",
  "./data/content-bn.json",
  "./data/content-pt.json",
  "./data/content-ru.json",
  "./fonts/Vazirmatn-Regular.woff2",
  "./assets/profile.jpg",
  "./assets/resume.pdf",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-192.png",
  "./icons/maskable-512.png"
];

const JSON_EXT = ".json";
const PDF_EXT = ".pdf";
const FONT_EXT = ".woff2";
const IMAGE_EXTS = [".png", ".jpg", ".jpeg", ".webp", ".svg"];
const IMAGE_CACHE_LIMIT = 40;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CORE_CACHE).then((cache) => cache.addAll(CORE_ASSETS))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => !key.startsWith(CACHE_VERSION))
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

const isImageRequest = (url) => IMAGE_EXTS.some((ext) => url.pathname.endsWith(ext));

const limitCache = async (cacheName, maxItems) => {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxItems) return;
  await cache.delete(keys[0]);
  return limitCache(cacheName, maxItems);
};

const cacheFirst = async (request, cacheName = RUNTIME_CACHE, update = false) => {
  const cached = await caches.match(request);
  if (cached) {
    if (update) {
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            caches.open(cacheName).then((cache) => cache.put(request, response.clone()));
          }
        })
        .catch(() => {});
    }
    return cached;
  }
  const response = await fetch(request);
  if (response && response.ok) {
    const cache = await caches.open(cacheName);
    cache.put(request, response.clone());
  }
  return response;
};

const networkFirst = async (request) => {
  try {
    const response = await fetch(request);
    if (!response || !response.ok) {
      if (response && response.status === 404) {
        return caches.match("./404.html");
      }
      throw new Error("Network error");
    }
    const cache = await caches.open(RUNTIME_CACHE);
    cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;
    return caches.match("./offline.html");
  }
};

const staleWhileRevalidate = async (request, cacheName = DATA_CACHE) => {
  const cached = await caches.match(request);
  const fetchPromise = fetch(request)
    .then((response) => {
      if (response && response.ok) {
        caches.open(cacheName).then((cache) => cache.put(request, response.clone()));
      }
      return response;
    })
    .catch(() => null);
  return cached || fetchPromise || caches.match("./offline.html");
};

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }

  if (url.pathname.endsWith(JSON_EXT)) {
    event.respondWith(staleWhileRevalidate(request, DATA_CACHE));
    return;
  }

  if (url.pathname.endsWith(PDF_EXT)) {
    event.respondWith(cacheFirst(request, RUNTIME_CACHE));
    return;
  }

  if (url.pathname.endsWith(FONT_EXT)) {
    event.respondWith(cacheFirst(request, RUNTIME_CACHE, true));
    return;
  }

  if (isImageRequest(url)) {
    event.respondWith(
      cacheFirst(request, IMAGE_CACHE, true).then((response) => {
        limitCache(IMAGE_CACHE, IMAGE_CACHE_LIMIT);
        return response;
      })
    );
    return;
  }

  if (url.pathname.endsWith(".css") || url.pathname.endsWith(".js")) {
    event.respondWith(cacheFirst(request, RUNTIME_CACHE, true));
  }
});
