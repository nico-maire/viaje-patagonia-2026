// Capa de mapa: MapLibre, ruta del día por carretera y marcadores.
// Los marcadores son elementos del DOM: no dependen de las fuentes del estilo
// y siguen funcionando con el estilo de emergencia sin red.
import { estiloBase, estiloSatelite, estiloOffline } from './estilos-mapa.js';
import { encuadre } from './geo.js';

const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const vacia = () => ({ type: 'FeatureCollection', features: [] });

export class Mapa {
  constructor(datos, { alPulsarPunto, alMantener }) {
    Object.assign(this, { datos, alPulsarPunto, alMantener, marcadores: new Map(), base: 'mapa', tramos: [] });
  }

  async arranca(base, sinRed) {
    this.base = base; this.sinRed = sinRed;
    this.mapa = new maplibregl.Map({
      container: 'mapa', style: this.estilo(), center: [-71.45, -40.6], zoom: 7.6,
      minZoom: 4, maxZoom: 18.5, attributionControl: { compact: true },
      dragRotate: false, pitchWithRotate: false, touchPitch: false,
    });
    this.mapa.touchZoomRotate.disableRotation();
    this.mapa.addControl(new maplibregl.ScaleControl({ maxWidth: 90, unit: 'metric' }), 'bottom-left');
    await new Promise((r) => this.mapa.once('load', r));
    this.pintaCapas();
    this.mapa.on('zoom', () => this.ajustaDetalle());
    this.ajustaDetalle();
    this.escuchaMantener();
  }

  estilo() {
    if (this.sinRed) return estiloOffline(this.datos, esOscuro());
    return this.base === 'satelite' ? estiloSatelite() : estiloBase(esOscuro());
  }

  async cambiaBase(base) {
    this.base = base;
    this.mapa.setStyle(this.estilo(), { diff: false });
    await new Promise((r) => this.mapa.once('styledata', r));
    this.pintaCapas();
  }

  retema() { this.cambiaBase(this.base); }

  pintaCapas() {
    const m = this.mapa;
    // El estilo oscuro trae los lagos casi negros: acá son lo que más orienta
    if (this.base === 'mapa' && !this.sinRed && esOscuro()) for (const l of m.getStyle().layers) {
      const pon = (k, v) => { try { m.setPaintProperty(l.id, k, v); } catch {} };
      if (l.type === 'background') pon('background-color', '#1b2826');
      else if (l['source-layer'] === 'water' && l.type === 'fill') pon('fill-color', '#1f5570');
      else if (l['source-layer'] === 'transportation' && l.type === 'line') pon('line-color', /casing/.test(l.id) ? '#22302e' : '#52635f');
      else if (l.type === 'symbol') { pon('text-color', '#c3d0cd'); pon('text-halo-color', '#14201e'); }
    }
    if (!m.getSource('ruta')) {
      m.addSource('ruta', { type: 'geojson', data: vacia() });
      const ancho = (a, b) => ['interpolate', ['linear'], ['zoom'], 7, a, 14, b];
      const layout = { 'line-cap': 'round', 'line-join': 'round' };
      const enAuto = ['!=', ['get', 'recta'], true];
      m.addLayer({ id: 'ruta-borde', type: 'line', source: 'ruta', layout, filter: enAuto, paint: { 'line-color': '#fff', 'line-width': ancho(5, 10), 'line-opacity': 0.9 } });
      m.addLayer({ id: 'ruta-linea', type: 'line', source: 'ruta', layout, filter: enAuto, paint: { 'line-color': ['get', 'col'], 'line-width': ancho(3, 6) } });
      // A pie, o a la espera del trazado real: línea recta discontinua
      m.addLayer({ id: 'ruta-recta', type: 'line', source: 'ruta', filter: ['==', ['get', 'recta'], true], paint: { 'line-color': ['get', 'col'], 'line-width': 3, 'line-dasharray': [1.6, 1.3] } });
    }
    this.dibujaRuta(this.tramos);
  }

  /** tramos: [{ g: [[lon,lat]…], recta, col }] */
  dibujaRuta(tramos) {
    this.tramos = tramos;
    this.mapa.getSource('ruta')?.setData({
      type: 'FeatureCollection',
      features: tramos.map((t) => ({ type: 'Feature', properties: { recta: !!t.recta, col: t.col }, geometry: { type: 'LineString', coordinates: t.g } })),
    });
  }

  dibujaPuntos(puntos) {
    const vivos = new Set(puntos.map((p) => p.id));
    for (const [id, x] of this.marcadores) if (!vivos.has(id)) { x.mk.remove(); this.marcadores.delete(id); }
    for (const p of puntos) {
      let x = this.marcadores.get(p.id);
      if (!x) {
        const el = document.createElement('button');
        el.type = 'button';
        x = { p };
        el.addEventListener('click', (ev) => { ev.stopPropagation(); this.alPulsarPunto(x.p); });
        x.mk = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, 4] }).setLngLat([p.ll[1], p.ll[0]]).addTo(this.mapa);
        this.marcadores.set(p.id, x);
      }
      x.p = p;
      x.mk.setLngLat([p.ll[1], p.ll[0]]);
      const el = x.mk.getElement();
      // Con classList, no con className: className borraría la clase que posiciona el marcador.
      el.classList.add('marca');
      el.classList.toggle('hecho', !!p.hecho);
      el.classList.toggle('sig', !!p.sig);
      el.classList.toggle('sitio', !!p.sitio && !p.deldia && !p.res);
      el.classList.toggle('deldia', !!p.deldia);
      el.classList.toggle('sel', this.seleccion === p.id);
      el.style.setProperty('--col', p.propio ? css('--acento') : (this.datos.categorias[p.k]?.col || '#777'));
      el.setAttribute('aria-label', `${p.n}${p.orden ? `, parada ${p.orden} del día` : ''}`);
      el.innerHTML = `<span class="gota"></span><span class="cara">${p.orden ? `<span class="num">${p.orden}</span>` : (ICONOS[p.propio ? 'mio' : p.k] || ICONOS.mio)}</span>`;
    }
  }

  marca(id) {
    this.seleccion = id;
    for (const [pid, x] of this.marcadores) x.mk.getElement().classList.toggle('sel', pid === id);
  }

  ponYo(ll) {
    if (!this.marcaYo) {
      const el = document.createElement('div');
      el.className = 'marca-yo';
      this.marcaYo = new maplibregl.Marker({ element: el }).setLngLat([ll[1], ll[0]]).addTo(this.mapa);
    } else this.marcaYo.setLngLat([ll[1], ll[0]]);
  }
  /** Pin provisional mientras se elige una ubicación. */
  ponBorrador(ll) {
    this.quitaBorrador();
    this.borrador = new maplibregl.Marker({ color: css('--aviso') }).setLngLat([ll[1], ll[0]]).addTo(this.mapa);
  }
  quitaBorrador() { this.borrador?.remove(); this.borrador = null; }
  quitaYo() { this.marcaYo?.remove(); this.marcaYo = null; }

  /** Mantener el dedo medio segundo sobre el mapa (o clic derecho) da la coordenada. */
  escuchaMantener() {
    let reloj = null, inicio = null;
    const para = () => { clearTimeout(reloj); reloj = null; };
    this.mapa.on('touchstart', (e) => {
      para();
      if (e.originalEvent.touches.length !== 1 || e.originalEvent.target.closest?.('.marca')) return;
      inicio = e.point;
      const { lat, lng } = e.lngLat;
      reloj = setTimeout(() => this.alMantener([lat, lng]), 550);
    });
    this.mapa.on('touchmove', (e) => { if (inicio && e.point.dist(inicio) > 8) para(); });
    for (const ev of ['touchend', 'touchcancel', 'movestart']) this.mapa.on(ev, para);
    this.mapa.on('contextmenu', (e) => { if (!('ontouchstart' in window)) this.alMantener([e.lngLat.lat, e.lngLat.lng]); });
  }

  vuelaA(lls) {
    const b = encuadre(lls, 0.006);
    if (b) this.mapa.fitBounds(b, { padding: this.relleno(), duration: 650, maxZoom: 14.5 });
  }
  vuelaAPunto(ll, zoom = 13.5) {
    // offset y no padding: el padding de easeTo se queda puesto y rompe los encuadres siguientes
    const r = this.relleno();
    this.mapa.easeTo({ center: [ll[1], ll[0]], zoom: Math.max(this.mapa.getZoom(), zoom), duration: 600, offset: [(r.left - r.right) / 2, (r.top - r.bottom) / 2] });
  }
  vuelaACiudad(b) {
    this.mapa.fitBounds([[b[0][1], b[0][0]], [b[1][1], b[1][0]]], { padding: this.relleno(), duration: 800 });
  }

  /** De lejos los marcadores se reducen a un punto para que no se amontonen. */
  ajustaDetalle() { document.body.classList.toggle('lejos', this.mapa.getZoom() < 9.2); }

  /** Deja libre la parte del mapa que tapa la hoja inferior o el panel lateral. */
  relleno() {
    if (window.innerWidth >= 900) return { top: 80, right: 50, bottom: 60, left: 50 };
    const alto = window.innerHeight, y = parseFloat(document.getElementById('hoja').style.getPropertyValue('--y')) || 0;
    const tapado = alto * 0.92 * (1 - y / 100);
    return { top: 84, right: 40, bottom: Math.min(tapado + 50, alto * 0.62), left: 34 };
  }

  redimensiona() { this.mapa?.resize(); }
}

const sv = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONOS = {
  mirador: sv('<path d="M2 19 9 7l4 7 2.5-4L22 19z"/>'),
  lago:    sv('<path d="M2 16c2.2 0 2.2 2 4.4 2s2.2-2 4.4-2 2.2 2 4.4 2 2.2-2 4.4-2M2 10c2.2 0 2.2 2 4.4 2s2.2-2 4.4-2 2.2 2 4.4 2 2.2-2 4.4-2"/>'),
  paseo:   sv('<path d="M12 3 6 12h3l-4 6h14l-4-6h3zM12 18v3"/>'),
  comer:   sv('<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 3c-1.6 1.4-2.3 3.4-2.3 5.5 0 1.7.8 2.9 2.3 3.2V21"/>'),
  casa:    sv('<path d="M3 11.5 12 4l9 7.5M6 10v10h12V10"/>'),
  coche:   sv('<path d="M5 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16M3 21h13M8 8h3M14 11h2a2 2 0 0 1 2 2v3a1.5 1.5 0 0 0 3 0V9l-3-3"/>'),
  vuelo:   sv('<path d="M10.5 21l1.5-6-8-3V9.5l8 1V5a1.5 1.5 0 0 1 3 0v5.500l6 3V16l-6-1-1 4 2 2" transform="translate(-1.500 0)"/>'),
  mio:     sv('<path d="M12 21s7-6.400 7-11a7 7 0 1 0-14 0c0 4.600 7 11 7 11z" fill="currentColor" stroke-width="1.400"/>'),
};
export const esOscuro = () => document.documentElement.classList.contains('oscuro');
