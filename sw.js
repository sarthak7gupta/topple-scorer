// Vite supplies the content-hashed asset list when it writes the production bundle.
const paths = ["./","index.html","manifest.webmanifest","topple-192.png","topple-512.png","assets/fredoka-DM6njrJ3.woff2","assets/nunito-BzFMHfZw.woff2","assets/topple-tower-CpreO17r.webp","assets/index-CuTeQT0W.css","assets/index-DLCBQZoY.js","assets/ModelView-CtJiz-0_.js"];
const prefix = "topple:" + self.registration.scope;
const version = prefix + "e051f327b75d7709aac6fc54e6a0efa127726a3f776bdd119bfadfdf4ab9e98d";
const urls = paths.map((path) => new URL(path, self.registration.scope).href);
self.addEventListener("install", (event) => {
    event.waitUntil(caches.open(version).then((cache) => cache.addAll(urls)));
});
self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(
                    keys.filter((key) => key.startsWith(prefix) && key !== version).map((key) => caches.delete(key))
                )
            )
    );
});
self.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET") return;
    const scorer = new URL("app", self.registration.scope).pathname;
    const path = new URL(request.url).pathname;
    const useShell = request.mode === "navigate" && (path === scorer || path === scorer + "/");
    if (!useShell && !urls.includes(request.url)) return;
    event.respondWith(
        caches
            .open(version)
            .then(
                async (cache) =>
                    (await cache.match(useShell ? self.registration.scope : request, { ignoreVary: true })) ||
                    fetch(request)
            )
    );
});
