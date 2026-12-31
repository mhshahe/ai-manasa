// Service Worker لمنصة المهندس محمد شاهين:
// - يخزّن صفحة «لا يوجد اتصال» ويعرضها عند انقطاع الإنترنت أثناء فتح صفحة.
// - يمرّر بقية الطلبات مباشرة للشبكة (لا يخزّن الدروس المدفوعة ولا طلبات API ولا /learn).
const CACHE = "manasa-v1";
const CORE = ["/offline", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => Promise.allSettled(CORE.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
      .catch(() => {}),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
      .catch(() => {}),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/learn/") ||
    url.pathname.startsWith("/_next/")
  ) {
    return;
  }
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(async () => {
        const offline = await caches.match("/offline");
        return offline || new Response("لا يوجد اتصال بالإنترنت", { status: 503 });
      }),
    );
  }
});
