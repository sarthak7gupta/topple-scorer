// Vite supplies the content-hashed asset list when it writes the production bundle.
const paths = ["./","index.html","manifest.webmanifest","topple-192.png","topple-512.png","assets/nunito-BzFMHfZw.woff2","assets/fredoka-DM6njrJ3.woff2","assets/topple-tower-CpreO17r.webp","assets/index-C8U_9f_Y.css","assets/index-BgBfpuFl.js","assets/ModelView-DRRbbD-z.js"];
const prefix = "topple:" + self.registration.scope;
const version = prefix + "dcc74e28229a3ce61891ff2118659e484be8771d515b866c710a2422833bca91";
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
