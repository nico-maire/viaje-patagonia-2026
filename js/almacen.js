// Todo lo que el usuario marca o anade vive en localStorage, con una sola clave
// por concepto para que sea facil de inspeccionar y de borrar.

const PREFIJO = 'viaje-patagonia-2026.';
const leer = (k, pordefecto) => {
  try { const v = localStorage.getItem(PREFIJO + k); return v === null ? pordefecto : JSON.parse(v); }
  catch { return pordefecto; }
};
const escribir = (k, v) => { try { localStorage.setItem(PREFIJO + k, JSON.stringify(v)); } catch {} };

class Conjunto {
  constructor(clave) { this.clave = clave; this.set = new Set(leer(clave, [])); }
  tiene(id) { return this.set.has(id); }
  alterna(id) {
    this.set.has(id) ? this.set.delete(id) : this.set.add(id);
    escribir(this.clave, [...this.set]);
    return this.set.has(id);
  }
  get tamano() { return this.set.size; }
  get todos() { return [...this.set]; }
  vacia() { this.set.clear(); escribir(this.clave, []); }
}

export const favoritos = new Conjunto('favoritos');
export const hechos = new Conjunto('hechos');

/* ---------- Puntos propios ---------- */

export const propios = {
  lista: leer('propios', []),
  guarda() { escribir('propios', this.lista); },
  anade(p) {
    const id = 'mio-' + Date.now().toString(36);
    const nuevo = { ...p, id, propio: true, k: p.k || 'mio', d: [], creado: new Date().toISOString() };
    this.lista.push(nuevo); this.guarda();
    return nuevo;
  },
  borra(id) { this.lista = this.lista.filter((p) => p.id !== id); this.guarda(); },
  renombra(id, n) { const p = this.lista.find((x) => x.id === id); if (p) { p.n = n; this.guarda(); } },
};

/* ---------- Preferencias ---------- */

export const prefs = {
  datos: leer('prefs', { tema: 'auto', base: 'mapa', capas: { ruta: true, comer: true }, seguir: false }),
  set(k, v) { this.datos[k] = v; escribir('prefs', this.datos); },
  get(k) { return this.datos[k]; },
};

/* ---------- Alojamientos: solo en este móvil, nunca en el repositorio ---------- */

export const casas = {
  datos: leer('casas', {}),
  pon(id, ll) { this.datos[id] = ll; escribir('casas', this.datos); },
  quita(id) { delete this.datos[id]; escribir('casas', this.datos); },
};

/** Opcionales sumadas a cada día, como "26/duendes". */
export const sumadas = new Conjunto('sumadas');

/* ---------- Trazados calculados en el móvil para alojamientos y opcionales ---------- */

export const trazados = {
  datos: leer('trazados', {}),
  pon(k, t) { this.datos[k] = t; escribir('trazados', this.datos); },
};
