/* Service worker: la app y los datos se guardan al instalar, asi que abre y
   funciona sin cobertura. Las teselas del mapa se guardan a medida que se ven,
   con un tope para no llenar el movil. */

const CACHE_APP = 'patagonia-app-v1';
const CACHE_TESELAS = 'patagonia-teselas-v1'; // la misma que js/descarga.js
const TOPE_TESELAS = 6000;

const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'js/app.js',
  'js/mapa.js',
  'js/geo.js',
  'js/descarga.js',
  'js/enlaces.js',
  'js/almacen.js',
  'js/estilos-mapa.js',
  'vendor/maplibre-gl.js',
  'vendor/maplibre-gl.css',
  'data/viaje.json',
  'iconos/icono.svg',
  'iconos/icono-180.png',
  'iconos/icono-192.png',
  'iconos/icono-512.png',
];

const HOSTS_MAPA = ['tiles.openfreemap.org', 'server.arcgisonline.com'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE_APP);
    // addAll falla entero si un archivo falla; se guardan de uno en uno.
    await Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const vivos = [CACHE_APP, CACHE_TESELAS];
    for (const k of await caches.keys()) {
      // El viaje a Brasil vive en el mismo dominio: solo se tocan las cachés propias.
      if (k.startsWith('patagonia-') && !vivos.includes(k)) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Teselas y estilo del mapa: primero la cache, y se refresca por detras.
  if (HOSTS_MAPA.includes(url.hostname)) {
    e.respondWith(teselas(request));
    return;
  }

  if (url.origin !== location.origin) return;

  // Navegacion: red primero para coger cambios, cache si no hay.
  if (request.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const r = await fetch(request);
        (await caches.open(CACHE_APP)).put('index.html', r.clone());
        return r;
      } catch {
        return (await caches.match('index.html')) || Response.error();
      }
    })());
    return;
  }

  // Resto de lo propio: cache primero, que es lo que hace que abra sin cobertura.
  e.respondWith((async () => {
    const hit = await caches.match(request, { ignoreSearch: false });
    if (hit) {
      fetch(request).then((r) => r.ok && caches.open(CACHE_APP).then((c) => c.put(request, r))).catch(() => {});
      return hit;
    }
    try {
      const r = await fetch(request);
      if (r.ok) (await caches.open(CACHE_APP)).put(request, r.clone());
      return r;
    } catch {
      return new Response('Sin conexión', { status: 503, statusText: 'Sin conexión' });
    }
  })());
});

async function teselas(request) {
  const c = await caches.open(CACHE_TESELAS);
  const hit = await c.match(request.url, { ignoreVary: true });
  if (hit) return hit;
  try {
    const r = await fetch(request);
    if (r.status === 200) { c.put(request.url, r.clone()); recorta(c); }
    return r;
  } catch {
    return hit || new Response('', { status: 504 });
  }
}

let recortando = false;
async function recorta(c) {
  if (recortando) return;
  recortando = true;
  try {
    const claves = await c.keys();
    if (claves.length > TOPE_TESELAS) {
      for (const k of claves.slice(0, claves.length - TOPE_TESELAS)) await c.delete(k);
    }
  } finally { recortando = false; }
}
