// Guarda en el móvil el mapa de todo el recorrido, para usarlo sin señal.
// Escribe en la misma caché de teselas que lee el service worker.
import { ESTILO_MAPA, ESTILO_MAPA_OSCURO } from './estilos-mapa.js';
export const CACHE_TESELAS = 'patagonia-teselas-v1';

const tesela = (lo, la, z) => {
  const n = 2 ** z, r = la * Math.PI / 180;
  return [Math.floor((lo + 180) / 360 * n), Math.floor((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * n)];
};

/** Teselas que tocan la ruta: corredor con un margen de una a cada lado. */
export function teselas(D, extra = [], zMax = 14) {
  const set = new Set();
  const lineas = Object.values(D.tramos).map((t) => t.g);
  const sueltos = [...D.puntos.map((p) => p.ll), ...extra].map(([la, lo]) => [[lo, la]]);
  for (let z = 0; z <= zMax; z++) {
    const paso = 180 / 2 ** z;
    for (const g of [...lineas, ...sueltos]) for (let i = 0; i < g.length; i++) {
      const a = g[i], b = g[i + 1] || a;
      const k = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / paso));
      for (let s = 0; s < k; s++) {
        const [x, y] = tesela(a[0] + (b[0] - a[0]) * s / k, a[1] + (b[1] - a[1]) * s / k, z);
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
          const m = 2 ** z;
          if (x + dx >= 0 && y + dy >= 0 && x + dx < m && y + dy < m) set.add(`${z}/${x + dx}/${y + dy}`);
        }
      }
    }
  }
  return [...set];
}

export async function descargaMapa(D, extra, alAvanzar) {
  const cache = await caches.open(CACHE_TESELAS);
  const trae = async (u) => {
    const hit = await cache.match(u, { ignoreVary: true });
    if (hit) return hit;
    const r = await fetch(u);
    // Un 204 o 404 es una tesela sin contenido: no es un fallo
    if (r.ok && r.status === 200) await cache.put(u, r.clone());
    else if (r.status !== 404 && r.status !== 204) throw new Error(r.status);
    return r;
  };
  const urls = new Set();
  for (const e of [ESTILO_MAPA, ESTILO_MAPA_OSCURO]) {
    const estilo = await (await trae(e)).json();
    const sprites = typeof estilo.sprite === 'string' ? [estilo.sprite] : (estilo.sprite || []).map((s) => s.url);
    for (const s of sprites) for (const x of ['', '@2x']) { urls.add(`${s}${x}.json`); urls.add(`${s}${x}.png`); }
    const fuentes = new Set();
    for (const c of estilo.layers) {
      const f = c.layout?.['text-font'];
      if (Array.isArray(f) && f.every((x) => typeof x === 'string')) fuentes.add(f.join(','));
    }
    for (const f of fuentes) for (const r of ['0-255', '256-511']) {
      urls.add(estilo.glyphs.replace('{fontstack}', encodeURIComponent(f)).replace('{range}', r));
    }
    for (const s of Object.values(estilo.sources)) {
      if (!['vector', 'raster'].includes(s.type)) continue;
      const j = s.url ? await (await trae(s.url)).json() : s;
      const z1 = Math.min(j.maxzoom ?? 14, 14);
      for (const t of teselas(D, extra, z1)) {
        const [z, x, y] = t.split('/');
        if (+z >= (j.minzoom ?? 0)) urls.add(j.tiles[0].replace('{z}', z).replace('{x}', x).replace('{y}', y));
      }
    }
  }
  const cola = [...urls], total = cola.length;
  let hechas = 0, fallos = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let u; (u = cola.pop());) {
      try { await trae(u); } catch { fallos++; }
      if (++hechas % 10 === 0 || hechas === total) alAvanzar(hechas, total);
    }
  }));
  try { await navigator.storage?.persist?.(); } catch {}
  return { total, fallos };
}
