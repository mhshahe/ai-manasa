// Service Worker لمنصة المهندس محمد شاهين:
// - يخزّن صفحة «لا يوجد اتصال» وصفحة «التنزيلات» لفتحهما دون اتصال.
// - يخزّن ملفات البناء الثابتة (نفس الأسماء المميزة) للعمل دون اتصال.
// - يقدّم صوت الدروس المحمَّل من ذاكرة المتصفح (manasa-audio-v1) دون اتصال.
// - بقية طلبات /learn و/api تمر مباشرة للشبكة (لا تُخزَّن).
const CACHE = "manasa-v1";
const STATIC_CACHE = "manasa-static-v1";
const AUDIO_CACHE = "manasa-audio-v1";
const CORE = ["/offline", "/icon.svg", "/downloads"];
const AUDIO_RE = /^\/learn\/interactive\/\d-\d\/audio\/page-\d+-(?:ar|en)\.(?:mp3|m4a)$/;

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
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => ![CACHE, STATIC_CACHE, AUDIO_CACHE].includes(k))
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim())
      .catch(() => {}),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // صوت الدروس: من الذاكرة إن وُجد (للعمل دون اتصال)، وإلا من الشبكة مع التخزين.
  if (AUDIO_RE.test(url.pathname)) {
    event.respondWith(
      caches.open(AUDIO_CACHE).then(async (cache) => {
        const hit = await cache.match(url.pathname);
        if (hit) return hit;
        try {
          const res = await fetch(req);
          if (res.ok) {
            cache.put(url.pathname, res.clone()).catch(() => {});
          }
          return res;
        } catch {
          return new Response("", { status: 504 });
        }
      }),
    );
    return;
  }

  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/learn/")) {
    return;
  }

  // ملفات البناء الثابتة والخطوط: من الذاكرة أولًا.
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/fonts/") ||
    url.pathname === "/icon.svg" ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone()).catch(() => {});
        return res;
      }),
    );
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && (url.pathname === "/downloads" || url.pathname === "/offline")) {
            const copy = res.clone();
            caches
              .open(CACHE)
              .then((cache) => cache.put(url.pathname, copy))
              .catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE);
          if (url.pathname === "/downloads") {
            const dl = await cache.match("/downloads");
            if (dl) return dl;
          }
          const offline = await cache.match("/offline");
          return offline || new Response("لا يوجد اتصال بالإنترنت", { status: 503 });
        }),
    );
  }
});
