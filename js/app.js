// Mapa del viaje a Patagonia, 24 al 30 de diciembre de 2026.
// Móvil primero: mapa a pantalla completa y una hoja inferior con el plan.
import { Mapa, ICONOS } from './mapa.js';
import { hayRed } from './estilos-mapa.js';
import { descargaMapa } from './descarga.js';
import * as G from './geo.js';
import * as L from './enlaces.js';
import * as P from './plan.js';
import * as C from './comida.js';
import * as W from './clima.js';
import { eliminados, marcas, propios, prefs, casas, itin } from './almacen.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ANCHO = () => window.innerWidth >= 900;
const km = (m) => (m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(m < 9500 ? 1 : 0).replace('.', ',')} km`);
const { aHora, dura, porId } = P;

const estado = { dia: null, cats: new Set(), seleccion: null, yo: null, vista: 'plan', editando: false, comer: {}, resultados: [] };
let D, mapa, tostada, vigia = null;

/* ============================ Arranque ============================ */

async function iniciar() {
  aplicaTema(prefs.get('tema') || 'auto');
  try {
    const [d, r, c] = await Promise.all(['viaje', 'rutas', 'comida'].map(async (f) => { const x = await fetch(`data/${f}.json`); if (!x.ok) throw new Error(x.status); return x.json(); }));
    D = d; P.carga(d, r, c);
  } catch {
    document.body.insertAdjacentHTML('afterbegin', '<p style="position:relative;z-index:99;padding:24px;background:#fff;color:#111">No se pudieron cargar los datos del viaje. Abrí la app una primera vez con conexión.</p>');
    return;
  }
  estado.cats = new Set(Object.keys(D.categorias));
  leePrivadoDeURL();
  estado.dia = hoy();

  registraSW();
  montaTira(); montaCategorias(); montaHoja();
  pintaPaneles();
  W.actualiza(D).then((x) => x && refresca()).catch(() => {});

  const red = await hayRed();
  mapa = new Mapa(D, { alPulsarPunto: (p) => abreFicha(p), alMantener: (ll) => abreAlta('propio', ll) });
  // Para depurar desde la consola del móvil.
  window.viaje = { eliminados, D, P, C, estado, mapa, casas, marcas, itin, ponPosicion };
  await mapa.arranca(prefs.get('base') || 'mapa', !red);
  if (!red) brinda('Sin conexión: usá el plan y el buscador igual');

  montaBuscador(); montaBotones(); montaAlta(); montaDestinos();
  refresca();
  if (!abreDesdeURL()) encuadraDia();
  if (prefs.get('seguir')) sigue(true);
  window.addEventListener('resize', () => { mapa.redimensiona(); colocaFlotantes(); });
  // Las horas de hoy corren con el reloj
  setInterval(() => { if (!document.hidden && estado.dia === hoy() && estado.vista === 'plan' && !estado.editando) pintaPlanQuieto(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { W.actualiza(D).catch(() => {}); if (estado.vista === 'plan' && !estado.editando) pintaPlanQuieto(); } });
}

function hoy() {
  const h = new Date();
  return h.getFullYear() === D.anio && h.getMonth() + 1 === D.mes && D.dias.some((d) => d.n === h.getDate()) ? h.getDate() : null;
}
const reloj = () => { const h = new Date(); return h.getHours() * 60 + h.getMinutes(); };

/* ============================ Datos derivados ============================ */

const dia = (n) => D.dias.find((d) => d.n === n);
const todos = () => [...D.puntos.map((p) => porId(p.id)), ...propios.lista];
/** El día calculado. El de hoy se recalcula desde este momento y desde donde estés. */
const calcula = (n) => P.calcula(n, undefined, n === hoy() ? { ahora: reloj(), yo: estado.yo } : null);
const siguiente = (filas) => filas.find((f) => !f.salida && !f.hecho) || null;

/* Deshacer: se guarda el itinerario entero antes de cada cambio. */
const pasos = [];
const foto = () => JSON.stringify([itin.datos, eliminados.datos]);
function cambia(fn, aviso) {
  pasos.push(foto()); if (pasos.length > 25) pasos.shift();
  fn(); refresca();
  if (aviso) brinda(aviso, 'Deshacer', deshace);
}
function deshace() { if (!pasos.length) return; const [a, b] = JSON.parse(pasos.pop()); itin.todo(a); eliminados.todo(b); refresca(); brinda('Cambio deshecho'); }
const editaItem = (n, uid, x) => { const d = P.lee(n), it = d.items.find((i) => i.uid === uid); Object.assign(it, x); for (const k in it) if (it[k] === null) delete it[k]; P.guarda(n, d); };
const quitaItem = (n, uid) => { const d = P.lee(n); d.items = d.items.filter((i) => i.uid !== uid); P.guarda(n, d); marcas.quita(P.clave(n, uid)); };
/** Saca la parada del día y la guarda en eliminadas. */
function elimina(n, uid) {
  const it = P.lee(n).items.find((i) => i.uid === uid);
  cambia(() => { eliminados.pon(n, [...P.elim(n), it]); quitaItem(n, uid); }, `Eliminada: ${porId(it.id).n}`);
}
const olvida = (n, uid) => eliminados.pon(n, P.elim(n).filter((i) => i.uid !== uid));
function recupera(n, uid) {
  const it = P.elim(n).find((i) => i.uid === uid), h = P.mejorHueco(n, P.paraDia(n, it));
  cambia(() => { olvida(n, uid); P.guarda(n, h.x); }, `${porId(it.id).n}: ${dia(n).dw} ${n} a las ${aHora(h.hora)}`);
}
function sube(n, uid, paso) { const x = P.corre(n, uid, paso); if (x) cambia(() => P.guarda(n, x)); return !!x; }
const listaElim = (dias) => {
  const xs = dias.flatMap((n) => P.elim(n).map((it) => ({ n, it })));
  return xs.length ? `<h2 class="titulo" style="margin-top:22px">Eliminadas</h2><div class="lista elim">${xs.map(({ n, it }) => `<div class="opcional">${fila(porId(it.id), `Estaba el ${dia(n).dw.toLowerCase()} ${n}`)}<div class="elim-b"><button class="mini" data-recupera="${n}|${esc(it.uid)}">Recuperar</button><button class="mini" data-elim-mover="${n}|${esc(it.uid)}">Otro día</button></div></div>`).join('')}</div>` : '';
};
function enlazaElim(cont) {
  const de = (b, k) => { const [n, uid] = b.dataset[k].split('|'); return [+n, uid]; };
  cont.querySelectorAll('[data-recupera]').forEach((b) => { b.onclick = () => recupera(...de(b, 'recupera')); });
  cont.querySelectorAll('[data-elim-mover]').forEach((b) => { b.onclick = () => { const [n, uid] = de(b, 'elimMover'); abreMover(P.elim(n).find((i) => i.uid === uid), null, n); }; });
}
function pone(destino, h, de) { if (de && de.n !== destino) quitaItem(de.n, de.item.uid); P.guarda(destino, h.x); }

/* ============================ Repintado ============================ */

function refresca() { pintaPaneles(); pintaMapa(); }
function pintaPaneles() { pintaPlan(); pintaCasas(); if (estado.vista === 'comer') pintaComer(); pintaAjustes(); }
function pintaPlanQuieto() { const c = $('#cuerpo'), y = c.scrollTop; pintaPlan(); c.scrollTop = y; }

const COLORES = ['#c4473a', '#0e7c8a', '#7a4fb5', '#d9822b', '#2f8a55', '#2b6fd0', '#b0418a'];
let relojMapa = null;

function pintaMapa() {
  if (!mapa) return;
  const n = estado.dia, filas = n ? calcula(n).filas : [], sig = siguiente(filas);
  const mostrar = new Map(), usados = new Set(D.dias.flatMap((d) => P.lee(d.n).items.map((i) => i.id)));
  const zonas = new Set(filas.map((f) => f.c));
  for (const p of todos()) {
    if (!p.propio && !estado.cats.has(p.k)) continue;
    if (p.id === 'casa-bari2' && n !== 29 && n !== 30) continue;
    // Con un día elegido se ven sus paradas y, en su zona, lo que todavía no tiene día
    if (!n || p.propio || (zonas.has(p.c) && !usados.has(p.id) && p.k !== 'casa')) mostrar.set(p.id, p);
  }
  for (const f of filas) {
    const antes = mostrar.get(f.id);
    if (antes?.deldia && f.k === 'casa') { antes.hecho &&= f.hecho; continue; }
    mostrar.set(f.id, { ...f, deldia: true, hecho: f.hecho && !f.salida, sig: sig?.uid === f.uid });
  }
  if (estado.vista === 'comer') for (const r of estado.resultados) if (!mostrar.get(r.s.id)?.deldia) mostrar.set(r.s.id, { ...r.s, res: true });
  mapa.dibujaPuntos([...mostrar.values()]);

  const lineas = [];
  if (prefs.get('ruta') !== false) (n ? [dia(n)] : D.dias).forEach((d) => {
    const ps = d.n === n ? filas : P.calcula(d.n).filas, col = COLORES[D.dias.indexOf(d)];
    for (let i = 1; i < ps.length; i++) {
      const t = P.trazado(ps[i - 1], ps[i], () => { clearTimeout(relojMapa); relojMapa = setTimeout(pintaMapa, 400); });
      lineas.push({ g: t.g, recta: t.recta, col });
    }
  });
  mapa.dibujaRuta(lineas);
}

function encuadraDia() {
  if (!mapa) return;
  mapa.vuelaA((estado.dia ? P.calcula(estado.dia).filas : D.puntos).map((p) => p.ll));
}

const colDe = (p) => (p.propio ? 'var(--acento)' : D.categorias[p.k]?.col);
const bolita = (p) => `<span class="orden" style="background:${colDe(p)}">${p.orden || ICONOS[p.propio ? 'mio' : p.k].replace('<svg', '<svg width="13" height="13"')}</span>`;
const avisos = (f) => f.avisos.map((a) => `<small class="aviso${a.mal ? ' mal' : ''}">${esc(a.txt)}</small>`).join('');

function fila(p, meta, extra = '', hora = null) {
  return `<button class="punto${p.hecho ? ' hecho' : ''}${extra}" data-id="${esc(p.id)}"${p.uid ? ` data-uid="${esc(p.uid)}"` : ''}>
    ${hora !== null ? `<span class="hora">${hora}</span>` : ''}${bolita(p)}
    <span class="txt"><span class="nm">${esc(p.n)}</span><small class="mt">${meta}</small>${p.avisos ? avisos(p) : ''}</span></button>`;
}
function enlaza(cont) {
  cont.querySelectorAll('.punto[data-id]').forEach((b) => { b.onclick = () => { const p = porId(b.dataset.id); if (p) abreFicha(p, b.dataset.uid); }; });
}

/* ============================ Plan del día ============================ */

function lineaClima(d) {
  const w = W.delDia(d.city, d.n);
  if (!w) return '';
  return `<p class="clima">${w.cielo}, ${w.min}° a ${w.max}°${w.lluvia >= 20 ? `, lluvia ${w.lluvia} %` : ''}${w.rafaga >= 45 ? `, ráfagas de hasta ${w.rafaga} km/h` : ''}. Anochece a las ${w.ocaso}</p>`;
}

function pintaPlan() {
  const cont = $('#p-plan');
  if (!estado.dia) {
    cont.innerHTML = `${tarjetaBajar()}<h2 class="cab-dia">Bariloche, 7 Lagos y Valle Encantado</h2>
      <p class="sub-dia">Tocá un día para ver sus paradas y navegar.</p>
      <div class="lista">${D.dias.map((d) => {
        const c = P.calcula(d.n), k = c.filas.filter((p) => p.orden).length, w = W.delDia(d.city, d.n);
        return `<button class="punto" data-dia="${d.n}"><span class="orden" style="background:${COLORES[D.dias.indexOf(d)]}">${d.n}</span>
          <span class="txt"><span class="nm">${esc(d.t)}</span><small class="mt">${esc(d.dw)} ${d.n} · ${k} paradas · ${km(c.metros)} en auto${w ? ` · ${w.max}° ${w.cielo.toLowerCase()}` : ''}</small>${c.problemas ? '<small class="aviso mal">Hay horas que no cierran</small>' : ''}</span></button>`;
      }).join('')}</div>${listaElim(D.dias.map((d) => d.n))}`;
    enlaza(cont); enlazaElim(cont);
    cont.querySelectorAll('[data-dia]').forEach((b) => { b.onclick = () => ponDia(+b.dataset.dia); });
    enlazaBajar();
    return;
  }
  const n = estado.dia, d = dia(n), c = calcula(n), sig = siguiente(c.filas), ed = estado.editando;
  const filas = c.filas.map((f, i) => {
    const t = i ? `<div class="tramo">${f.viaje.min < 1 ? 'Al lado' : f.viaje.pie ? `${dura(f.viaje.min)} a pie, aprox.` : `${dura(f.viaje.min)} en auto · ${km(f.viaje.m)}${f.viaje.vivo ? ' desde donde estás' : ''}`}${f.espera >= 5 ? `. Sobran ${dura(f.espera)}` : ''}</div>` : '';
    const w = f.p.cielo && W.aLaHora(f.c, n, f.ini);
    if (w && w.nubes >= 85) f.avisos.push({ txt: `Se espera muy nublado a esa hora (${w.nubes} %)` });
    else if (w && w.lluvia >= 50) f.avisos.push({ txt: `Lluvia probable a esa hora (${w.lluvia} %)` });
    if (ed) return t + filaEdita(f, n);
    const meta = f.salida ? 'Salida' : [f.k === 'casa' ? '' : dura(f.dur), f.fija ? `hora fija ${f.fija}` : '', f.pr].filter(Boolean).map(esc).join(' · ') || (f.aprox ? 'Ubicación aproximada' : 'Llegada');
    return `${t}<div class="fila-punto">${fila(f, meta, sig?.uid === f.uid && n === hoy() ? ' sig' : '', aHora(f.ini))}${f.salida ? '' : `<button class="check" data-hecho="${esc(f.uid)}" aria-pressed="${f.hecho}" aria-label="Marcar ${esc(f.n)} como hecho"><i>✓</i></button>`}</div>`;
  }).join('');
  const sug = ed || n !== hoy() || reloj() < 1080 ? P.sugerencias(n) : [];
  const largo = P.lee(n).items.filter((i) => !P.anclado(i)).length > 2;

  cont.innerHTML = `
    ${ed ? '' : tarjetaBajar() + tarjetaAhora(d, c, sig)}
    <h2 class="cab-dia">${esc(d.dw)} ${d.n}: ${esc(d.t)}</h2>
    <p class="sub-dia">${dura(c.manejo)} de manejo, ${km(c.metros)}. ${n === 30 ? 'En el aeropuerto' : 'Al alojamiento'} a las ${aHora(c.fin)}</p>
    ${lineaClima(d)}
    ${ed ? '<p class="nota" style="margin-bottom:10px">Usá las flechas o arrastrá desde las líneas para cambiar el orden. Las horas se recalculan solas; los vuelos, los alojamientos y las horas fijas no se corren.</p>' : `<p class="nota" style="margin-bottom:12px">${esc(d.av)}</p>`}
    <div class="barra-ed">
      <button class="boton${ed ? ' primario' : ''}" id="e-editar">${ed ? 'Listo' : 'Cambiar el día'}</button>
      ${ed && largo ? '<button class="boton" id="e-ordenar">Menos manejo</button>' : ''}
      ${ed && pasos.length ? '<button class="boton" id="e-deshacer">Deshacer</button>' : ''}
      ${P.cambiado(n) ? '<button class="boton" id="e-cero">Plan original</button>' : ''}
    </div>
    ${ed ? `<label class="fila" style="margin-bottom:6px"><span>${n === 24 ? 'Aterrizaje' : 'Hora de salida'}</span><input type="time" class="campo hora-in" id="e-ini" value="${P.lee(n).ini.padStart(5, '0')}"></label>` : ''}
    <div class="lista plan-dia${ed ? ' editando' : ''}" id="lista-dia">${filas}</div>
    ${sug.length ? `<h2 class="titulo" style="margin-top:22px">También podés sumar</h2><div class="lista">${sug.map(({ p, h }) => `<div class="opcional">${fila(p, `${dura(p.dur)} · ${h.extra < 2 ? 'sin desvío' : `${dura(h.extra)} más de manejo`}, a las ${aHora(h.hora)}`)}<button class="boton" data-sumar="${p.id}">Sumar</button></div>`).join('')}</div>` : ''}${listaElim([n])}`;

  enlaza(cont); enlazaBajar(); enlazaElim(cont);
  const on = (s, fn) => { const el = cont.querySelector(s); if (el) el.onclick = fn; };
  on('#e-editar', () => { estado.editando = !ed; if (!ed && !ANCHO()) ponTope('abierta'); pintaPlan(); $('#cuerpo').scrollTop = 0; if (ed) { ponTope('media'); encuadraDia(); } });
  on('#e-deshacer', deshace);
  on('#e-cero', () => cambia(() => P.restaura(n), 'Volviste al plan original del día'));
  on('#e-ordenar', () => {
    const antes = P.calcula(n), x = P.ordena(n), despues = P.calcula(n, x);
    if (x.items.every((i, k) => i.uid === P.lee(n).items[k].uid)) return brinda('Este orden ya es el mejor');
    cambia(() => P.guarda(n, x), `Listo: ${dura(Math.max(1, antes.manejo - despues.manejo))} menos de manejo`);
  });
  const ini = $('#e-ini'); if (ini) ini.onchange = () => ini.value && cambia(() => { const x = P.lee(n); x.ini = ini.value; if (x.items[0].fija) x.items[0].fija = ini.value; P.guarda(n, x); });
  cont.querySelectorAll('[data-hecho]').forEach((b) => { b.onclick = () => marca(n, b.dataset.hecho); });
  cont.querySelectorAll('[data-sumar]').forEach((b) => { b.onclick = () => suma(b.dataset.sumar, n); });
  cont.querySelectorAll('[data-mas]').forEach((b) => { b.onclick = () => { const [uid, v] = b.dataset.mas.split('|'), f = c.filas.find((q) => q.uid === uid); cambia(() => editaItem(n, uid, { dur: Math.max(5, Math.min(480, f.dur + +v)) })); }; });
  cont.querySelectorAll('[data-mover]').forEach((b) => { b.onclick = () => abreMover(P.lee(n).items.find((i) => i.uid === b.dataset.mover), n); });
  cont.querySelectorAll('[data-quitar]').forEach((b) => { b.onclick = () => elimina(n, b.dataset.quitar); });
  cont.querySelectorAll('[data-corre]').forEach((b) => { b.onclick = () => { const [uid, v] = b.dataset.corre.split('|'); const y = $('#cuerpo').scrollTop; sube(n, uid, +v); $('#cuerpo').scrollTop = y; }; });
  if (ed) montaArrastre($('#lista-dia'), n);
}

function filaEdita(f, n) {
  const quieto = P.anclado(f);
  return `<div class="ed${quieto ? ' quieto' : ''}" data-uid="${esc(f.uid)}">
    ${quieto ? '<span class="agarre" aria-hidden="true"></span>' : `<button class="agarre" aria-label="Mover ${esc(f.n)}. Usá las flechas arriba y abajo"><i></i></button>`}
    <div class="ed-c"><b>${aHora(f.ini)}</b> <span class="nm">${esc(f.n)}</span>${avisos(f)}
    ${quieto ? `<small class="mt">${f.fija ? `Hora fija ${f.fija}` : f.k === 'casa' ? 'Alojamiento' : 'Vuelo'}</small>` : `<div class="ed-b">
      <span class="paso"><button data-mas="${esc(f.uid)}|-15" aria-label="15 minutos menos">−</button><span>${dura(f.dur)}</span><button data-mas="${esc(f.uid)}|15" aria-label="15 minutos más">+</button></span>
      <button class="mini" data-mover="${esc(f.uid)}">Otro día</button><button class="mini" data-quitar="${esc(f.uid)}">Eliminar</button></div>`}</div>
    ${quieto ? '' : `<div class="flechas">${[[-1, 'Subir', '<path d="m6 15 6-6 6 6"/>'], [1, 'Bajar', '<path d="m6 9 6 6 6-6"/>']].map(([v, t, d]) => `<button data-corre="${esc(f.uid)}|${v}" aria-label="${t} ${esc(f.n)}"${P.corre(n, f.uid, v) ? '' : ' disabled'}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg></button>`).join('')}</div>`}</div>`;
}

/** Arrastrar filas con el dedo, o moverlas con las flechas del teclado. */
function montaArrastre(lista, n) {
  const filas = [...lista.querySelectorAll('.ed')], cuerpo = $('#cuerpo');
  const mueve = (de, a) => {
    const x = P.lee(n), tope = P.anclado(x.items.at(-1)) ? x.items.length - 2 : x.items.length - 1;
    a = Math.max(1, Math.min(tope, a));
    if (a === de) return pintaPlanQuieto();
    cambia(() => { x.items.splice(a, 0, x.items.splice(de, 1)[0]); P.guarda(n, x); });
  };
  filas.forEach((el, de) => {
    const g = el.querySelector('button.agarre'); if (!g) return;
    g.onkeydown = (e) => { const s = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (s) { e.preventDefault(); mueve(de, de + s); $$('#lista-dia .ed')[de + s]?.querySelector('button.agarre')?.focus(); } };
    g.onpointerdown = (e) => {
      e.preventDefault(); g.setPointerCapture(e.pointerId);
      const y0 = e.clientY, s0 = cuerpo.scrollTop, medios = filas.map((q) => { const r = q.getBoundingClientRect(); return r.top + r.height / 2; });
      let a = de, y = y0, vivo = true;
      el.classList.add('en-mano'); lista.classList.add('moviendo');
      const pinta = () => {
        if (!vivo) return;
        const r = cuerpo.getBoundingClientRect(), fondo = Math.min(r.bottom, window.innerHeight);
        if (y < r.top + 50) cuerpo.scrollTop -= 7; else if (y > fondo - 60) cuerpo.scrollTop += 7;
        const dy = y - y0 + cuerpo.scrollTop - s0, yo = medios[de] + dy;
        el.style.transform = `translateY(${dy}px)`;
        a = medios.filter((m, i) => i !== de && m < yo).length;
        filas.forEach((q, i) => { q.classList.toggle('va-antes', i !== de && i === (a < de ? a : a + 1)); });
        requestAnimationFrame(pinta);
      };
      g.onpointermove = (ev) => { y = ev.clientY; };
      const fin = (ok) => () => { if (!vivo) return; vivo = false; el.classList.remove('en-mano'); lista.classList.remove('moviendo'); mueve(de, ok ? a : de); };
      g.onpointerup = fin(true); g.onpointercancel = fin(false);
      pinta();
    };
  });
}

function marca(n, uid) {
  const k = P.clave(n, uid);
  marcas.datos[k] ? marcas.quita(k) : marcas.pon(k, { t: reloj() });
  desdeCuando.delete(k); refresca();
}

function tarjetaAhora(d, c, sig) {
  if (!sig) return `<div class="ahora"><h3>Día completo</h3><p class="dist" style="margin:0">Hiciste todas las paradas del ${d.n}.</p></div>`;
  const ps = c.filas, i = ps.findIndex((p) => p.uid === sig.uid), prev = ps[i - 1], esHoy = d.n === hoy();
  const quedan = ps.slice(i).filter((p) => !p.pie), lejos = !estado.yo || G.distancia(estado.yo, sig.ll) > 150000;
  const rutas = quedan.length > 1 ? L.rutas(quedan, lejos && prev ? prev.ll : null) : [];
  const sale = sig.viaje ? Math.max(0, sig.ini - sig.viaje.min) : null;
  return `<div class="ahora">
    <p class="cuando">${esHoy ? 'Próxima parada' : 'Primera parada'}, ${aHora(sig.ini)}</p>
    <h3>${esc(sig.n)}</h3>
    <p class="dist">${sig.viaje ? `Salí a las ${aHora(sale)}: ${sig.viaje.pie ? `${dura(sig.viaje.min)} a pie` : `${dura(sig.viaje.min)} en auto, ${km(sig.viaje.m)}`}${sig.viaje.vivo ? ' desde donde estás' : ''}` : 'Acá empieza el día'}</p>
    ${avisos(sig)}
    <div class="par">
      <a class="boton primario" href="${esc(L.navega(sig))}" target="_blank" rel="noopener">${sig.pie ? 'Ir a pie' : 'Ir'} con Google Maps</a>
      <button class="boton" data-hecho="${esc(sig.uid)}">Hecho</button>
    </div>
    ${rutas.map((u, k) => `<a class="boton ancho" style="margin-top:8px;min-height:44px" href="${esc(u)}" target="_blank" rel="noopener">El resto del día en Google Maps${rutas.length > 1 ? ` (${k + 1} de ${rutas.length})` : ''}</a>`).join('')}
  </div>`;
}

const tarjetaBajar = () => (prefs.get('mapaBajado') ? '' : `<div class="nota alerta bajar"><span><b>Falta descargar el mapa.</b> En los 7 Lagos no hay señal.</span><button class="boton" id="x-bajar">Descargar</button></div>`);
function enlazaBajar() { const b = $('#x-bajar'); if (b) b.onclick = () => { verVista('ajustes'); if (!ANCHO()) ponTope('media'); baja(); }; }

/* ============================ Sumar y mover entre días ============================ */

function suma(id, n, hora = null) {
  let h = P.mejorHueco(n, P.itemNuevo(id), hora);
  // Una comida elegida para más tarde queda como reserva, con hora fija
  if (hora !== null && h.hora < hora - 20) h = P.mejorHueco(n, P.itemNuevo(id, { fija: aHora(P.redondea(hora)) }), hora);
  cambia(() => P.guarda(n, h.x), `${porId(id).n}: ${dia(n).dw} ${n} a las ${aHora(h.hora)}`);
}

/** Muestra qué pasa si la parada va en cada día. */
function abreMover(item, de, borrada = null) {
  const p = porId(item.id), nuevo = de === null, it = nuevo && borrada === null ? P.itemNuevo(item.id) : item;
  const limpio = { ...it }; delete limpio.tope;
  const ops = D.dias.filter((d) => d.n !== de && (hoy() === null || d.n >= hoy())).map((d) => ({ d, h: P.mejorHueco(d.n, P.paraDia(d.n, limpio)) })).filter((o) => o.h);
  // Todo lo que esté a más de una hora de desvío va plegado al final
  ops.sort((a, b) => (a.h.extra > 75) - (b.h.extra > 75) || a.d.n - b.d.n);
  $('#p-mover').innerHTML = `<div class="ficha-cab"><h3>${nuevo ? 'Sumar' : 'Mover'}: ${esc(p.n)}</h3>${CERRAR('m-cerrar', 'Cancelar')}</div>
    <p class="nota" style="margin-bottom:10px">${nuevo ? 'Todavía no está en ningún día.' : `Ahora está el ${dia(de).dw.toLowerCase()} ${de}.`} Así quedaría en cada día, en el mejor hueco.</p>
    <div class="lista">${ops.map(({ d, h }) => { const w = W.delDia(p.c && D.ciudades[p.c] ? p.c : d.city, d.n), lejos = h.extra > 75; return `<div class="opcional mov${lejos ? ' lejos-op' : ''}">
      <div class="mov-t"><b>${d.dw} ${d.n}</b> <span>a las ${aHora(h.hora)}, después de ${esc(porId(h.tras).n)}</span>
      <small class="mt">${h.extra < 2 ? 'Sin manejo extra' : `${dura(h.extra)} más de manejo`} · el día termina a las ${aHora(h.c.fin)}${w ? ` · ${w.cielo.toLowerCase()}, ${w.max}°` : ''}</small>
      ${h.aviso ? `<small class="aviso mal">${esc(h.aviso)}</small>` : lejos ? '<small class="aviso">Queda muy lejos ese día</small>' : '<small class="estado-ok">Entra bien</small>'}</div>
      <button class="boton${h.cabe && !lejos ? ' primario' : ''}" data-a="${d.n}">${nuevo ? 'Sumar' : 'Mover'}</button></div>`; }).join('')}</div>`;
  $('#m-cerrar').onclick = () => verVista('plan');
  $$('#p-mover [data-a]').forEach((b) => { b.onclick = () => {
    const a = +b.dataset.a, h = ops.find((o) => o.d.n === a).h;
    cambia(() => { if (borrada !== null) olvida(borrada, item.uid); pone(a, h, nuevo ? null : { n: de, item }); }, `${p.n}: ${dia(a).dw} ${a} a las ${aHora(h.hora)}`);
    ponDia(a, true);
  }; });
  verVista('mover'); if (!ANCHO()) ponTope('abierta');
}
const CERRAR = (id, txt) => `<button class="icono-btn" id="${id}" aria-label="${txt}" style="box-shadow:none"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;

/* ============================ Comer ============================ */

const precio = (pr) => { const m = String(pr || '').match(/^(\d+)-(\d+)$/); const f = (x) => (+x).toLocaleString('es-AR'); return m ? `$${f(m[1])} a $${f(m[2])} por persona` : pr || ''; };

/** Desde dónde y a qué hora se busca, si no se eligió otra cosa. */
function contexto() {
  const e = estado.comer, h = hoy(), n = e.n ?? estado.dia ?? h ?? D.dias[0].n, esHoy = n === h, c = calcula(n);
  const yo = estado.yo && c.filas.some((f) => G.distancia(estado.yo, f.ll) < 150000) ? estado.yo : null;
  const hora = e.hora ?? (esHoy ? (n === 24 && reloj() < 1080 ? 1230 : reloj()) : 780);
  let de = e.de && (e.de === 'yo' ? yo : c.filas.some((f) => f.uid === e.de)) ? e.de : null;
  if (!de) de = esHoy && yo && e.hora === undefined ? 'yo' : ([...c.filas].reverse().find((f) => f.ini <= hora) || c.filas[0]).uid;
  const f = c.filas.find((x) => x.uid === de);
  return { n, esHoy, hora, de, yo, c, desde: de === 'yo' ? { id: 'yo', n: 'tu ubicación', ll: yo } : f, filas: c.filas.slice(de === 'yo' ? Math.max(0, c.filas.findIndex((x) => !x.salida && !x.hecho)) : c.filas.indexOf(f) + 1) };
}

function pintaComer() {
  const x = contexto(), e = estado.comer, tipo = e.tipo || C.tipoSegunHora(x.hora);
  const modo = e.modo || (x.filas.length && x.filas[0].viaje?.min > 12 ? 'camino' : 'cerca');
  const res = estado.resultados = C.busca({ desde: x.desde, n: x.n, hora: x.hora, tipo, modo, filas: x.filas });
  const cont = $('#p-comer'), d = dia(x.n);
  const MODOS = { cerca: 'Cerca', camino: 'En la ruta', mejor: 'La mejor' };
  cont.innerHTML = `
    <div class="seg" role="group" aria-label="Cómo buscar">${Object.entries(MODOS).map(([k, t]) => `<button data-modo="${k}" aria-pressed="${modo === k}">${t}</button>`).join('')}</div>
    <div class="chips fila-chips">${Object.entries(C.TIPOS).map(([k, t]) => `<button class="chip${tipo === k ? ' on' : ''}" data-tipo="${k}" aria-pressed="${tipo === k}">${t.n}</button>`).join('')}</div>
    <div class="ctx">
      <label><span>Desde</span><select class="campo" id="k-de">${x.yo ? '<option value="yo">Mi ubicación</option>' : ''}${x.c.filas.map((f) => `<option value="${esc(f.uid)}"${f.uid === x.de ? ' selected' : ''}>${esc(f.n)}</option>`).join('')}</select></label>
      <label><span>${d.dw} ${x.n}, a las</span><input class="campo" type="time" id="k-hora" value="${aHora(x.hora).padStart(5, '0')}"></label>
    </div>
    ${x.n === 24 ? '<p class="nota alerta" style="margin-bottom:8px"><b>Nochebuena:</b> casi todos cierran temprano o piden reserva. Llamá antes de ir.</p>' : x.n === 25 ? '<p class="nota alerta" style="margin-bottom:8px"><b>Navidad:</b> confirmá por teléfono que abran.</p>' : ''}
    <div class="lista res">${res.map((r) => {
      const s = r.s, t = r.desvio !== null ? `${r.desvio < 2 ? 'Sin desvío' : `${dura(r.desvio)} de desvío`} · llegás ${aHora(r.llega)}` : `${dura(Math.max(1, r.min))} · llegás ${aHora(r.llega)}`;
      const ab = r.espera ? `abre en ${dura(r.espera)}` : r.cierra ? (r.cierra - r.llega > 1300 ? 'abierto 24 h' : `cierra ${aHora(r.cierra)}`) : 'horario sin confirmar';
      return `<div class="sitio-r"><button class="punto" data-id="${s.id}">${bolita(s)}<span class="txt"><span class="nm">${esc(s.n)}</span>
        <small class="mt">${s.v ? `<b class="nota-v">★ ${String(s.v).replace('.', ',')}</b> (${s.nv.toLocaleString('es-AR')}) · ` : ''}${t} · ${ab}</small>
        ${s.d || s.note ? `<small class="mt2">${esc(s.d || s.note)}</small>` : ''}${r.fiesta ? '<small class="estado-ok">Anuncia que abre en las fiestas. Reservá</small>' : ''}${r.duda && x.n <= 25 ? '<small class="aviso">Horario habitual: llamá para confirmar</small>' : ''}</span></button>
        <div class="res-b"><a class="mini fuerte" href="${esc(L.navega(s))}" target="_blank" rel="noopener">Ir</a>${s.tel ? `<a class="mini" href="tel:${s.tel.replace(/[^+\d]/g, '')}">Llamar</a>` : ''}<button class="mini" data-suma="${s.id}">Sumar al día</button></div></div>`;
    }).join('') || `<p class="nota">${x.desde.c === 'lagos' ? 'En los 7 Lagos casi no hay dónde comer: llevá el picnic. ' : ''}No hay nada guardado ${modo === 'camino' ? 'en ese tramo' : 'abierto cerca'} a esa hora. ${modo === 'camino' ? 'Probá con «Cerca» o buscá en Google Maps.' : 'Probá con «La mejor» o buscá en Google Maps.'}</p>`}</div>
    <a class="boton ancho" style="margin-top:12px" href="${esc(C.enVivo(tipo, x.desde.ll))}" target="_blank" rel="noopener">Buscar en vivo en Google Maps</a>
    <p class="nota" style="margin-top:12px">Lista guardada para usar sin señal. Puntuaciones y horarios de Google Maps del 24 de diciembre. ${modo === 'camino' ? '«En la ruta» mide el desvío hasta las próximas paradas.' : modo === 'mejor' ? '«La mejor» puede quedar a más de media hora.' : ''}</p>`;
  enlaza(cont);
  const re = (y) => { Object.assign(estado.comer, y); pintaComer(); pintaMapa(); };
  cont.querySelectorAll('[data-modo]').forEach((b) => { b.onclick = () => re({ modo: b.dataset.modo }); });
  cont.querySelectorAll('[data-tipo]').forEach((b) => { b.onclick = () => re({ tipo: b.dataset.tipo }); });
  cont.querySelectorAll('[data-suma]').forEach((b) => { b.onclick = () => { const r = res.find((q) => q.s.id === b.dataset.suma); suma(r.s.id, x.n, r.llega); }; });
  $('#k-de').value = x.de; $('#k-de').onchange = (ev) => {
    const f = x.c.filas.find((q) => q.uid === ev.target.value);
    re({ de: ev.target.value, ...(f && !x.esHoy ? { hora: P.redondea(f.fin) } : {}) });
  };
  $('#k-hora').onchange = (ev) => ev.target.value && re({ hora: P.aMin(ev.target.value) });
}
function abreComer() { estado.comer = {}; verVista('comer'); pintaMapa(); if (!ANCHO()) ponTope('media'); if (estado.resultados.length) mapa?.vuelaA([contexto().desde.ll, ...estado.resultados.slice(0, 5).map((r) => r.s.ll)]); }

/* ============================ Dormir y ajustes ============================ */

function pintaCasas() {
  const cs = todos().filter((p) => p.k === 'casa'), faltan = cs.filter((p) => p.aprox).length;
  $('#p-casas').innerHTML = `
    <h2 class="cab-dia">Dónde dormimos</h2>
    <p class="sub-dia">${faltan ? 'Las ubicaciones son aproximadas hasta que las fijes o abras el enlace privado del viaje.' : 'Las cuatro ubicaciones están fijadas.'}</p>
    <div class="lista">${cs.map((p) => `<div class="opcional">${fila({ ...p, n: p.alias || p.n }, `${esc(p.noches)}. Entrada desde las ${p.desde}, salida hasta las ${p.lim}<br>${p.aprox ? '<span class="falta">Ubicación aproximada</span>' : `<span class="estado-ok">Fijada</span>${p.dir ? `: ${esc(p.dir)}` : ''}`}`)}
      <a class="boton" href="${esc(L.navega(p))}" target="_blank" rel="noopener">Ir</a></div>`).join('')}</div>
    <button class="boton primario ancho" id="c-enviar" style="margin-top:14px">Enviar el viaje a la familia</button>
    <p class="nota" style="margin-top:10px">Las direcciones se guardan solo en este móvil. El botón arma un enlace que carga los alojamientos y tus cambios de plan en el móvil de quien lo abra.</p>`;
  enlaza($('#p-casas'));
  $('#c-enviar').onclick = enviaViaje;
}

const aB64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
function enviaViaje() {
  const u = new URL(location.href.split(/[?#]/)[0]);
  // En el fragmento: así no llega a ningún servidor
  u.hash = 'viaje=' + aB64(JSON.stringify({ casas: casas.datos, itin: itin.datos, eliminados: eliminados.datos, propios: propios.lista }));
  manda('Viaje a Patagonia', u.toString());
}
function leePrivadoDeURL() {
  const m = location.hash.match(/viaje=([\w-]+)/);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  try {
    const x = JSON.parse(deB64(m[1])); let k = 0;
    const llBien = (ll) => Array.isArray(ll) && ll.length === 2 && ll.every((v) => Number.isFinite(v)) && Math.abs(ll[0]) < 90;
    for (const [id, c] of Object.entries(x.casas || {})) if (porId(id)?.k === 'casa' && llBien(c.ll)) { casas.pon(id, { ll: c.ll, n: c.n, dir: c.dir, nota: c.nota }); k++; }
    for (const p of x.propios || []) if (/^mio-\w+$/.test(p.id) && llBien(p.ll) && !porId(p.id)) propios.lista.push({ id: p.id, n: String(p.n), ll: p.ll, c: p.c, propio: true, k: 'mio', dur: 60 });
    propios.guarda();
    let cambios = 0;
    for (const [n, d] of Object.entries(x.itin || {})) {
      const items = (d.items || []).filter((i) => porId(i.id) && /^[\w~-]+$/.test(i.uid));
      if (dia(+n) && items.length > 1 && /^\d\d?:\d\d$/.test(d.ini)) { if (!cambios++) pasos.push(foto()); itin.pon(n, { ini: d.ini, items: items.map((i) => ({ id: i.id, uid: i.uid, ...(Number.isFinite(i.dur) ? { dur: i.dur } : {}), ...(/^\d\d?:\d\d$/.test(i.fija) ? { fija: i.fija } : {}), ...(/^\d\d?:\d\d$/.test(i.tope) ? { tope: i.tope } : {}) })) }); }
    }
    for (const [n, l] of Object.entries(x.eliminados || {})) if (dia(+n) && Array.isArray(l)) {
      if (!cambios++) pasos.push(foto());
      eliminados.pon(n, l.filter((i) => porId(i.id) && /^[\w~-]+$/.test(i.uid)).map((i) => ({ id: i.id, uid: i.uid, ...(Number.isFinite(i.dur) ? { dur: i.dur } : {}), ...(/^\d\d?:\d\d$/.test(i.fija) ? { fija: i.fija } : {}) })));
    }
    setTimeout(() => (cambios ? brinda('Viaje cargado, con los cambios de plan', 'Deshacer', deshace) : brinda(`${k} alojamientos cargados`)), 1200);
  } catch { setTimeout(() => brinda('El enlace está incompleto'), 1200); }
}

function pintaAjustes() {
  const m = $('#mios-lista');
  m.innerHTML = propios.lista.map((p) => fila(p, 'Añadido por vos')).join('') || '<p class="nota">Mantené el dedo sobre el mapa para guardar un sitio.</p>';
  enlaza(m);
  const ll = estado.yo || (estado.dia && calcula(estado.dia).filas[0].ll) || D.puntos[0].ll;
  const u = $('#utiles');
  u.innerHTML = todos().filter((p) => p.k === 'coche').map((p) => ({ p, v: P.viaje({ id: '', ll }, p, true).min })).sort((a, b) => a.v - b.v).map(({ p }) => fila(p, esc(`${D.ciudades[p.c].n} · ${p.ab || 'horario sin confirmar'}`))).join('');
  enlaza(u);
}

/* ============================ Días, categorías, destinos ============================ */

function montaTira() {
  const tira = $('#tira'), h = hoy();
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
  for (const d of D.dias) chip(`${d.dw} ${d.n}`, d.n === h ? 'Hoy' : corto[d.city], d.n);
  centraDia();
}
const centraDia = () => $('#tira [aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });

function ponDia(n, sigueEditando = false) {
  estado.dia = n; estado.editando = sigueEditando && estado.editando; estado.comer = {};
  estado.seleccion = null; mapa?.marca(null);
  $$('#tira .dia').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.n === String(n ?? ''))));
  centraDia();
  const comiendo = estado.vista === 'comer' && !sigueEditando;
  if (topeActual === 'abierta' && !estado.editando) ponTope('media');
  if (!comiendo) verVista('plan');
  refresca(); encuadraDia();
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
  const el = $('#c-ruta');
  el.checked = prefs.get('ruta') !== false;
  el.onchange = () => { prefs.set('ruta', el.checked); pintaMapa(); };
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
  for (const v of ['plan', 'casas', 'comer', 'ajustes']) $(`#t-${v}`).onclick = () => { if (v === 'comer') return abreComer(); verVista(v); pintaMapa(); if (topeActual === 'plegada') ponTope('media'); };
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
  if (v === 'comer') pintaComer();
  if (v === 'plan') pintaPlan();
  if (v !== 'anadir') mapa?.quitaBorrador();
  for (const k of ['plan', 'casas', 'comer', 'ajustes', 'ficha', 'mover', 'anadir']) $(`#p-${k}`).hidden = k !== v;
  for (const k of ['plan', 'casas', 'comer', 'ajustes']) $(`#t-${k}`).setAttribute('aria-selected', String(k === v));
  $('#cuerpo').scrollTop = 0;
}

/* ============================ Ficha ============================ */

function abreFicha(p, uid) {
  if (!p) return;
  const vuelve = ['ficha', 'anadir', 'mover'].includes(estado.vista) ? 'plan' : estado.vista;
  p = porId(p.id) || p;
  const n = estado.dia, c = n ? calcula(n) : null, mios = c ? c.filas.filter((x) => x.id === p.id) : [];
  const f = mios.find((x) => x.uid === uid) || mios.find((x) => !x.salida) || mios[0];
  const enDia = P.diaDe(p.id), suelto = enDia === null && p.k !== 'casa' && p.k !== 'vuelo' && p.id !== 'compartido';
  const fijo = f && P.anclado(f);
  estado.seleccion = p.id;
  mapa?.marca(p.id);
  const cat = p.propio ? { n: 'Mi punto', col: 'var(--acento)' } : D.categorias[p.k];
  const desde = estado.yo && G.distancia(estado.yo, p.ll) < 150000 ? P.viaje({ id: '', ll: estado.yo }, p, true) : null;
  const datos = [
    ['En el plan', f && !f.salida ? `${aHora(f.ini)}${f.dur && !fijo ? ` a ${aHora(f.fin)}` : ''}` : enDia && enDia !== n ? `${dia(enDia).dw} ${enDia}` : ''],
    ['Precio', p.sitio ? precio(p.pr) : p.pr], ['Horario', p.ab || (p.s && n ? `${dia(n).dw} ${n}: ${P.abierto(p, n).map(([a, b]) => `${aHora(a)} a ${aHora(b)}`).join(' y ') || 'cerrado'}` : '')],
    ['Estacionar', p.auto], ['Google', p.v ? `★ ${String(p.v).replace('.', ',')} con ${p.nv.toLocaleString('es-AR')} opiniones` : ''],
    ['Noches', p.noches], ['Entrada', p.entra], ['Salida', p.sale], ['Dirección', p.dir], ['Notas', p.priv],
    ['Desde vos', desde ? `${dura(Math.max(1, desde.min))} en auto, ${km(desde.m)}` : ''],
  ].filter(([, v]) => v);

  $('#p-ficha').innerHTML = `
    <div class="ficha-cab"><h3>${esc(p.alias || p.n)}</h3>${CERRAR('f-cerrar', 'Cerrar la ficha')}</div>
    <div class="etiquetas"><span class="etiqueta color" style="background:${cat.col}">${esc(cat.n)}</span>${D.ciudades[p.c] ? `<span class="etiqueta">${esc(D.ciudades[p.c].n)}</span>` : ''}</div>
    ${p.aprox ? '<p class="nota" style="margin-bottom:12px"><span class="falta">Ubicación aproximada.</span> Abrí el enlace privado del viaje o fijala a mano.</p>' : ''}
    <div class="acciones">
      <a class="boton primario ancho2" style="min-height:50px;font-size:16px" href="${esc(L.navega(p))}" target="_blank" rel="noopener">${p.pie ? 'Ir a pie' : 'Ir'} con Google Maps</a>
      ${p.k === 'casa' ? `<button class="boton ancho2" id="f-fijar">${p.aprox ? 'Fijar la ubicación' : 'Cambiar la ubicación'}</button>`
        : `<a class="boton" href="${esc(L.ficha(p))}" target="_blank" rel="noopener">Fotos y reseñas</a>`}
      ${p.tel ? `<a class="boton" href="tel:${p.tel.replace(/[^+\d]/g, '')}">Llamar</a>` : p.k === 'casa' ? '' : '<button class="boton" id="f-compartir">Compartir</button>'}
      ${f && !f.salida ? `<button class="boton${fijo ? ' ancho2' : ''}" id="f-hecho" aria-pressed="${f.hecho}">${f.hecho ? '✓ Hecho' : 'Marcar hecho'}</button>` : ''}
      ${f && !fijo ? `<button class="boton" id="f-mover">Pasar a otro día</button>
        <button class="boton" id="f-sube"${P.corre(n, f.uid, -1) ? '' : ' disabled'}>Subir en el orden</button><button class="boton" id="f-baja"${P.corre(n, f.uid, 1) ? '' : ' disabled'}>Bajar en el orden</button>
        <button class="boton ancho2" id="f-elim">Eliminar del día</button>` : suelto ? '<button class="boton ancho2" id="f-sumar">Sumar al plan</button>' : ''}
    </div>
    ${f ? avisos(f) : ''}
    ${p.note ? `<p class="desc">${esc(p.note)}</p>` : ''}
    ${p.truco ? `<p class="tip">${esc(p.truco)}</p>` : ''}
    ${p.ojo ? `<p class="nota ojo"><b>Ojo:</b> ${esc(p.ojo)}</p>` : ''}
    ${datos.length ? `<dl class="datos">${datos.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : ''}
    ${f && !fijo ? `<div class="ctx"><label><span>Hora fija (opcional)</span><input class="campo" type="time" id="f-hora" value="${f.fija ? f.fija.padStart(5, '0') : ''}"></label>
      <div><span>Tiempo ahí</span><span class="paso grande"><button data-d="-15" aria-label="15 minutos menos">−</button><span>${dura(f.dur)}</span><button data-d="15" aria-label="15 minutos más">+</button></span></div></div>
      ${f.fija ? '<button class="boton ancho" id="f-libre" style="margin-bottom:12px">Quitar la hora fija</button>' : ''}` : ''}
    ${p.propio && p.id.startsWith('mio-') ? '<button class="boton ancho" id="f-borrar">Borrar este punto</button>' : ''}`;

  const on = (sel, fn) => { const el = $(sel); if (el) el.onclick = fn; };
  const re = () => abreFicha(p, f?.uid);
  on('#f-cerrar', () => { estado.seleccion = null; mapa?.marca(null); verVista(vuelve); });
  on('#f-fijar', () => abreAlta(p.id));
  on('#f-compartir', () => { const u = new URL(location.href.split(/[?#]/)[0]); u.search = p.propio ? `?ll=${p.ll}&n=${encodeURIComponent(p.n)}` : `?p=${p.id}`; manda(p.n, u.toString()); });
  on('#f-hecho', () => { marca(n, f.uid); re(); });
  on('#f-mover', () => abreMover(P.lee(n).items.find((i) => i.uid === f.uid), n));
  on('#f-sube', () => { sube(n, f.uid, -1); re(); });
  on('#f-baja', () => { sube(n, f.uid, 1); re(); });
  on('#f-elim', () => { elimina(n, f.uid); mapa?.marca(null); verVista('plan'); });
  on('#f-sumar', () => abreMover({ id: p.id }, null));
  on('#f-libre', () => { cambia(() => editaItem(n, f.uid, { fija: null }), 'La hora ya no está fija'); re(); });
  on('#f-borrar', () => { cambia(() => { for (const d of D.dias) for (const i of P.lee(d.n).items) if (i.id === p.id) quitaItem(d.n, i.uid); for (const d of D.dias) if (P.elim(d.n).some((i) => i.id === p.id)) eliminados.pon(d.n, P.elim(d.n).filter((i) => i.id !== p.id)); }); pasos.length = 0; propios.borra(p.id); verVista('plan'); refresca(); brinda('Punto borrado'); });
  $$('#p-ficha [data-d]').forEach((b) => { b.onclick = () => { cambia(() => editaItem(n, f.uid, { dur: Math.max(5, Math.min(480, f.dur + +b.dataset.d)) })); re(); }; });
  const h = $('#f-hora'); if (h) h.onchange = () => { cambia(() => editaItem(n, f.uid, { fija: h.value ? aHora(P.aMin(h.value)) : null }), h.value ? `Hora fija: ${aHora(P.aMin(h.value))}` : 'La hora ya no está fija'); re(); };

  const misma = estado.vista === 'ficha', y = $('#cuerpo').scrollTop;
  verVista('ficha');
  if (misma) $('#cuerpo').scrollTop = y; else mapa?.vuelaAPunto(p.ll);
  if (topeActual === 'plegada') ponTope('media');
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
    const res = [...todos(), ...P.sitios()].filter((p) => n(`${p.n} ${D.ciudades[p.c]?.n || ''}`).includes(q)).slice(0, 12);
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
  $('#b-comer').onclick = abreComer;
  $('#b-plan-enviar').onclick = enviaViaje;
  $('#b-plan-cero').onclick = () => cambia(() => { itin.todo({}); eliminados.todo({}); }, 'Todo volvió al plan original');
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
    const r = await descargaMapa(D, P.lineas(), Object.values(casas.datos).map((c) => c.ll), (h, t) => { barra.firstElementChild.style.width = `${h / t * 100}%`; txt.textContent = `Descargando: ${Math.round(h / t * 100)} %. Tarda unos minutos: dejá la app abierta.`; });
    if (r.fallos > r.total * 0.02) throw new Error('fallos');
    const f = new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'long' });
    prefs.set('mapaBajado', f); pintaPlan();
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
  const n = hoy(); let cambio = false;
  if (precision < 150 && n !== null) {
    const filas = calcula(n).filas, sig = siguiente(filas);
    for (const f of filas) {
      if (f.hecho || f.salida || f.aprox) continue;
      // La vuelta al mismo alojamiento cuenta solo cuando ya se hizo lo demás
      if (P.anclado(f) && sig?.uid !== f.uid) continue;
      const k = P.clave(n, f.uid);
      if (G.distancia(ll, f.ll) > 250) { desdeCuando.delete(k); continue; }
      if (!desdeCuando.has(k)) desdeCuando.set(k, ahora);
      else if (ahora - desdeCuando.get(k) >= 120000) { marcas.pon(k, { t: reloj() - 2, auto: true }); cambio = true; brinda(`Llegaste: ${f.n}`); }
    }
  }
  if (estado.editando) return;
  if (cambio) return refresca();
  if (ahora - ultimoPintado > 8000 && estado.vista === 'plan') { ultimoPintado = ahora; pintaPlanQuieto(); }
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
    if (que !== 'propio') { casas.pon(que, { ...casas.datos[que], ll: leido.ll }); refresca(); verVista('casas'); return brinda('Alojamiento fijado'); }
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
function brinda(texto, accion, fn) {
  const el = $('#brindis');
  el.textContent = texto;
  if (accion) { const b = document.createElement('button'); b.textContent = accion; b.onclick = () => { el.classList.remove('ver'); fn(); }; el.appendChild(b); }
  el.classList.add('ver');
  clearTimeout(tostada); tostada = setTimeout(() => el.classList.remove('ver'), accion ? 6000 : 3200);
}
function registraSW() {
  if (!('serviceWorker' in navigator)) return;
  const habia = !!navigator.serviceWorker.controller, t0 = Date.now(); let ya = false;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  // Versión nueva recién instalada: se aplica sola si la app acaba de abrirse
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !ya && Date.now() - t0 < 20000 && !estado.editando) { ya = true; location.reload(); } });
}

iniciar();
