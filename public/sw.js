/*
 * 길친구 서비스 워커 (PWA)
 * - 화면(HTML·JS·CSS)은 "인터넷 먼저, 안 되면 저장해 둔 것" 으로 보여준다.
 * - /api 요청과 다른 사이트(카카오 지도 등)는 건드리지 않는다. 경로·경사 정보는 늘 최신이어야 해서다.
 */
const CACHE = "gilchingu-v1";
const OFFLINE_URLS = ["/", "/saved", "/info", "/my"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(OFFLINE_URLS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api")) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match("/"))),
  );
});
