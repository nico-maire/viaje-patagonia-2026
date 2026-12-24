// Motor del itinerario: tiempos entre puntos, cálculo de horas, mover y ordenar.
// Funciona sin conexión: los tiempos entre los 170 puntos vienen en data/rutas.json.
import { distancia } from './geo.js';
import { casas, eliminados, itin, marcas, propios, trazados } from './almacen.js';

let D, R, comida, indice;
export const aMin = (h) => { const [a, b] = h.split(':'); return +a * 60 + +b; };
export const aHora = (m) => { m = Math.round(m); return `${Math.floor(m / 60) % 24}:${String(((m % 60) + 60) % 60).padStart(2, '0')}`; };
export const redondea = (m) => Math.ceil(m / 5) * 5;

export function carga(datos, rutas, sitios) {
  D = datos; R = rutas;
  comida = sitios.map((c) => ({ ...c, k: 'comer', dur: c.t === 'com' ? 75 : 40, note: c.d, sitio: true }));
  indice = new Map(R.ids.map((id, i) => [id, i]));
  indice.set('casa-bari2', indice.get('casa-bari1'));
}
export const sitios = () => comida;

/* ---------------- Puntos ---------------- */

export function porId(id) {
  const p = D.puntos.find((x) => x.id === id);
  if (p) {
    const c = p.k === 'casa' && casas.datos[id];
    return c ? { ...p, ll: c.ll, llBase: p.ll, aprox: false, ...(c.n ? { alias: c.n } : {}), dir: c.dir, priv: c.nota } : p;
  }
  return comida.find((x) => x.id === id) || propios.lista.find((x) => x.id === id) || null;
}

/* ---------------- Tiempos ---------------- */

// Nodo de la matriz que representa a un punto, y lo que falta hasta él.
function nodo(p) {
  let i = indice.get(p.id);
  if (i !== undefined && (!p.llBase || distancia(p.ll, p.llBase) < 1500)) return { i, m: 0, ll: p.ll };
  let mejor = Infinity, ll = p.ll;
  for (const q of nodos()) { const d = distancia(p.ll, q.ll); if (d < mejor) { mejor = d; i = q.i; ll = q.ll; } }
  return { i, m: mejor, ll };
}
let _nodos;
function nodos() {
  return _nodos ||= [...D.puntos, ...comida].filter((p) => indice.has(p.id)).map((p) => ({ i: indice.get(p.id), ll: p.ll }));
}
// En pueblo se va a 30 km/h y en ruta a unos 57
const suelto = (recta) => recta * 1.4 / (recta > 3000 ? 950 : 500);
// El nodo puede quedar hacia el destino o hacia atrás: suma o resta según cuál esté más cerca
const ajuste = (p, x, b) => (x.m < 60 ? 0 : x.m * 1.35 * Math.max(-1, Math.min(1, (distancia(p.ll, b.ll) - distancia(x.ll, b.ll)) / x.m)));

/** Minutos y metros entre dos puntos. aprox = estimado, no calculado por carretera. */
export function viaje(a, b, enAuto) {
  const recta = distancia(a.ll, b.ll);
  if ((a.pie || b.pie) && !enAuto && recta < 6000) { const m = recta * 1.5; return { min: Math.round(m / 60), m, pie: true, aprox: true }; }
  if (recta < 60) return { min: 0, m: 0 };
  const x = nodo(a), y = nodo(b);
  if (x.i === y.i || recta < 1200 && (x.m > 300 || y.m > 300)) return { min: Math.max(2, Math.round(suelto(recta))), m: recta * 1.4, aprox: true };
  const extra = ajuste(a, x, b) + ajuste(b, y, a), min = R.D[x.i][y.i];
  if (min === null) return { min: Math.round(suelto(recta)) + 3, m: recta * 1.4, aprox: true };
  // OSRM no cuenta semáforos, lomas de burro ni buscar lugar: un 8 % más y un minuto
  return { min: Math.max(2, Math.round(min * 1.08 + 1 + extra / (Math.abs(extra) > 3000 ? 950 : 600))), m: Math.max(recta, R.K[x.i][y.i] * 100 + extra), aprox: Math.abs(extra) > 1500 };
}

export const lineas = () => [...Object.values(R.G).map(decodifica), ...Object.values(trazados.datos)];
const decodifica = (s) => {
  let i = 0, la = 0, lo = 0; const out = [];
  const n = () => { let r = 0, d = 0, b; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << d; d += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; };
  while (i < s.length) { la += n(); lo += n(); out.push([lo / 1e5, la / 1e5]); }
  return out;
};
const pedidos = new Set();
/** Línea por carretera entre dos puntos. Sin trazado guardado, pide uno y mientras tanto devuelve una recta. */
export function trazado(a, b, alLlegar) {
  const fin = [[a.ll[1], a.ll[0]], [b.ll[1], b.ll[0]]];
  if (a.pie || b.pie) return { g: fin, recta: true };
  const n = (p) => (p.id === 'casa-bari2' ? 'casa-bari1' : p.id);
  const cerca = (p) => !p.llBase || distancia(p.ll, p.llBase) < 1500;
  if (cerca(a) && cerca(b)) {
    const d = R.G[`${n(a)}|${n(b)}`], v = R.G[`${n(b)}|${n(a)}`];
    if (d || v) { const g = decodifica(d || v); if (!d) g.reverse(); return { g: [fin[0], ...g, fin[1]] }; }
  }
  if (distancia(a.ll, b.ll) < 60) return { g: fin };
  const k = [...a.ll, ...b.ll].map((x) => x.toFixed(4)).join(',');
  if (trazados.datos[k]) return { g: trazados.datos[k] };
  if (alLlegar && navigator.onLine && !pedidos.has(k)) {
    pedidos.add(k);
    fetch(`https://router.project-osrm.org/route/v1/driving/${fin[0]};${fin[1]}?overview=simplified&geometries=geojson`)
      .then((r) => r.json()).then((r) => { trazados.pon(k, r.routes[0].geometry.coordinates.map((c) => c.map((x) => +x.toFixed(5)))); alLlegar(); })
      .catch(() => setTimeout(() => pedidos.delete(k), 60000));
  }
  return { g: fin, recta: true };
}

/* ---------------- Horarios ---------------- */

/** Tramos abiertos de un sitio el día n de diciembre. null = no se sabe. */
export function abierto(p, n) {
  if (p.ex && p.ex[n]) return p.ex[n];
  return p.s ? p.s[new Date(D.anio, D.mes - 1, n).getDay()] : null;
}
export const festivoSinConfirmar = (p, n) => (n === 24 || n === 25) && !(p.ex && p.ex[n]) && p.k !== 'vuelo' && !!p.s && !p.s.every((d) => d?.[0]?.[0] === 0 && d[0][1] === 1440);

/* ---------------- Itinerario ---------------- */

const original = (n) => {
  const d = D.dias.find((x) => x.n === n), vistos = {};
  return { ini: d.ini, items: d.r.map(([id, x = {}]) => { vistos[id] = (vistos[id] || 0) + 1; return { id, uid: vistos[id] > 1 ? `${id}~${vistos[id]}` : id, ...x }; }) };
};
export const lee = (n) => { const x = itin.datos[n] || original(n); return { ini: x.ini, items: x.items.map((i) => ({ ...i })) }; };
export const cambiado = (n) => !!itin.datos[n] || !!eliminados.datos[n];
export const guarda = (n, x) => itin.pon(n, x);
export const restaura = (n) => { itin.quita(n); eliminados.quita(n); };
export const clave = (n, uid) => `${n}/${uid}`;
/** Lo que no se mueve de día: vuelos y alojamientos. */
export const anclado = (it) => { const p = porId(it.id); return p.k === 'casa' || p.k === 'vuelo'; };
export const diaDe = (id) => D.dias.find((d) => lee(d.n).items.some((i) => i.id === id))?.n ?? null;

/**
 * Calcula las horas de un día. vivo = { ahora, yo } recalcula desde este momento.
 */
export function calcula(n, x = lee(n), vivo = null) {
  const filas = []; let t = aMin(x.ini), manejo = 0, metros = 0, problemas = 0, espera = 0;
  let ultimo = -1;
  if (vivo) x.items.forEach((it, i) => { if (marcas.datos[clave(n, it.uid)]) ultimo = i; });
  if (vivo && ultimo < 0 && porId(x.items[0].id)?.k === 'casa') ultimo = 0; // salir del alojamiento no se marca
  let orden = 0;
  x.items.forEach((it, i) => {
    const p = porId(it.id); if (!p) return;
    const prev = filas.at(-1), marca = marcas.datos[clave(n, it.uid)];
    const f = { ...p, ...it, p, avisos: [], hecho: !!marca, salida: i === 0 && p.k === 'casa' };
    f.dur = it.dur ?? (p.k === 'casa' ? 0 : p.dur ?? 60);
    f.orden = p.k === 'casa' ? null : ++orden;
    let llega = t;
    if (prev) {
      f.viaje = viaje(prev, f);
      if (vivo && i === ultimo + 1) {
        // Desde acá manda el reloj: lo que quede de la parada actual y el viaje desde donde estés
        const m = ultimo >= 0 ? marcas.datos[clave(n, x.items[ultimo].uid)] : null;
        const sale = m?.auto ? Math.max(vivo.ahora, m.t + prev.dur) : Math.max(vivo.ahora, m ? 0 : t);
        t = sale;
        if (vivo.yo && distancia(vivo.yo, f.ll) < 150000 && !m?.auto) f.viaje = { ...viaje({ id: '', ll: vivo.yo }, f, true), vivo: true };
      }
      llega = t + f.viaje.min;
      if (!f.viaje.pie) { manejo += f.viaje.min; metros += f.viaje.m; }
    }
    if (marca && vivo) { f.llega = marca.t; t = marca.t + (marca.auto ? f.dur : 0); f.ini = f.llega; f.fin = t; filas.push(f); return; }
    const mal = (txt) => { f.avisos.push({ txt, mal: true }); problemas++; };
    let ini = llega;
    if (it.fija) {
      const h = aMin(it.fija);
      if (llega > h) mal(`Llegás ${dura(llega - h)} tarde a las ${it.fija}`); else { f.espera = i ? h - llega : 0; espera += f.espera; ini = h; }
    }
    if (it.tope && llega > aMin(it.tope)) mal(`Hay que estar antes de las ${it.tope}`);
    if (p.k === 'casa' && i > 0 && p.desde && llega < aMin(p.desde) && x.items.findIndex((y) => y.id === it.id) === i && n === +p.entra.slice(0, 2)) f.avisos.push({ txt: `El check-in es desde las ${p.desde}` });
    if (f.salida && p.lim && n === +p.sale.slice(0, 2) && t > aMin(p.lim)) mal(`Hay que dejar el alojamiento a las ${p.lim}`);
    const ab = p.k === 'casa' || p.k === 'vuelo' ? null : abierto(p, n);
    if (ab) {
      const hoy = ab.find(([a, b]) => ini >= a && ini < b), luego = ab.find(([a]) => a > ini);
      if (!ab.length) mal('No abre ese día');
      else if (!hoy && luego && luego[0] - ini <= 30) { f.espera = (f.espera || 0) + luego[0] - ini; ini = luego[0]; }
      else if (!hoy) mal(luego ? `Abre a las ${aHora(luego[0])}` : `Cierra a las ${aHora(ab.at(-1)[1])}`);
      else if (hoy[1] - ini < Math.min(f.dur, 30)) f.avisos.push({ txt: `Cierra a las ${aHora(hoy[1])}` });
      if (ab.length && festivoSinConfirmar(p, n)) f.avisos.push({ txt: 'Feriado: confirmá que abra' });
    }
    if (['mirador', 'lago', 'paseo'].includes(p.k) && p.id !== 'centro' && ini > 1285) f.avisos.push({ txt: 'A esa hora ya está oscureciendo' });
    f.llega = llega; f.ini = ini; f.fin = ini + f.dur;
    if (vivo && i === ultimo + 1) f.fin = Math.max(f.fin, vivo.ahora);
    t = f.fin;
    filas.push(f);
  });
  const fin = filas.at(-1)?.llega ?? t;
  if (fin > 1380) problemas++;
  return { filas, manejo, metros, problemas, espera, fin };
}
export const dura = (m) => (m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)} h${Math.round(m % 60) ? ` ${Math.round(m % 60)} min` : ''}`);

/* ---------------- Mover, sumar, ordenar ---------------- */

const nota = (c) => c.problemas * 1000 + c.manejo + c.espera * 0.2;

/** Mejor hueco para meter una parada en un día, con lo que cuesta. */
export function mejorHueco(n, item, hora = null) {
  const x = lee(n); x.items = x.items.filter((i) => i.uid !== item.uid || i.id !== item.id);
  const antes = calcula(n, x);
  let mejor = null;
  const hasta = anclado(x.items.at(-1)) ? x.items.length - 1 : x.items.length;
  for (let i = 1; i <= hasta; i++) {
    const y = { ini: x.ini, items: [...x.items.slice(0, i), item, ...x.items.slice(i)] }, c = calcula(n, y), h = c.filas.find((q) => q.uid === item.uid).ini;
    const v = nota(c) + (hora === null ? 0 : Math.abs(h - hora) * 2);
    if (!mejor || v < mejor.v) mejor = { x: y, c, i, v };
  }
  if (!mejor) return null;
  const f = mejor.c.filas.find((q) => q.uid === item.uid);
  const nuevos = mejor.c.problemas - antes.problemas;
  return { n, ...mejor, extra: mejor.c.manejo - antes.manejo, hora: f.ini, aviso: f.avisos.find((a) => a.mal)?.txt || (nuevos > 0 ? 'No entra: antes habría que quitar otra parada' : ''), cabe: nuevos <= 0, tras: mejor.x.items[mejor.i - 1].id };
}
const nuevoUid = (id) => { let u = id, k = 2; const hay = new Set(D.dias.flatMap((d) => lee(d.n).items.map((i) => i.uid))); while (hay.has(u)) u = `${id}~${k++}`; return u; };
/** Paradas eliminadas de un día. */
export const elim = (n) => (eliminados.datos[n] || (D.dias.find((d) => d.n === n).elim || []).map(([id, x = {}]) => ({ id, uid: id, ...x }))).filter((i) => porId(i.id));
/** La misma parada, con un identificador libre en el día de destino. */
export const paraDia = (n, item) => (lee(n).items.some((i) => i.uid === item.uid) ? { ...item, uid: nuevoUid(item.id) } : item);
/** Cambia de lugar una parada: paso -1 sube, 1 baja. null si no se puede. */
export function corre(n, uid, paso) {
  const x = lee(n), i = x.items.findIndex((q) => q.uid === uid), j = i + paso, tope = anclado(x.items.at(-1)) ? x.items.length - 2 : x.items.length - 1;
  if (i < 1 || anclado(x.items[i]) || j < 1 || j > tope) return null;
  x.items.splice(j, 0, x.items.splice(i, 1)[0]);
  return x;
}
export const itemNuevo = (id, x = {}) => ({ id, uid: nuevoUid(id), ...x });

/** Puntos sin día que quedan cerca del recorrido de n. */
export function sugerencias(n, max = 5) {
  const usados = new Set(D.dias.flatMap((d) => [...lee(d.n).items, ...elim(d.n)].map((i) => i.id)));
  return D.puntos.filter((p) => !usados.has(p.id) && ['mirador', 'lago', 'paseo', 'comer'].includes(p.k))
    .map((p) => ({ p, h: mejorHueco(n, { id: p.id, uid: p.id }) })).filter(({ h }) => h && h.cabe && h.extra <= 90 && h.c.fin <= 1320)
    .sort((a, b) => a.h.extra - b.h.extra).slice(0, max);
}

/** Reordena las paradas de un día para manejar menos sin llegar tarde a nada. */
export function ordena(n) {
  const x = lee(n), a = x.items[0], z = anclado(x.items.at(-1)) ? x.items.at(-1) : null;
  const medio = x.items.slice(1, z ? -1 : undefined).filter((i) => !marcas.datos[clave(n, i.uid)]), hechas = x.items.slice(1, z ? -1 : undefined).filter((i) => marcas.datos[clave(n, i.uid)]);
  let mejor = { items: x.items, v: nota(calcula(n, x)) };
  const quieto = (items) => items.every((i, k) => !anclado(i) || x.items[k].uid === i.uid);
  const prueba = (m) => { const items = [a, ...hechas, ...m, ...(z ? [z] : [])]; if (!quieto(items)) return; const v = nota(calcula(n, { ini: x.ini, items })); if (v < mejor.v - 0.5) mejor = { items, v }; };
  if (medio.length <= 7) (function p(r, q) { if (!q.length) return prueba(r); q.forEach((e, i) => p([...r, e], [...q.slice(0, i), ...q.slice(i + 1)])); })([], medio);
  else for (let v = 0; v < 6; v++) {
    const m = mejor.items.filter((i) => medio.some((y) => y.uid === i.uid)), base = mejor.v;
    for (let i = 0; i < m.length; i++) for (let j = 0; j < m.length; j++) { if (i === j) continue; const c = [...m]; c.splice(j, 0, c.splice(i, 1)[0]); prueba(c); }
    if (mejor.v === base) break;
  }
  return { ini: x.ini, items: mejor.items };
}
