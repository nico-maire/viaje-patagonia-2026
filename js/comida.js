// Dónde comer, tomar algo, cargar nafta o comprar, según la hora y el lugar. Funciona sin conexión.
import * as P from './plan.js';
export const TIPOS = {
  comer: { n: 'Comer', q: 'restaurantes', t: ['com', 'cer', 'rap'] },
  cafe: { n: 'Café y té', q: 'cafeterías', t: ['caf', 'te'] },
  rapido: { n: 'Rápido', q: 'empanadas y pizzas', t: ['rap', 'caf'] },
  cerveza: { n: 'Cervecería', q: 'cervecerías', t: ['cer'] },
  super: { n: 'Súper', q: 'supermercados', ids: ['super-bari', 'super-vla', 'super-sma'] },
  nafta: { n: 'Nafta', q: 'estaciones de servicio', ids: ['nafta-bari', 'nafta-melipal', 'nafta-vla', 'nafta-sma', 'nafta-junin'] },
};
export const tipoSegunHora = (m) => (m < 690 ? 'cafe' : m < 960 ? 'comer' : m < 1140 ? 'cafe' : 'comer');
// Un 4,9 con 40 opiniones no le gana a un 4,7 con 5.000
const puntaje = (s) => (s.v ? (s.v * s.nv + 4.35 * 250) / (s.nv + 250) : 4.2);

/**
 * desde: punto de partida. filas: lo que queda del día, ya calculado. modo: cerca | camino | mejor.
 */
export function busca({ desde, n, hora, tipo, modo, filas = [] }) {
  const T = TIPOS[tipo];
  const lista = T.ids ? T.ids.map(P.porId) : P.sitios().filter((s) => T.t.includes(s.t));
  const tramos = [];
  if (modo === 'camino') {
    let a = { p: desde, sale: hora };
    for (const f of filas) { if (f.ini > hora + 210) break; tramos.push({ a: a.p, sale: Math.max(hora, a.sale), b: f }); a = { p: f, sale: f.fin }; }
  }
  const out = [];
  for (const s of lista) {
    let min, desvio = null, llega;
    if (tramos.length) {
      let m = null;
      for (const t of tramos) {
        const ida = P.viaje(t.a, s, true).min, d = ida + P.viaje(s, t.b, true).min - P.viaje(t.a, t.b, true).min;
        if (!m || d < m.d) m = { d, ida, llega: t.sale + ida, tras: t.a };
      }
      ({ llega } = m); desvio = Math.max(0, m.d); min = m.ida; s._tras = m.tras;
      if (desvio > 40) continue;
    } else {
      min = P.viaje(desde, s, true).min; llega = hora + min;
      if (min > (modo === 'mejor' ? 75 : 60)) continue;
    }
    const ab = P.abierto(s, n), v = ab?.find(([a, b]) => llega >= a && llega < b - 20), luego = ab?.find(([a]) => a > llega && a - llega <= 45);
    if (ab && !v && !luego) continue;
    const espera = ab && !v ? luego[0] - llega : 0, pj = puntaje(s), fiesta = !!s.fx?.includes(n), duda = !fiesta && (P.festivoSinConfirmar(s, n) || !ab);
    const costo = modo === 'mejor' ? -pj * 100 + Math.max(0, min - 12) * 0.7 + espera * 0.5
      : (desvio ?? min) - (pj - 4.4) * (modo === 'camino' ? 14 : 9) + espera * 0.4;
    out.push({ s, min, desvio, llega, fiesta, cierra: (v || luego)?.[1] ?? null, espera, duda, tras: s._tras, costo: costo + (fiesta ? (modo === 'mejor' ? -25 : -8) : 0) + (duda ? (n <= 25 ? 14 : 4) : 0) + (modo === 'camino' ? (llega - hora) * 0.15 : 0) });
  }
  return out.sort((a, b) => a.costo - b.costo).slice(0, 7);
}
export const enVivo = (tipo, ll) => `https://www.google.com/maps/search/${encodeURIComponent(TIPOS[tipo].q)}/@${ll[0].toFixed(5)},${ll[1].toFixed(5)},14z`;
