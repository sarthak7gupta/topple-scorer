// Vite supplies the content-hashed asset list when it writes the production bundle.
const paths = __FILES__;
const prefix = "topple:" + self.registration.scope;
const version = prefix + __VERSION__;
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
