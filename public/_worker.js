const API_ORIGIN = "https://cemel-ai.cresantolasam13.workers.dev";
const SOURCE_ORIGIN = "https://raw.githubusercontent.com/crxnto/-crove-ai/main";
const STATIC_FILES = {
  "/": "/index.html",
  "/index.html": "/index.html",
  "/src/main.js": "/src/main.js",
  "/src/account.js": "/src/account.js",
  "/src/style.css": "/src/style.css",
  "/icons/cemel-mark.svg": "/public/icons/cemel-mark.svg",
  "/manifest.webmanifest": "/public/manifest.webmanifest",
  "/sw.js": "/public/sw.js"
};
const CONTENT_TYPES = {
  "/index.html": "text/html; charset=utf-8",
  "/src/main.js": "text/javascript; charset=utf-8",
  "/src/account.js": "text/javascript; charset=utf-8",
  "/src/style.css": "text/css; charset=utf-8",
  "/icons/cemel-mark.svg": "image/svg+xml",
  "/manifest.webmanifest": "application/manifest+json",
  "/sw.js": "text/javascript; charset=utf-8"
};
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      const upstream = new URL(url.pathname + url.search, API_ORIGIN);
      return fetch(new Request(upstream, request));
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405 });
    }
    const sourcePath = STATIC_FILES[url.pathname];
    if (!sourcePath) return new Response("Not found", { status: 404 });
    const sourceUrl = SOURCE_ORIGIN + sourcePath;
    const cacheKey = new Request(sourceUrl, { method: "GET" });
    const cache = caches.default;
    let response = await cache.match(cacheKey);
    if (!response) {
      const upstream = await fetch(sourceUrl, { headers: { "Accept": "*/*" } });
      if (!upstream.ok) return new Response("CEMEL asset unavailable", { status: 502 });
      const headers = new Headers(upstream.headers);
      headers.set("Content-Type", CONTENT_TYPES[url.pathname] || "application/octet-stream");
      headers.set("Cache-Control", "public, max-age=300");
      response = new Response(upstream.body, { status: 200, headers });
      ctx.waitUntil(cache.put(cacheKey, response.clone()));
    }
    if (request.method === "HEAD") return new Response(null, { status: response.status, headers: response.headers });
    return response;
  }
};