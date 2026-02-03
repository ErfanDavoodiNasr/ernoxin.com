const CACHE_VERSION = "resume-site-v2";
const CORE_ASSETS = [
  "./index.html",
  "./resume.html",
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
  "./fonts/Vazirmatn-Regular.woff2",
  "./assets/profile.jpg",
  "./assets/resume.pdf",
  "./offline.html",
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

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_VERSION)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

const isImageRequest = (url) => IMAGE_EXTS.some((ext) => url.pathname.endsWith(ext));

const cacheFirst = async (request) => {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  const cache = await caches.open(CACHE_VERSION);
  cache.put(request, response.clone());
  return response;
};

const networkFirst = async (request) => {
  try {
    const response = await fetch(request);
    const cache = await caches.open(CACHE_VERSION);
    cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;
    return caches.match("./offline.html");
  }
};

const staleWhileRevalidate = async (request) => {
  const cached = await caches.match(request);
  const fetchPromise = fetch(request)
    .then((response) => {
      caches.open(CACHE_VERSION).then((cache) => cache.put(request, response.clone()));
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
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  if (url.pathname.endsWith(PDF_EXT)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (url.pathname.endsWith(FONT_EXT) || isImageRequest(url)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (url.pathname.endsWith(".css") || url.pathname.endsWith(".js")) {
    event.respondWith(cacheFirst(request));
  }
});
