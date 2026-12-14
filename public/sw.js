/* Bless Service Worker — Versioned Local-First Offline Shell */
const CACHE_VERSION = "v1";
const SHELL_CACHE = `bless-shell-${CACHE_VERSION}`;
const STATIC_CACHE = `bless-static-${CACHE_VERSION}`;
const DOC_ASSETS_CACHE = `bless-doc-assets-${CACHE_VERSION}`;
const OCR_ASSETS_CACHE = `bless-ocr-assets-${CACHE_VERSION}`;

const VALID_CACHES = new Set([SHELL_CACHE, STATIC_CACHE, DOC_ASSETS_CACHE, OCR_ASSETS_CACHE]);

const CORE_BRAND_ASSETS = [
  "/brand/bless-icon.svg",
  "/brand/bless-logo-square.svg",
  "/brand/bless-logo-horizontal.svg",
  "/manifest.webmanifest",
];

function matchDynamicShell(pathname) {
  let match = pathname.match(/^\/quiz\/([^/]+)$/);
  if (match) return { shell: "/quiz/offline", id: decodeURIComponent(match[1]) };
  match = pathname.match(/^\/reviewers\/(?!prompt-builder$|import-preview$)([^/]+)$/);
  if (match) return { shell: "/reviewers/offline", id: decodeURIComponent(match[1]) };
  match = pathname.match(/^\/results\/([^/]+)\/review$/);
  if (match) return { shell: "/results/offline/review", id: decodeURIComponent(match[1]) };
  match = pathname.match(/^\/results\/([^/]+)$/);
  if (match) return { shell: "/results/offline", id: decodeURIComponent(match[1]) };
  match = pathname.match(/^\/modules\/([^/]+)$/);
  if (match) return { shell: "/modules/offline", id: decodeURIComponent(match[1]) };
  return null;
}

async function rewriteDynamicResponse(response, actualId) {
  if (!actualId || actualId === "offline") return response;
  const text = await response.text();
  const safeId = JSON.stringify(actualId);
  const escapedId = JSON.stringify(actualId).slice(1, -1);
  const rewritten = text
    .replaceAll('\\"offline\\"', `\\"${escapedId}\\"`)
    .replaceAll('"offline"', safeId);
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(rewritten, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) =>
      Promise.allSettled(
        CORE_BRAND_ASSETS.map((asset) =>
          fetch(asset, { cache: "no-cache" }).then((response) => {
            if (response.ok) return cache.put(asset, response);
          }),
        ),
      ),
    ),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("bless-") && !VALID_CACHES.has(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  // Never cache non-GET requests (e.g., POST) or cross-origin requests.
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 1. Document processing & OCR assets: cache-first in dedicated caches
  if (url.pathname.startsWith("/document-assets/")) {
    const targetCache = url.pathname.includes("pdf.worker") ? DOC_ASSETS_CACHE : OCR_ASSETS_CACHE;
    event.respondWith(
      caches.open(targetCache).then(async (cache) => {
        const cached = await cache.match(request, { ignoreSearch: true });
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      }),
    );
    return;
  }

  // 2. Immutable Next.js static bundles, self-hosted fonts, and brand SVGs: cache-first
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/brand/") ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/favicon.ico"
  ) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      }),
    );
    return;
  }

  // 3. Navigation requests (HTML documents): network-first, falling back to exact or dynamic route shell
  if (request.mode === "navigate") {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        const dynamicMatch = matchDynamicShell(url.pathname);
        try {
          const response = await fetch(request);
          if (response.ok && response.headers.get("content-type")?.includes("text/html")) {
            if (!dynamicMatch || dynamicMatch.id === "offline") {
              cache.put(dynamicMatch ? dynamicMatch.shell : url.pathname, response.clone());
            }
          }
          return response;
        } catch {
          const exact = await cache.match(url.pathname, { ignoreSearch: true });
          if (exact) return exact;
          if (dynamicMatch) {
            const shell = await cache.match(dynamicMatch.shell, { ignoreSearch: true });
            if (shell) return rewriteDynamicResponse(shell, dynamicMatch.id);
          }
          const home = await cache.match("/");
          if (home) return home;
          return new Response(
            "<!doctype html><html lang='en'><head><meta charset='utf-8'/><meta name='viewport' content='width=device-width,initial-scale=1'/><title>Bless — Offline</title><style>body{font-family:system-ui,sans-serif;background:#FFFAF8;color:#343039;display:grid;place-items:center;min-height:100svh;margin:0;padding:24px;text-align:center}main{max-width:420px;background:#fff;border:1px solid #E7DCE1;border-radius:20px;padding:28px}h1{color:#803B5B;margin:0 0 8px}p{color:#6F6269;line-height:1.6}a{display:inline-block;margin-top:16px;padding:10px 18px;border-radius:12px;background:#ECAEC7;color:#612B44;font-weight:700;text-decoration:none}</style></head><body><main><h1>You are offline</h1><p>This page has not been prepared for offline use yet. Reconnect and open Offline Manager in Settings to prepare Bless for offline studying.</p><a href='/'>Return to Home</a></main></body></html>",
            { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
          );
        }
      }),
    );
    return;
  }
});
