// Mapa del viaje a Patagonia, 24 al 30 de diciembre de 2026.
// Móvil primero: mapa a pantalla completa y una hoja inferior con el plan.
import { Mapa, ICONOS } from './mapa.js';
import { hayRed } from './estilos-mapa.js';
import { descargaMapa } from './descarga.js';
import * as G from './geo.js';
import * as L from './enlaces.js';
import { favoritos, hechos, propios, prefs, casas, sumadas, trazados } from './almacen.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ANCHO = () => window.innerWidth >= 900;

const estado = { dia: null, cats: new Set(), seleccion: null, yo: null, vista: 'plan' };
let D, mapa, tostada, vigia = null;

/* ============================ Arranque ============================ */

async function iniciar() {
  aplicaTema(prefs.get('tema') || 'auto');
  try {
    const r = await fetch('data/viaje.json');
    if (!r.ok) throw new Error(r.status);
    D = await r.json();
  } catch {
    document.body.insertAdjacentHTML('afterbegin', '<p style="position:relative;z-index:99;padding:24px;background:#fff;color:#111">No se pudieron cargar los datos del viaje. Abrí la app una primera vez con conexión.</p>');
    return;
  }
  estado.cats = new Set(Object.keys(D.categorias));
  leeCasasDeURL();
  estado.dia = diaDeHoy();

  registraSW();
  montaTira(); montaCategorias(); montaHoja();
  pintaPaneles();

  const red = await hayRed();
  mapa = new Mapa(D, { alPulsarPunto: (p) => abreFicha(p), alMantener: (ll) => abreAlta('propio', ll) });
  // Para depurar desde la consola del móvil.
  window.viaje = { D, estado, mapa, casas, hechos, ponPosicion };
  await mapa.arranca(prefs.get('base') || 'mapa', !red);
  if (!red) brinda('Sin conexión: mapa simplificado, plan completo');

  montaBuscador(); montaBotones(); montaAlta(); montaDestinos();
  refresca();
  if (!abreDesdeURL()) encuadraDia();
  if (prefs.get('seguir')) sigue(true);
  window.addEventListener('resize', () => { mapa.redimensiona(); colocaFlotantes(); });
}

function diaDeHoy() {
  const h = new Date();
  return h.getFullYear() === D.anio && h.getMonth() + 1 === D.mes && D.dias.some((d) => d.n === h.getDate()) ? h.getDate() : null;
}

/* ============================ Datos derivados ============================ */

const dia = (n) => D.dias.find((d) => d.n === n);
const conCasa = (p) => (p?.k === 'casa' && casas.datos[p.id] ? { ...p, ll: casas.datos[p.id], aprox: false } : p);
const todos = () => [...D.puntos.map(conCasa), ...propios.lista];
const porId = (id) => todos().find((p) => p.id === id);

/** Paradas del día en orden, con las opcionales sumadas en su sitio. */
function plan(n) {
  const d = dia(n), filas = [];
  if (!d) return filas;
  d.r.forEach(([id, h], i) => {
    filas.push({ id, h, clave: `${n}/${id}${i && id === d.r[0][0] ? '/fin' : ''}`, salida: i === 0 && id.startsWith('casa') });
    if (i === d.r.length - 1) return;
    for (const [op, tras] of d.op) if (tras === id && sumadas.tiene(`${n}/${op}`)) filas.push({ id: op, h: '', clave: `${n}/${op}` });
  });
  let orden = 0;
  return filas.map((f) => {
    const p = porId(f.id);
    return { ...p, ...f, orden: p.k === 'casa' ? null : ++orden, hecho: hechos.tiene(f.clave) };
  });
}
const siguiente = (n) => plan(n).find((p) => !p.salida && !p.hecho) || null;

/** Tramo entre dos paradas: el precalculado, el guardado en el móvil o una recta. */
function tramo(a, b) {
  const recta = { g: [[a.ll[1], a.ll[0]], [b.ll[1], b.ll[0]]], recta: true };
  if (a.pie || b.pie) return { ...recta, pie: true, m: G.distancia(a.ll, b.ll) };
  const movida = casas.datos[a.id] || casas.datos[b.id];
  const base = D.tramos[`${a.id}|${b.id}`];
  if (base && !movida) return base;
  const k = [...a.ll, ...b.ll].map((x) => x.toFixed(4)).join(',');
  if (trazados.datos[k]) return trazados.datos[k];
  pideTrazado(k, a, b);
  return recta;
}

const pedidos = new Set();
async function pideTrazado(k, a, b) {
  if (pedidos.has(k) || !navigator.onLine) return;
  pedidos.add(k);
  try {
    const u = `https://router.project-osrm.org/route/v1/driving/${a.ll[1]},${a.ll[0]};${b.ll[1]},${b.ll[0]}?overview=simplified&geometries=geojson`;
    const r = (await (await fetch(u)).json()).routes[0];
    trazados.pon(k, { m: Math.round(r.distance), s: Math.round(r.duration), g: r.geometry.coordinates });
    refresca();
  } catch { setTimeout(() => pedidos.delete(k), 60000); }
}

const minutos = (s) => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
const km = (m) => (m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(m < 9500 ? 1 : 0).replace('.', ',')} km`);

/* ============================ Repintado ============================ */

function refresca() { pintaPaneles(); pintaMapa(); }
function pintaPaneles() { pintaPlan(); pintaCasas(); pintaComer(); pintaMios(); }

const COLORES = ['#c4473a', '#0e7c8a', '#7a4fb5', '#d9822b', '#2f8a55', '#2b6fd0', '#b0418a'];

function pintaMapa() {
  if (!mapa) return;
  const n = estado.dia, filas = n ? plan(n) : [];
  const sig = n ? siguiente(n) : null;
  const mostrar = new Map();
  const deHoy = new Set(filas.map((p) => p.id));
  for (const p of todos()) {
    if (!p.propio && !estado.cats.has(p.k)) continue;
    // Con un día elegido se ven sus paradas, sus opcionales, los sitios para comer y los propios
    const cerca = !n || p.propio || deHoy.has(p.id) || dia(n).op.some(([o]) => o === p.id) || (p.k === 'comer' && dia(n).r.some(([id]) => D.puntos.find((x) => x.id === id).c === p.c));
    if (cerca) mostrar.set(p.id, { ...p, deldia: false });
  }
  for (const p of filas) if (mostrar.has(p.id)) {
    const antes = mostrar.get(p.id);
    mostrar.set(p.id, { ...p, deldia: true, hecho: antes.deldia ? antes.hecho && p.hecho : p.hecho && !p.salida, sig: sig?.id === p.id });
  }
  mapa.dibujaPuntos([...mostrar.values()]);

  const lineas = [];
  if (prefs.get('capas').ruta !== false) {
    (n ? [dia(n)] : D.dias).forEach((d) => {
      const ps = plan(d.n), col = COLORES[D.dias.indexOf(d)];
      for (let i = 1; i < ps.length; i++) { const t = tramo(ps[i - 1], ps[i]); lineas.push({ g: t.g, recta: t.recta, col }); }
    });
  }
  mapa.dibujaRuta(lineas);
}

function encuadraDia() {
  if (!mapa) return;
  const ps = estado.dia ? plan(estado.dia) : D.puntos;
  mapa.vuelaA(ps.map((p) => p.ll));
}

const bolita = (p) => {
  const col = p.propio ? 'var(--acento)' : D.categorias[p.k]?.col;
  return `<span class="orden" style="background:${col}">${p.orden || ICONOS[p.propio ? 'mio' : p.k].replace('<svg', '<svg width="13" height="13"')}</span>`;
};

function fila(p, meta, extra = '') {
  return `<button class="punto${p.hecho ? ' hecho' : ''}${extra}" data-id="${esc(p.id)}"${p.clave ? ` data-clave="${esc(p.clave)}"` : ''}>
    ${p.clave ? `<span class="hora">${esc(p.h)}</span>` : ''}${bolita(p)}
    <span class="txt"><span class="nm">${esc(p.n)}</span><small class="mt">${meta}</small></span></button>`;
}

function pintaPlan() {
  const cont = $('#p-plan');
  if (!estado.dia) {
    cont.innerHTML = `<h2 class="cab-dia">Bariloche, 7 Lagos y Valle Encantado</h2>
      <p class="sub-dia">Tocá un día para ver sus paradas y navegar.</p>
      <div class="lista">${D.dias.map((d) => {
        const ps = plan(d.n); let m = 0;
        for (let i = 1; i < ps.length; i++) { const t = tramo(ps[i - 1], ps[i]); if (!t.pie) m += t.m || 0; }
        return `<button class="punto" data-dia="${d.n}"><span class="orden" style="background:${COLORES[D.dias.indexOf(d)]}">${d.n}</span>
          <span class="txt"><span class="nm">${esc(d.t)}</span><small class="mt">${esc(d.dw)} ${d.n} · ${((c) => `${c} ${c === 1 ? 'parada' : 'paradas'}`)(ps.filter((p) => p.orden).length)} · ${km(m)} en auto</small></span></button>`;
      }).join('')}</div>`;
    cont.querySelectorAll('[data-dia]').forEach((b) => { b.onclick = () => ponDia(+b.dataset.dia); });
    return;
  }
  const d = dia(estado.dia), ps = plan(d.n), sig = siguiente(d.n);
  let m = 0, s = 0;
  const filas = ps.map((p, i) => {
    let t = '';
    if (i) {
      const x = tramo(ps[i - 1], p);
      if (!x.pie && x.m) { m += x.m; s += x.s; }
      t = `<div class="tramo">${x.pie ? `${km(x.m * 1.4)} a pie, aprox.` : x.m ? `${km(x.m)} · ${minutos(x.s)} en auto` : 'En auto'}</div>`;
    }
    const meta = p.salida ? 'Salida' : [p.tm, p.pr].filter(Boolean).map(esc).join(' · ') || esc(p.aprox ? 'Ubicación sin fijar' : D.categorias[p.k].n);
    return `${t}<div class="fila-punto">${fila(p, meta, sig?.clave === p.clave ? ' sig' : '')}${p.salida ? '' : `<button class="check" data-hecho="${esc(p.clave)}" aria-pressed="${p.hecho}" aria-label="Marcar ${esc(p.n)} como hecho"><i>✓</i></button>`}</div>`;
  }).join('');

  const ops = d.op.map(([id]) => {
    const p = porId(id), on = sumadas.tiene(`${d.n}/${id}`);
    return `<div class="opcional">${fila({ ...p, orden: null }, esc(p.tm || ''))}<button class="boton" data-op="${d.n}/${id}" aria-pressed="${on}">${on ? 'Quitar' : 'Sumar'}</button></div>`;
  }).join('');

  cont.innerHTML = `
    ${tarjetaAhora(d, ps, sig)}
    <h2 class="cab-dia">${esc(d.dw)} ${d.n}: ${esc(d.t)}</h2>
    <p class="sub-dia">${km(m)} y ${minutos(s)} de manejo en total, sin contar paradas</p>
    <p class="nota" style="margin-bottom:12px">${esc(d.av)}</p>
    <div class="lista plan-dia">${filas}</div>
    ${ops ? `<h2 class="titulo" style="margin-top:22px">Paradas opcionales</h2><p class="nota">${esc(d.opt)}</p><div class="lista">${ops}</div>` : ''}`;

  enlaza(cont);
  cont.querySelectorAll('[data-hecho]').forEach((b) => { b.onclick = () => { hechos.alterna(b.dataset.hecho); refresca(); }; });
  cont.querySelectorAll('[data-op]').forEach((b) => { b.onclick = () => { sumadas.alterna(b.dataset.op); refresca(); encuadraDia(); }; });
}

function tarjetaAhora(d, ps, sig) {
  if (!sig) return `<div class="ahora"><h3>Día completo</h3><p class="dist" style="margin:0">Hiciste todas las paradas del ${d.n}.</p></div>`;
  const dist = estado.yo ? G.distancia(estado.yo, sig.ll) : null;
  // Pendientes desde la próxima; a pie no entra en la ruta en auto.
  const quedan = ps.slice(ps.findIndex((p) => p.clave === sig.clave)).filter((p) => !p.pie);
  const lejos = dist === null || dist > 150000;
  const prev = ps[ps.findIndex((p) => p.clave === sig.clave) - 1];
  const rutas = quedan.length > 1 ? L.rutas(quedan, lejos && prev ? prev.ll : null) : [];
  return `<div class="ahora">
    <p class="cuando">Próxima parada${sig.h ? `, ${sig.h} h` : ''}</p>
    <h3>${esc(sig.n)}</h3>
    <p class="dist">${dist !== null ? `A ${km(dist)} de vos en línea recta` : 'Tocá la diana del mapa para ver a cuánto estás'}${sig.aprox ? '. <span class="falta">Falta fijar la ubicación</span>' : ''}</p>
    <div class="par">
      <a class="boton primario" href="${esc(L.navega(sig))}" target="_blank" rel="noopener">${sig.pie ? 'Ir a pie' : 'Ir'} con Google Maps</a>
      <button class="boton" data-hecho="${esc(sig.clave)}">Hecho</button>
    </div>
    ${rutas.map((u, i) => `<a class="boton ancho" style="margin-top:8px;min-height:44px" href="${esc(u)}" target="_blank" rel="noopener">Ver el resto del día en Google Maps${rutas.length > 1 ? ` (${i + 1} de ${rutas.length})` : ''}</a>`).join('')}
  </div>`;
}

function enlaza(cont) {
  cont.querySelectorAll('.punto[data-id]').forEach((b) => {
    b.onclick = () => { const p = porId(b.dataset.id); if (p) abreFicha(p, b.dataset.clave); };
  });
}

function pintaCasas() {
  const cs = todos().filter((p) => p.k === 'casa');
  const puestas = cs.filter((p) => casas.datos[p.id]);
  $('#p-casas').innerHTML = `
    <h2 class="cab-dia">Dónde dormimos</h2>
    <p class="sub-dia">${puestas.length === cs.length ? 'Las cuatro ubicaciones están fijadas.' : 'El mapa usa un punto del pueblo hasta que fijes la dirección real.'}</p>
    <div class="lista">${cs.map((p) => `<div class="opcional">${fila(p, `Entrada ${esc(p.entra)}, salida ${esc(p.sale)} · ${p.aprox ? '<span class="falta">sin fijar</span>' : '<span class="estado-ok">fijada</span>'}`)}
      <button class="boton" data-casa="${p.id}">${p.aprox ? 'Fijar' : 'Cambiar'}</button></div>`).join('')}</div>
    <button class="boton primario ancho" id="c-enviar" style="margin-top:14px"${puestas.length ? '' : ' disabled'}>Enviar las ubicaciones a la familia</button>
    <p class="nota" style="margin-top:10px">Las direcciones se guardan solo en este móvil, no en GitHub. Con el botón se manda un enlace que las carga en el de los demás.</p>`;
  enlaza($('#p-casas'));
  $$('[data-casa]').forEach((b) => { b.onclick = () => abreAlta(b.dataset.casa); });
  $('#c-enviar').onclick = () => {
    const u = new URL(location.href.split(/[?#]/)[0]);
    // En el fragmento: así no llega a ningún servidor
    u.hash = 'casas=' + Object.entries(casas.datos).map(([id, ll]) => `${id}:${ll.map((x) => x.toFixed(6)).join(',')}`).join(';');
    manda('Ubicaciones de los alojamientos', u.toString());
  };
}

function leeCasasDeURL() {
  const m = decodeURIComponent(location.hash).match(/casas=([^&]+)/);
  if (!m) return;
  let n = 0;
  for (const x of m[1].split(';')) {
    const [id, ll] = x.split(':'), r = L.leeCoordenadas(ll);
    if (r?.ll && D.puntos.some((p) => p.id === id && p.k === 'casa')) { casas.pon(id, r.ll); n++; }
  }
  history.replaceState(null, '', location.pathname + location.search);
  if (n) setTimeout(() => brinda(`${n} ${n === 1 ? 'alojamiento cargado' : 'alojamientos cargados'}`), 1200);
}

function pintaComer() {
  const cont = $('#p-comer');
  cont.innerHTML = ['bari', 'vla', 'sma'].map((c) => `<div class="bloque"><h2 class="titulo">${esc(D.ciudades[c].n)}</h2><div class="lista">${
    todos().filter((p) => p.k === 'comer' && p.c === c && !p.propio).map((p) => fila(p, esc([p.ab, estado.yo && km(G.distancia(estado.yo, p.ll))].filter(Boolean).join(' · ')))).join('')}</div></div>`).join('')
    + '<p class="nota" style="margin-top:18px">Son los horarios habituales. El 24 y el 25 confirmá siempre por teléfono.</p>';
  enlaza(cont);
}

function pintaMios() {
  const cont = $('#mios-lista');
  cont.innerHTML = propios.lista.map((p) => fila(p, 'Añadido por vos')).join('') || '<p class="nota">Mantené el dedo sobre el mapa para guardar un sitio.</p>';
  enlaza(cont);
}

/* ============================ Días, categorías, destinos ============================ */

function montaTira() {
  const tira = $('#tira'), hoy = diaDeHoy();
  const chip = (txt, sub, n) => {
    const b = document.createElement('button');
    b.className = 'dia'; b.type = 'button'; b.dataset.n = n ?? '';
    b.innerHTML = `<b>${txt}</b><small>${esc(sub)}</small>`;
    b.setAttribute('aria-pressed', String(estado.dia === n));
    b.onclick = () => ponDia(n);
    tira.appendChild(b);
  };
  chip('Todo', 'el viaje', null);
  const corto = { bari: 'Bariloche', vla: 'Angostura', lagos: '7 Lagos', sma: 'San Martín', valle: 'Junín' };
  for (const d of D.dias) chip(`${d.dw} ${d.n}`, d.n === hoy ? 'Hoy' : corto[d.city], d.n);
  centraDia();
}
const centraDia = () => $('#tira [aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });

function ponDia(n) {
  estado.dia = n;
  estado.seleccion = null; mapa?.marca(null);
  $$('#tira .dia').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.n === String(n ?? ''))));
  centraDia();
  if (topeActual === 'abierta') ponTope('media');
  verVista('plan'); refresca(); encuadraDia();
}

function montaCategorias() {
  for (const [k, c] of Object.entries(D.categorias)) {
    const b = document.createElement('button');
    b.className = 'chip on'; b.type = 'button'; b.setAttribute('aria-pressed', 'true');
    b.innerHTML = `<span class="pip" style="background:${c.col}"></span>${esc(c.n)}`;
    b.onclick = () => {
      const on = !estado.cats.delete(k); if (on) estado.cats.add(k);
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
      pintaMapa();
    };
    $('#cats').appendChild(b);
  }
  const el = $('#c-ruta'), capas = prefs.get('capas');
  el.checked = capas.ruta !== false;
  el.onchange = () => { capas.ruta = el.checked; prefs.set('capas', capas); pintaMapa(); };
}

function montaDestinos() {
  for (const c of Object.values(D.ciudades)) {
    const b = document.createElement('button');
    b.className = 'destino'; b.type = 'button'; b.textContent = c.n;
    b.onclick = () => mapa.vuelaACiudad(c.b);
    $('#destinos').appendChild(b);
  }
}

/* ============================ Hoja inferior ============================ */

const TOPES = { plegada: 0.70, media: 0.42, abierta: 0.04 };
let topeActual = 'media';

function montaHoja() {
  const hoja = $('#hoja'), asa = $('#asa');
  ponTope('media');
  let y0 = 0, t0 = 0, arrastrando = false, movido = false;
  const lee = () => parseFloat(hoja.style.getPropertyValue('--y'));
  asa.addEventListener('pointerdown', (e) => { arrastrando = true; movido = false; y0 = e.clientY; t0 = lee(); hoja.classList.add('arrastrando'); asa.setPointerCapture(e.pointerId); });
  asa.addEventListener('pointermove', (e) => {
    if (!arrastrando) return;
    if (Math.abs(e.clientY - y0) > 6) movido = true;
    hoja.style.setProperty('--y', `${Math.max(4, Math.min(76, t0 + (e.clientY - y0) / hoja.offsetHeight * 100))}%`);
    colocaFlotantes();
  });
  const suelta = () => {
    if (!arrastrando) return;
    arrastrando = false; hoja.classList.remove('arrastrando');
    const y = lee();
    ponTope(Object.entries(TOPES).sort((a, b) => Math.abs(a[1] * 100 - y) - Math.abs(b[1] * 100 - y))[0][0]);
  };
  asa.addEventListener('pointerup', suelta);
  asa.addEventListener('pointercancel', suelta);
  asa.addEventListener('click', () => { if (!movido) ponTope({ plegada: 'media', media: 'abierta', abierta: 'plegada' }[topeActual]); });
  asa.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ponTope(topeActual === 'abierta' ? 'plegada' : 'abierta'); } });
  hoja.addEventListener('transitionend', (e) => { if (e.propertyName === 'transform') colocaFlotantes(); });
  for (const v of ['plan', 'casas', 'comer', 'ajustes']) $(`#t-${v}`).onclick = () => { verVista(v); if (topeActual === 'plegada') ponTope('media'); };
}

function ponTope(t) {
  topeActual = t;
  const hoja = $('#hoja');
  hoja.style.setProperty('--y', `${TOPES[t] * 100}%`);
  hoja.classList.toggle('abierta', t !== 'plegada');
  // Lo que queda por debajo de la pantalla no debe comerse el final de la lista
  $('#cuerpo').style.paddingBottom = `calc(${Math.round(TOPES[t] * 92)}vh + 26px)`;
  $('#asa').setAttribute('aria-expanded', String(t !== 'plegada'));
  colocaFlotantes();
}

function colocaFlotantes() {
  if (ANCHO()) { $('#cuerpo').style.paddingBottom = ''; return; }
  const arriba = $('#hoja').getBoundingClientRect().top;
  const estorban = arriba < window.innerHeight * 0.28;
  for (const sel of ['#flotantes', '#destinos']) {
    const el = $(sel);
    el.style.bottom = `${Math.max(14, window.innerHeight - arriba + 12)}px`;
    el.style.opacity = estorban ? '0' : '1';
    el.inert = estorban;
  }
}

function verVista(v) {
  estado.vista = v;
  if (v !== 'anadir') mapa?.quitaBorrador();
  for (const k of ['plan', 'casas', 'comer', 'ajustes', 'ficha', 'anadir']) $(`#p-${k}`).hidden = k !== v;
  for (const k of ['plan', 'casas', 'comer', 'ajustes']) $(`#t-${k}`).setAttribute('aria-selected', String(k === v));
  $('#cuerpo').scrollTop = 0;
}

/* ============================ Ficha ============================ */

function abreFicha(p, clave) {
  const vuelve = ['ficha', 'anadir'].includes(estado.vista) ? 'plan' : estado.vista;
  const enPlan = estado.dia ? plan(estado.dia).filter((x) => x.id === p.id) : [];
  const f = enPlan.find((x) => x.clave === clave) || enPlan.find((x) => !x.salida) || enPlan[0];
  estado.seleccion = p.id;
  mapa?.marca(p.id);
  const cat = p.propio ? { n: 'Mi punto', col: 'var(--acento)' } : D.categorias[p.k];
  const dias = D.dias.filter((d) => d.r.some(([id]) => id === p.id)).map((d) => `${d.dw} ${d.n}`);
  const datos = [
    ['Llegada', f?.h && !f.salida ? `${f.h} h` : ''], ['Calculá', p.tm], ['Precio', p.pr], ['Horario', p.ab],
    ['Noches', p.noches], ['Entrada', p.entra], ['Salida', p.sale], ['Día', p.k === 'casa' ? '' : dias.join(', ')],
    ['Desde vos', estado.yo ? `${km(G.distancia(estado.yo, p.ll))} en línea recta` : ''],
  ].filter(([, v]) => v);

  $('#p-ficha').innerHTML = `
    <div class="ficha-cab"><h3>${esc(p.n)}</h3>
      <button class="icono-btn" id="f-cerrar" aria-label="Cerrar la ficha" style="box-shadow:none">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <div class="etiquetas"><span class="etiqueta color" style="background:${cat.col}">${esc(cat.n)}</span>${D.ciudades[p.c] ? `<span class="etiqueta">${esc(D.ciudades[p.c].n)}</span>` : ''}</div>
    ${p.aprox ? '<p class="nota" style="margin-bottom:12px"><span class="falta">Falta la dirección real.</span> Este punto es solo una referencia del pueblo.</p>' : ''}
    <div class="acciones">
      <a class="boton primario ancho2" style="min-height:50px;font-size:16px" href="${esc(L.navega(p))}" target="_blank" rel="noopener">${p.pie ? 'Ir a pie' : 'Ir'} con Google Maps</a>
      ${p.k === 'casa' ? `<button class="boton ancho2" id="f-fijar">${p.aprox ? 'Fijar la ubicación' : 'Cambiar la ubicación'}</button>`
        : `<a class="boton" href="${esc(L.ficha(p))}" target="_blank" rel="noopener">Fotos y reseñas</a>`}
      ${p.tel ? `<a class="boton" href="tel:${p.tel.replace(/[^+\d]/g, '')}">Llamar</a>` : p.k === 'casa' ? '' : '<button class="boton" id="f-compartir">Compartir</button>'}
      ${f && !f.salida ? `<button class="boton ancho2" id="f-hecho" aria-pressed="${f.hecho}">${f.hecho ? '✓ Hecho' : 'Marcar como hecho'}</button>` : ''}
    </div>
    ${p.note ? `<p class="desc">${esc(p.note)}</p>` : ''}
    ${datos.length ? `<dl class="datos">${datos.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : ''}
    ${p.tip ? `<p class="tip">${esc(p.tip)}</p>` : ''}
    ${p.propio && p.id.startsWith('mio-') ? '<button class="boton ancho" id="f-borrar">Borrar este punto</button>' : ''}`;

  const on = (sel, fn) => { const el = $(sel); if (el) el.onclick = fn; };
  on('#f-cerrar', () => { estado.seleccion = null; mapa?.marca(null); verVista(vuelve); });
  on('#f-fijar', () => abreAlta(p.id));
  on('#f-compartir', () => { const u = new URL(location.href.split(/[?#]/)[0]); u.search = p.propio ? `?ll=${p.ll}&n=${encodeURIComponent(p.n)}` : `?p=${p.id}`; manda(p.n, u.toString()); });
  on('#f-hecho', () => { hechos.alterna(f.clave); refresca(); abreFicha(p, f.clave); });
  on('#f-borrar', () => { propios.borra(p.id); verVista('plan'); refresca(); brinda('Punto borrado'); });

  verVista('ficha');
  if (topeActual === 'plegada') ponTope('media');
  mapa?.vuelaAPunto(p.ll);
}

/* ============================ Buscador ============================ */

function montaBuscador() {
  const inp = $('#q'), caja = $('#sugerencias'), limpiar = $('#q-limpiar');
  const n = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const cierra = () => { caja.classList.add('oculto'); caja.innerHTML = ''; };
  inp.addEventListener('input', () => {
    const q = n(inp.value.trim());
    limpiar.classList.toggle('oculto', !q);
    if (q.length < 2) return cierra();
    const res = todos().filter((p) => n(`${p.n} ${D.ciudades[p.c]?.n || ''}`).includes(q)).slice(0, 12);
    caja.innerHTML = res.map((p) => `<button class="sug" role="option" data-id="${esc(p.id)}"><span class="pip" style="background:${p.propio ? 'var(--acento)' : D.categorias[p.k].col}"></span>
      <span><b>${esc(p.n)}</b><small>${esc(D.ciudades[p.c]?.n || 'Mi punto')}</small></span></button>`).join('') || '<p class="nota" style="margin:6px">Nada con ese nombre.</p>';
    caja.classList.remove('oculto');
    caja.querySelectorAll('.sug').forEach((b) => { b.onclick = () => { cierra(); inp.value = ''; limpiar.classList.add('oculto'); inp.blur(); abreFicha(porId(b.dataset.id)); }; });
  });
  limpiar.onclick = () => { inp.value = ''; cierra(); limpiar.classList.add('oculto'); inp.focus(); };
  document.addEventListener('click', (e) => { if (!caja.contains(e.target) && !e.target.closest('.buscador')) cierra(); });
}

/* ============================ Botones ============================ */

function montaBotones() {
  const bBase = $('#b-base');
  bBase.setAttribute('aria-pressed', String(prefs.get('base') === 'satelite'));
  bBase.onclick = async () => {
    if (mapa.sinRed || !navigator.onLine) return brinda('Sin conexión no hay satélite');
    const nueva = mapa.base === 'mapa' ? 'satelite' : 'mapa';
    prefs.set('base', nueva);
    bBase.setAttribute('aria-pressed', String(nueva === 'satelite'));
    await mapa.cambiaBase(nueva);
  };
  $('#b-tema').onclick = () => {
    const orden = ['auto', 'claro', 'oscuro'], sig = orden[(orden.indexOf(prefs.get('tema') || 'auto') + 1) % 3];
    prefs.set('tema', sig); aplicaTema(sig); mapa.retema();
    brinda({ auto: 'Tema del sistema', claro: 'Tema claro', oscuro: 'Tema oscuro' }[sig]);
  };
  $('#b-donde').onclick = () => {
    if (vigia === null) return sigue(false);
    if (estado.yo && !cerca(estado.yo)) return mapa.vuelaAPunto(estado.yo);
    para(); brinda('Seguimiento apagado');
  };
  $('#b-anadir').onclick = () => abreAlta('propio');
  $('#b-anadir-2').onclick = () => abreAlta('propio');
  $('#d-bajar').onclick = baja;
  if (prefs.get('mapaBajado')) $('#d-texto').textContent = `Mapa descargado el ${prefs.get('mapaBajado')}. Ya podés usarlo sin señal.`;
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if ((prefs.get('tema') || 'auto') === 'auto') { aplicaTema('auto'); mapa.retema(); } });
}
const cerca = (ll) => { const c = mapa.mapa.getBounds(); return c.contains([ll[1], ll[0]]) && mapa.mapa.getZoom() > 11; };

async function baja() {
  if (!('caches' in window)) return brinda('Este navegador no permite guardar el mapa');
  const b = $('#d-bajar'), barra = $('#d-barra'), txt = $('#d-texto');
  b.disabled = true; barra.classList.remove('oculto');
  try {
    const r = await descargaMapa(D, Object.values(casas.datos), (h, t) => { barra.firstElementChild.style.width = `${h / t * 100}%`; txt.textContent = `Descargando: ${Math.round(h / t * 100)} %. Dejá la app abierta.`; });
    if (r.fallos > r.total * 0.02) throw new Error('fallos');
    const f = new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'long' });
    prefs.set('mapaBajado', f);
    txt.textContent = `Mapa descargado el ${f}. Ya podés usarlo sin señal.`;
  } catch { txt.textContent = 'La descarga quedó incompleta. Tocá de nuevo con buena conexión: sigue desde donde quedó.'; }
  b.disabled = false; barra.classList.add('oculto');
}

function aplicaTema(t) {
  document.documentElement.dataset.tema = t;
  document.documentElement.classList.toggle('oscuro', t === 'oscuro' || (t === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches));
}

/* ============================ Posición en vivo ============================ */

function sigue(callado) {
  if (!navigator.geolocation) return brinda('Este navegador no da la ubicación');
  const b = $('#b-donde');
  b.classList.add('cargando');
  let primera = true;
  vigia = navigator.geolocation.watchPosition((pos) => {
    b.classList.remove('cargando'); b.setAttribute('aria-pressed', 'true');
    ponPosicion([pos.coords.latitude, pos.coords.longitude], pos.coords.accuracy);
    if (primera) { primera = false; prefs.set('seguir', true); if (!callado) mapa.vuelaAPunto(estado.yo); }
  }, (err) => {
    b.classList.remove('cargando');
    if (err.code === 1) { para(); if (!callado) brinda('Permití la ubicación en los ajustes del navegador'); }
    else if (primera && !callado) brinda('Todavía no encuentro tu posición');
  }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 });
}
function para() {
  navigator.geolocation.clearWatch(vigia); vigia = null; estado.yo = null;
  prefs.set('seguir', false); mapa.quitaYo();
  $('#b-donde').setAttribute('aria-pressed', 'false'); pintaPaneles();
}

const desdeCuando = new Map(); let ultimoPintado = 0;
/** Mueve el punto azul y marca como hecha la parada en la que lleves dos minutos. */
function ponPosicion(ll, precision = 10, ahora = Date.now()) {
  estado.yo = ll;
  mapa.ponYo(ll);
  let cambio = false;
  if (precision < 150 && diaDeHoy() !== null) {
    for (const p of plan(diaDeHoy())) {
      if (p.hecho || p.salida || p.aprox) continue;
      // La vuelta al mismo alojamiento cuenta solo cuando ya se hizo lo demás
      if (p.k === 'casa' && siguiente(diaDeHoy())?.clave !== p.clave) continue;
      if (G.distancia(ll, p.ll) > 250) { desdeCuando.delete(p.clave); continue; }
      if (!desdeCuando.has(p.clave)) desdeCuando.set(p.clave, ahora);
      else if (ahora - desdeCuando.get(p.clave) >= 120000) { hechos.alterna(p.clave); cambio = true; brinda(`Marcado: ${p.n}`); }
    }
  }
  if (cambio) return refresca();
  if (ahora - ultimoPintado > 8000 && estado.vista === 'plan') { ultimoPintado = ahora; const y = $('#cuerpo').scrollTop; pintaPlan(); $('#cuerpo').scrollTop = y; }
}

/* ============================ Alta de puntos y alojamientos ============================ */

let leido = null;
function abreAlta(que, ll) {
  verVista('anadir');
  if (!ANCHO()) ponTope(ll ? 'media' : 'abierta');
  $('#a-que').value = que;
  $('#a-nombre').value = '';
  $('#a-pegado').value = ll ? ll.map((x) => x.toFixed(6)).join(', ') : '';
  analiza();
}
function analiza() {
  const r = L.leeCoordenadas($('#a-pegado').value), res = $('#a-resultado'), que = $('#a-que').value;
  leido = r?.ll ? r : null;
  $('#a-guardar').disabled = !leido;
  $('#a-caja-nombre').hidden = que !== 'propio';
  $('#a-titulo').textContent = que === 'propio' ? 'Añadir un punto' : 'Fijar el alojamiento';
  if (!$('#a-pegado').value.trim()) res.innerHTML = '';
  else if (r?.corto) res.innerHTML = '<p class="nota"><b>Ese enlace corto no trae la posición.</b> Copiá las coordenadas como se explica arriba.</p>';
  else if (!r) res.innerHTML = '<p class="nota"><b>No encuentro coordenadas.</b> Son dos números separados por una coma, como -41.1335, -71.3103.</p>';
  else {
    const c = ciudadMasCerca(r.ll);
    res.innerHTML = `<p class="nota">Ubicación leída, en la zona de <b>${esc(D.ciudades[c].n)}</b>. Mirá en el mapa que sea el lugar correcto.</p>`;
    mapa.ponBorrador(r.ll); mapa.vuelaAPunto(r.ll, 14);
  }
}
function montaAlta() {
  $('#a-que').innerHTML = '<option value="propio">Un punto mío</option>' + D.puntos.filter((p) => p.k === 'casa').map((p) => `<option value="${p.id}">${esc(p.n)} (${esc(p.noches)})</option>`).join('');
  $('#a-que').onchange = analiza;
  $('#a-pegado').addEventListener('input', analiza);
  $('#a-cerrar').onclick = () => verVista('plan');
  $('#a-aqui').onclick = () => {
    if (!navigator.geolocation) return brinda('Este navegador no da la ubicación');
    brinda('Buscando tu posición');
    navigator.geolocation.getCurrentPosition((p) => { $('#a-pegado').value = `${p.coords.latitude.toFixed(6)}, ${p.coords.longitude.toFixed(6)}`; analiza(); },
      () => brinda('No pude ubicarte. Revisá el permiso de ubicación'), { enableHighAccuracy: true, timeout: 15000 });
  };
  $('#a-guardar').onclick = () => {
    if (!leido) return;
    const que = $('#a-que').value;
    if (que !== 'propio') { casas.pon(que, leido.ll); refresca(); verVista('casas'); return brinda('Alojamiento fijado'); }
    const p = propios.anade({ n: $('#a-nombre').value.trim() || 'Mi punto', ll: leido.ll, c: ciudadMasCerca(leido.ll) });
    refresca(); abreFicha(p); brinda('Punto guardado');
  };
}
function ciudadMasCerca(ll) {
  return Object.entries(D.ciudades).filter(([k]) => k !== 'lagos')
    .map(([k, c]) => [k, G.distancia(ll, [(c.b[0][0] + c.b[1][0]) / 2, (c.b[0][1] + c.b[1][1]) / 2])]).sort((a, b) => a[1] - b[1])[0][0];
}

/* ============================ Compartir, enlaces entrantes, avisos ============================ */

async function manda(titulo, url) {
  if (navigator.share) { try { await navigator.share({ title: titulo, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); brinda('Enlace copiado'); } catch { brinda('No se pudo copiar el enlace'); }
}
function abreDesdeURL() {
  const q = new URLSearchParams(location.search), p = porId(q.get('p'));
  if (p) { abreFicha(p); return true; }
  const r = L.leeCoordenadas(q.get('ll'));
  if (r?.ll) { abreFicha({ id: 'compartido', n: q.get('n') || 'Punto compartido', ll: r.ll, propio: true, c: ciudadMasCerca(r.ll) }); return true; }
  return false;
}
function brinda(texto) {
  const el = $('#brindis');
  el.textContent = texto; el.classList.add('ver');
  clearTimeout(tostada); tostada = setTimeout(() => el.classList.remove('ver'), 3200);
}
function registraSW() { if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); }

iniciar();
