// Buzzer Tribu — Service Worker (PWA)
// Stratégie RÉSEAU D'ABORD pour tout le même origine : l'appli est toujours
// à jour dès qu'elle est en ligne (le check « · vX » après déploiement reste
// fiable), et on tombe sur le cache uniquement hors connexion.
const CACHE = "buzzer-tribu-v1";

self.addEventListener("install", (event) => {
    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil((async () => {
        // Vide les anciennes versions de cache
        const keys = await caches.keys();
        await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
        await clients.claim();
    })());
});

self.addEventListener("fetch", (event) => {
    const req = event.request;
    if (req.method !== "GET") return;
    const url = new URL(req.url);
    // On ne gère que notre propre origine (CDN PeerJS/Tailwind/QR laissés passer)
    if (url.origin !== self.location.origin) return;

    event.respondWith((async () => {
        const cache = await caches.open(CACHE);
        try {
            const res = await fetch(req);
            if (res && res.ok) cache.put(req, res.clone());
            return res;
        } catch (err) {
            const cached = await cache.match(req, { ignoreSearch: true });
            if (cached) return cached;
            // Hors connexion, une navigation retombe sur la page mémorisée
            if (req.mode === "navigate") {
                const shell = await cache.match("index.html", { ignoreSearch: true });
                if (shell) return shell;
            }
            throw err;
        }
    })());
});
