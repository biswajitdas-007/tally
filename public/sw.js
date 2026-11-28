/* Tally service worker — offline shell + runtime caching + push. */
const VERSION = "tally-v3";
const STATIC_CACHE = `${VERSION}-static`;
const RUNTIME_CACHE = `${VERSION}-runtime`;
// A static, self-contained page (no JS or chunks), so it renders with the network gone.
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(["/", OFFLINE_URL, "/manifest.webmanifest"])),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

/**
 * How to look an asset up in the cache. Next's build output is content-hashed,
 * so a file's name alone pins its contents: those match whatever their query
 * (a deploy can add a version one), the same way the offline check finds them.
 */
function assetLookup(url) {
  const hashed = new URL(url, self.location.origin).pathname.startsWith("/_next/static/");
  return hashed ? { ignoreSearch: true } : undefined;
}

/**
 * The scripts and stylesheets a cached Next page needs to start: the <script>
 * and <link> tags plus the chunks named in its inline route data. Left out:
 * fonts (a missing one falls back to a system font) and `nomodule` scripts
 * (legacy polyfills that modern browsers never download, so never cached).
 */
function pageAssets(html) {
  const assetsIn = (text) => text.match(/\/_next\/static\/[^"'\\\s)?]+\.(?:js|css)(?=["'\\\s?)]|$)/g) || [];
  // The HTML is only read here, never rendered: list the legacy scripts and leave them out.
  const legacyTags = html.match(/<script\b[^>]*\snomodule(?=[\s=>/])[^>]*>/gi) || [];
  const legacy = new Set(legacyTags.flatMap(assetsIn));
  return [...new Set(assetsIn(html))].filter((url) => !legacy.has(url));
}

/**
 * A page from the cache, freshest first: the runtime cache holds the copy from
 * the last online visit, the static cache only the one precached at install.
 */
async function cachedPage(request) {
  const runtime = await caches.open(RUNTIME_CACHE);
  return (await runtime.match(request)) || (await caches.match(request));
}

/**
 * A cached page, but only if it can render. A Next page's HTML is just the
 * app's loading splash until its scripts run, so one missing chunk (say, from
 * before a deploy) would leave it on the splash for good; then the offline
 * page is the better answer. Entries that aren't a loaded page (an old cached
 * error or redirect) never count.
 */
async function renderableFromCache(request) {
  const cached = await cachedPage(request);
  if (!cached?.ok) return null;
  // Not a page (a file opened in the tab): nothing to boot, so it renders as it is.
  if (!(cached.headers.get("content-type") || "").includes("text/html")) return cached;
  const assets = pageAssets(await cached.clone().text());
  // Matched the same way the asset handler below serves them: ignoring the query.
  const present = await Promise.all(assets.map((url) => caches.match(url, { ignoreSearch: true })));
  return present.every(Boolean) ? cached : null;
}

/**
 * Fetches, saving the response for offline use when `keep(res)` says so. The
 * waitUntil is registered straight away (it can't be added once a response has
 * gone out), so the worker stays alive until the copy is written.
 */
function fetchAndRemember(event, request, keep) {
  let saved;
  const network = fetch(request).then((res) => {
    if (keep(res)) {
      const copy = res.clone();
      saved = caches.open(RUNTIME_CACHE).then((c) => c.put(request, copy));
    }
    return res;
  });
  event.waitUntil(network.then(() => saved, () => undefined));
  return network;
}

/** Same-origin GETs, except API calls: data must always come fresh from the server. */
function isCacheable(request) {
  const url = new URL(request.url);
  return request.method === "GET" && url.origin === self.location.origin && !url.pathname.startsWith("/api/");
}

/**
 * Pages: network-first. Offline, a cached copy only if it can render, else the
 * offline page. Only pages that loaded are kept: a cached error page would be
 * served offline as if it were real.
 */
function respondToNavigation(event, request) {
  const offline = async () => (await renderableFromCache(request)) || (await caches.match(OFFLINE_URL));
  event.respondWith(fetchAndRemember(event, request, (res) => res.ok).catch(offline));
}

/** Everything else (scripts, styles, images, route data): stale-while-revalidate. */
function respondToAsset(event, request) {
  const network = fetchAndRemember(event, request, (res) => res.status === 200);
  const fromCache = caches.match(request, assetLookup(request.url));
  event.respondWith(fromCache.then((cached) => cached || network.catch(() => undefined)));
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (!isCacheable(request)) return;
  if (request.mode === "navigate") respondToNavigation(event, request);
  else respondToAsset(event, request);
});

/* Web Push (works once VAPID keys + a push service are configured). */
self.addEventListener("push", (event) => {
  if (!event.data) return;
  let data = {};
  try {
    data = event.data.json();
  } catch {
    data = { title: "Tally", body: event.data.text() };
  }
  const tag = typeof data.tag === "string" && data.tag ? data.tag : undefined;
  event.waitUntil(
    self.registration.showNotification(data.title || "Tally", {
      body: data.body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      vibrate: [80, 40, 80],
      data: data.url ? { url: data.url } : {},
      tag,
      renotify: Boolean(tag),
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const requested = (event.notification.data && event.notification.data.url) || "/";
  let target = new URL("/", self.location.origin);
  try {
    const candidate = new URL(requested, self.location.origin);
    if (candidate.origin === self.location.origin) target = candidate;
  } catch {
    // Invalid or cross-origin targets always fall back to the app home page.
  }

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (list) => {
      const exact = list.find((client) => client.url === target.href);
      if (exact && "focus" in exact) {
        try {
          return await exact.focus();
        } catch {
          // Fall through to another same-origin window or a new one.
        }
      }

      const sameOrigin = list.find((client) => {
        try {
          return new URL(client.url).origin === self.location.origin;
        } catch {
          return false;
        }
      });
      if (sameOrigin && "navigate" in sameOrigin) {
        try {
          const navigated = await sameOrigin.navigate(target.href);
          if (navigated && "focus" in navigated) return await navigated.focus();
        } catch {
          // A stale window client should not prevent opening the target.
        }
      }
      return self.clients.openWindow(target.href);
    }),
  );
});
