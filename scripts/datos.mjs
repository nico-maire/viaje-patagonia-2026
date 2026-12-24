// Genera data/viaje.json a partir de scripts/plan.mjs y de los trazados de OSRM y OSM
// guardados en data/osrm-crudo.json.  Uso: npm run datos
import { readFile, writeFile } from 'node:fs/promises';
import { categorias, ciudades, puntos, dias } from './plan.mjs';
const { T, L } = JSON.parse(await readFile(new URL('../data/osrm-crudo.json', import.meta.url)));

function decodifica(s) {
  let i = 0, la = 0, lo = 0; const out = [];
  const num = () => { let r = 0, d = 0, b; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << d; d += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; };
  while (i < s.length) { la += num(); lo += num(); out.push([lo / 1e5, la / 1e5]); }
  return out;
}
// Douglas-Peucker: quita los puntos que no cambian el dibujo (unos 10 m)
function simplifica(p, tol = 0.0001) {
  if (p.length < 3) return p;
  const [ax, ay] = p[0], [bx, by] = p.at(-1), k = 0.76;
  let m = 0, mi = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const dx = (bx - ax) * k, dy = by - ay, px = (p[i][0] - ax) * k, py = p[i][1] - ay, l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, (px * dx + py * dy) / l)) : 0;
    const d = Math.hypot(px - t * dx, py - t * dy);
    if (d > m) { m = d; mi = i; }
  }
  return m <= tol ? [p[0], p.at(-1)] : [...simplifica(p.slice(0, mi + 1), tol).slice(0, -1), ...simplifica(p.slice(mi), tol)];
}
const tramos = Object.fromEntries(Object.entries(T).map(([k, [m, s, g]]) => [k, { m, s, g: simplifica(decodifica(g)) }]));
const lagos = Object.values(L).map(([, g]) => g);
const ids = new Set(puntos.map((p) => p.id));
for (const d of dias) for (const [id] of [...d.r, ...d.op]) if (!ids.has(id)) throw new Error(`Falta el punto ${id}`);
const salida = { titulo: 'Patagonia, 24 al 30 de diciembre de 2026', mes: 12, anio: 2026, categorias, ciudades, dias, puntos, tramos, lagos };
const txt = JSON.stringify(salida);
await writeFile(new URL('../data/viaje.json', import.meta.url), txt);
console.log(`${puntos.length} puntos, ${Object.keys(tramos).length} tramos, ${(txt.length / 1024).toFixed(0)} KB`);
