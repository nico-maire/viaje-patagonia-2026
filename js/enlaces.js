// Enlaces universales de Google Maps. No necesitan clave de API y abren la app
// nativa en iOS y en Android cuando está instalada; si no, la web.
// https://developers.google.com/maps/documentation/urls/get-started
const BASE = 'https://www.google.com/maps';
const c = ([la, lo]) => `${la.toFixed(6)},${lo.toFixed(6)}`;

/** Arranca la navegación desde donde estés hasta el punto. */
export function navega(p) {
  const q = new URLSearchParams({ api: '1', destination: c(p.ll), travelmode: p.pie ? 'walking' : 'driving', dir_action: 'navigate' });
  if (p.g) q.set('destination_place_id', p.g);
  return `${BASE}/dir/?${q}`;
}

/** Ficha del sitio en Google Maps: fotos, reseñas y horarios. */
export function ficha(p) {
  const q = new URLSearchParams({ api: '1', query: p.g ? p.n : c(p.ll) });
  if (p.g) q.set('query_place_id', p.g);
  return `${BASE}/search/?${q}`;
}

/** Google admite 9 paradas intermedias en la app: un día más largo sale en varios enlaces.
 *  Sin origen, Google sale de la posición actual del móvil. */
export function rutas(puntos, origen) {
  const out = []; let desde = origen, resto = [...puntos];
  while (resto.length) {
    const lote = resto.splice(0, 10);
    const q = new URLSearchParams({ api: '1', destination: c(lote.at(-1).ll), travelmode: 'driving' });
    if (desde) q.set('origin', c(desde));
    if (lote.length > 1) q.set('waypoints', lote.slice(0, -1).map((p) => c(p.ll)).join('|'));
    out.push(`${BASE}/dir/?${q}`);
    desde = lote.at(-1).ll;
  }
  return out;
}

/* ---------- Lectura de coordenadas pegadas por el usuario ---------- */

const EN_RANGO = (la, lo) => Math.abs(la) <= 90 && Math.abs(lo) <= 180 && (la !== 0 || lo !== 0);

/**
 * Saca [lat, lon] de lo que se pegue: URL de Google Maps, URL de OSM/Apple,
 * un geo:, o dos numeros sueltos. Devuelve null si no hay nada reconocible,
 * y { corto: true } si es un enlace acortado que no se puede resolver sin red.
 */
export function leeCoordenadas(texto) {
  const t = (texto || '').trim();
  if (!t) return null;

  if (/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(t)) return { corto: true };

  // !3d<lat>!4d<lon> es la coordenada exacta del sitio en las URL largas de Google
  const d34 = t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (d34 && EN_RANGO(+d34[1], +d34[2])) return { ll: [+d34[1], +d34[2]], origen: 'sitio de Google Maps' };

  // ?q=lat,lon  /  ?q=loc:lat,lon  /  ?destination=  /  ?query=  /  ?mlat=&mlon=  /  ?ll=
  const mlat = t.match(/[?&]mlat=(-?\d+(?:\.\d+)?)/), mlon = t.match(/[?&]mlon=(-?\d+(?:\.\d+)?)/);
  if (mlat && mlon && EN_RANGO(+mlat[1], +mlon[1])) return { ll: [+mlat[1], +mlon[1]], origen: 'OpenStreetMap' };

  const par = t.match(/[?&](?:q|query|destination|daddr|ll|sll|center)=(?:loc:)?(-?\d+(?:\.\d+)?)\s*(?:,|%2C)\s*(-?\d+(?:\.\d+)?)/i);
  if (par && EN_RANGO(+par[1], +par[2])) return { ll: [+par[1], +par[2]], origen: 'parámetro de la URL' };

  // @lat,lon,17z del centro del mapa
  const at = t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (at && EN_RANGO(+at[1], +at[2])) return { ll: [+at[1], +at[2]], origen: 'centro del mapa de la URL' };

  const geo = t.match(/^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i);
  if (geo && EN_RANGO(+geo[1], +geo[2])) return { ll: [+geo[1], +geo[2]], origen: 'enlace geo:' };

  // Dos numeros sueltos, con punto o con coma decimal
  const suelto = t.replace(/[()\s]/g, ' ').match(/^\s*(-?\d{1,3}(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:[.,]\d+)?)\s*$/);
  if (suelto) {
    const la = +suelto[1].replace(',', '.'), lo = +suelto[2].replace(',', '.');
    if (EN_RANGO(la, lo)) return { ll: [la, lo], origen: 'coordenadas' };
  }
  return null;
}
