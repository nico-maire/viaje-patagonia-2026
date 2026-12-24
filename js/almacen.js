// Todo lo que se marca, mueve o añade vive en localStorage de este móvil.
const PREFIJO = 'viaje-patagonia-2026.';
const leer = (k, def) => { try { const v = localStorage.getItem(PREFIJO + k); return v === null ? def : JSON.parse(v); } catch { return def; } };
const escribir = (k, v) => { try { localStorage.setItem(PREFIJO + k, JSON.stringify(v)); } catch {} };

/** Un objeto guardado con clave y valor. */
const mapa = (clave) => ({
  datos: leer(clave, {}),
  pon(k, v) { this.datos[k] = v; escribir(clave, this.datos); },
  quita(k) { delete this.datos[k]; escribir(clave, this.datos); },
  todo(v) { this.datos = v; escribir(clave, v); },
});
export const casas = mapa('casas');         // { id: { ll, n, dir, nota } }: privado, nunca en el repositorio
for (const [k, v] of Object.entries(casas.datos)) if (Array.isArray(v)) casas.datos[k] = { ll: v }; // formato de la versión 1
export const marcas = mapa('marcas');       // { "26/centrovla": { t, auto } }
export const itin = mapa('itin');           // { 26: { ini, items: [...] } }: solo los días cambiados
export const eliminados = mapa('eliminados'); // { 30: [{ id, uid, dur }] }: paradas quitadas, para recuperarlas
export const trazados = mapa('trazados2');  // carreteras pedidas desde el móvil
export const cache = mapa('cache');         // pronóstico
export const prefs = {
  datos: { tema: 'auto', base: 'mapa', ruta: true, seguir: false, ...leer('prefs2', {}) },
  set(k, v) { this.datos[k] = v; escribir('prefs2', this.datos); },
  get(k) { return this.datos[k]; },
};
export const propios = {
  lista: leer('propios', []),
  guarda() { escribir('propios', this.lista); },
  anade(p) { const x = { ...p, id: 'mio-' + Date.now().toString(36), propio: true, k: 'mio', dur: 60 }; this.lista.push(x); this.guarda(); return x; },
  borra(id) { this.lista = this.lista.filter((p) => p.id !== id); this.guarda(); },
};
