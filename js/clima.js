// Pronóstico de Open-Meteo, sin clave. Se guarda para verlo sin conexión.
import { cache } from './almacen.js';
let D;
export async function actualiza(datos) {
  D = datos;
  const k = Object.keys(D.ciudades), c = cache.datos.clima;
  if (c && Date.now() - c.t < 3 * 3600e3) return false;
  const u = new URLSearchParams({ latitude: k.map((x) => D.ciudades[x].clima[0]).join(), longitude: k.map((x) => D.ciudades[x].clima[1]).join(),
    daily: 'temperature_2m_max,temperature_2m_min,wind_gusts_10m_max,sunset', hourly: 'precipitation_probability,cloud_cover', timezone: 'America/Argentina/Buenos_Aires', forecast_days: '8' });
  const r = await (await fetch(`https://api.open-meteo.com/v1/forecast?${u}`)).json();
  cache.pon('clima', { t: Date.now(), c: Object.fromEntries(k.map((x, i) => [x, { d: r[i].daily, h: r[i].hourly }])) });
  return true;
}
const de = (c) => cache.datos.clima?.c[c];
const f = (n) => `2026-12-${n}`;
export function delDia(c, n) {
  const x = de(c), i = x ? x.d.time.indexOf(f(n)) : -1;
  if (i < 0) return null;
  // Lo que importa es de 9 a 20: el resumen diario cuenta también la noche
  const d = x.d, h0 = x.h.time.indexOf(`${f(n)}T09:00`), tramo = (k) => x.h[k].slice(h0, h0 + 12);
  const lluvia = Math.max(...tramo('precipitation_probability')), nubes = tramo('cloud_cover').reduce((a, v) => a + v, 0) / 12;
  return { cielo: lluvia >= 50 ? 'Puede llover' : nubes < 25 ? 'Despejado' : nubes < 60 ? 'Algo nublado' : 'Nublado', max: Math.round(d.temperature_2m_max[i]), min: Math.round(d.temperature_2m_min[i]), lluvia, rafaga: Math.round(d.wind_gusts_10m_max[i]), ocaso: d.sunset[i].slice(11) };
}
export function aLaHora(c, n, min) {
  const x = de(c), i = x ? x.h.time.indexOf(`${f(n)}T${String(Math.min(23, Math.floor(min / 60))).padStart(2, '0')}:00`) : -1;
  return i < 0 ? null : { lluvia: x.h.precipitation_probability[i], nubes: x.h.cloud_cover[i] };
}
export const edad = () => (cache.datos.clima ? Date.now() - cache.datos.clima.t : null);
