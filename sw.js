// Vite supplies the content-hashed asset list when it writes the production bundle.
const paths = ["./","index.html","manifest.webmanifest","topple-192.png","topple-512.png","assets/fredoka-DM6njrJ3.woff2","assets/nunito-BzFMHfZw.woff2","assets/topple-tower-CpreO17r.webp","assets/index-Duy_hNkH.css","assets/index-fdjvo2wR.js","assets/ModelView-C7OdACP-.js"];
const prefix = "topple:" + self.registration.scope;
const version = prefix + "b673a5aef5c30b0f90fad9461aac11fbf998a5d373f4aff170bfd991c30320ac";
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
    const root = new URL(self.registration.scope).pathname;
    const path = new URL(request.url).pathname;
    const useShell =
        request.mode === "navigate" &&
        ["", "index.html", "app", "app/", "app/index.html"].some((route) => path === root + route);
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
