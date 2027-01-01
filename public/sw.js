// Scans never change, so they come from the device first. Pages come from the network first and fall
// back to the last copy; any reader address can be served by /sayfa/, which reads the page from the URL.
// scripts/stamp-sw.mjs fills in the two lines below after each build, so every deploy installs a fresh,
// complete shell: pages and the scripts they need always belong to the same build.
const BUILD = 'dev';
const ASSETS = [];

const SCANS = 'mushaf-v1';
const SHELL = `shell-${BUILD}`;
const START = ['/', '/sayfa/', '/sureler/', '/cuzler/', '/settings/'];

self.addEventListener('install', (event) => {
    // No skipWaiting: taking over while a page is loading can cut off its scripts. An update starts with the next visit.
    // All or nothing: if one file fails, the previous worker stays and the browser tries again later.
    event.waitUntil(caches.open(SHELL).then((cache) => cache.addAll([...ASSETS, ...START.map((url) => new Request(url, { cache: 'reload' }))])));
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            for (const key of await caches.keys()) if (key !== SCANS && key !== SHELL) await caches.delete(key);
            // Lets the page load while a sleeping worker wakes up; without it Safari can lose a second.
            await self.registration.navigationPreload?.enable();
            await self.clients.claim();
        })(),
    );
});

async function fromCache(name, request, event) {
    const cache = await caches.open(name);
    const hit = await cache.match(request, { ignoreVary: true });
    if (hit) return hit;
    const response = await fetch(request);
    // Out of space: keep reading from the network.
    if (response.ok && name === SCANS) event.waitUntil(cache.put(request, response.clone()).catch(() => {}));
    return response;
}

async function navigate({ request, preloadResponse }) {
    try {
        return (await preloadResponse) || (await fetch(request, { cache: 'no-cache' }));
    } catch {
        const cache = await caches.open(SHELL);
        const path = new URL(request.url).pathname.replace(/\/?$/, '/');
        const shell = START.includes(path) ? path : /^\/(sayfa|sure|cuz)\//.test(path) ? '/sayfa/' : '/';
        return (await cache.match(shell, { ignoreVary: true })) || Response.error();
    }
}

self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.origin !== location.origin) return;
    if (request.mode === 'navigate') event.respondWith(navigate(event));
    else if (/^\/sayfa\/\d+\.png$/.test(url.pathname)) event.respondWith(fromCache(SCANS, request, event));
    else if (url.pathname.startsWith('/_next/static/')) event.respondWith(fromCache(SHELL, request, event));
});
