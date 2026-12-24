// Geometria y formato de distancias. Sin dependencias.

const R = 6371008.8;
const rad = (d) => d * Math.PI / 180;

/** Distancia en metros entre dos [lat, lon]. */
export function distancia([la1, lo1], [la2, lo2]) {
  const f1 = rad(la1), f2 = rad(la2);
  const a = Math.sin(rad(la2 - la1) / 2) ** 2 +
    Math.cos(f1) * Math.cos(f2) * Math.sin(rad(lo2 - lo1) / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** "450 m" o "2,3 km". */
export function formateaDistancia(m) {
  if (!isFinite(m)) return '—';
  if (m < 950) return `${Math.round(m / 10) * 10} m`;
  return `${(m / 1000).toFixed(m < 9500 ? 1 : 0).replace('.', ',')} km`;
}

/** Tiempo a pie a 4,5 km/h, redondeado a minutos utiles. */
export function tiempoAPie(m) {
  const min = Math.round(m / 75);
  if (min < 1) return 'menos de 1 min';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return `${h} h ${min % 60} min`;
}

/** Punto dentro de un GeoJSON Polygon o MultiPolygon, con agujeros. */
export function dentro([lat, lon], geom) {
  const partes = geom.type === 'MultiPolygon' ? geom.coordinates
    : geom.type === 'Polygon' ? [geom.coordinates] : [];
  for (const poly of partes) {
    let en = false;
    for (let a = 0; a < poly.length; a++) {
      const anillo = poly[a];
      let c = false;
      for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
        const [xi, yi] = anillo[i], [xj, yj] = anillo[j];
        if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) c = !c;
      }
      if (a === 0) { if (!c) break; en = true; } else if (c) { en = false; break; }
    }
    if (en) return true;
  }
  return false;
}

/** [[sw],[ne]] que encuadra una lista de [lat, lon]. */
export function encuadre(lls, margen = 0.004) {
  if (!lls.length) return null;
  let la0 = 90, lo0 = 180, la1 = -90, lo1 = -180;
  for (const [la, lo] of lls) {
    la0 = Math.min(la0, la); la1 = Math.max(la1, la);
    lo0 = Math.min(lo0, lo); lo1 = Math.max(lo1, lo);
  }
  const m = Math.max(margen, (la1 - la0) * 0.12, (lo1 - lo0) * 0.12);
  return [[lo0 - m, la0 - m], [lo1 + m, la1 + m]];
}

/** El elemento mas cercano de una lista con .ll, con su distancia. */
export function masCercano(ll, lista) {
  let mejor = null, mejorD = Infinity;
  for (const it of lista) {
    const d = distancia(ll, it.ll);
    if (d < mejorD) { mejorD = d; mejor = it; }
  }
  return mejor ? { ...mejor, d: mejorD } : null;
}
