// Appka funguje i bez internetu. Stránka se bere ze sítě, aby nové verze naskočily hned;
// když síť do 3 vteřin neodpoví, použije se uložená kopie.
const CACHE = 'trenink-v1';
const SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png'];
const FONTS = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@800&family=Nunito:wght@500;700;900&display=swap';

async function cacheFonts(cache) {
  try {
    const res = await fetch(FONTS);
    if (!res.ok) return;
    const css = await res.clone().text();
    await cache.put(FONTS, res);
    // Čeština potřebuje jen latin a latin-ext.
    const urls = [...css.matchAll(/\/\* (latin|latin-ext) \*\/[^}]*?url\((https:[^)]+)\)/g)].map(m => m[2]);
    await Promise.all([...new Set(urls)].map(u => cache.add(u).catch(() => {})));
  } catch (e) { /* bez písem appka funguje se systémovým */ }
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL);
    await cacheFonts(cache);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    // Úložiště sdílí všechny stránky na stejné adrese, maž jen vlastní staré verze.
    for (const k of await caches.keys()) if (k.startsWith('trenink-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function page(req) {
  const cache = await caches.open(CACHE);
  const net = fetch(req).then(res => { if (res.ok) cache.put('./', res.clone()); return res; });
  const saved = await cache.match('./');
  if (!saved) return net;
  const late = new Promise(r => setTimeout(r, 3000, null));
  const res = await Promise.race([net.catch(() => null), late]);
  return res && res.ok ? res : saved;
}

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') { e.respondWith(page(req)); return; }
  const own = url.origin === location.origin && url.href.startsWith(self.registration.scope);
  if (!own && !/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), hit = await cache.match(req.url, { ignoreVary: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) cache.put(req.url, res.clone());
    return res;
  })());
});
