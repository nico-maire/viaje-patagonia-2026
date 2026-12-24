/* La app y los datos se guardan al instalar: abre y funciona sin señal.
   Al publicar cambios hay que subir VERSION; los móviles se actualizan solos al abrir con conexión. */
const VERSION = '2.0.0';
const CACHE_APP = `patagonia-app-${VERSION}`;
const CACHE_TESELAS = 'patagonia-teselas-v1'; // la misma que js/descarga.js
const TOPE_TESELAS = 6000;
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/app.js', 'js/plan.js', 'js/comida.js', 'js/clima.js', 'js/mapa.js', 'js/geo.js',
  'js/descarga.js', 'js/enlaces.js', 'js/almacen.js', 'js/estilos-mapa.js', 'vendor/maplibre-gl.js', 'vendor/maplibre-gl.css',
  'data/viaje.json', 'data/rutas.json', 'data/comida.json', 'iconos/icono.svg', 'iconos/icono-180.png', 'iconos/icono-192.png', 'iconos/icono-512.png'];
const HOSTS_MAPA = ['tiles.openfreemap.org', 'server.arcgisonline.com'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE_APP);
    // Si falta un archivo no se instala: mejor la versión anterior entera que una nueva a medias.
    await Promise.all(SHELL.map(async (u) => {
      const r = await fetch(`${u}${u.includes('?') ? '&' : '?'}v=${VERSION}`, { cache: 'reload' });
      if (!r.ok) throw new Error(u);
      await c.put(u, r);
    }));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // El viaje a Brasil vive en el mismo dominio: solo se tocan las cachés propias.
    for (const k of await caches.keys()) if (k.startsWith('patagonia-') && ![CACHE_APP, CACHE_TESELAS].includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET') return;
  if (HOSTS_MAPA.includes(url.hostname)) return e.respondWith(teselas(request));
  if (url.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE_APP);
    const hit = request.mode === 'navigate' ? await c.match('index.html') : await c.match(request, { ignoreSearch: true });
    return hit || fetch(request);
  })());
});
async function teselas(request) {
  const c = await caches.open(CACHE_TESELAS), hit = await c.match(request.url, { ignoreVary: true });
  if (hit) return hit;
  try {
    const r = await fetch(request);
    if (r.status === 200) { c.put(request.url, r.clone()); recorta(c); }
    return r;
  } catch { return new Response('', { status: 504 }); }
}
let recortando = false;
async function recorta(c) {
  if (recortando) return;
  recortando = true;
  try { const k = await c.keys(); if (k.length > TOPE_TESELAS) for (const x of k.slice(0, k.length - TOPE_TESELAS)) await c.delete(x); } finally { recortando = false; }
}
