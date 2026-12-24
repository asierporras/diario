/* Diario · app (PWA). Sin dependencias.
   Regla de oro: el texto que escribe el usuario nunca se modifica. La app solo lo guarda
   tal como está, y solo lo vuelve a enviar si el usuario lo ha cambiado él mismo. */
'use strict';
(() => {
const VERSION = '1.5.0';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const LETRAS = ['D','L','M','X','J','V','S']; // getDay(): 0 = domingo
const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
// Lo que se puede registrar de cada día. col: columna propia en la hoja; el resto va en "datos". on: activa de serie
const MEDIDAS = [
  {k:'animo', n:'Ánimo', esc:true, col:true, on:true, d:[
    'Hundido: no pude hacer casi nada','Muy mal todo el día; nada me alivió','Muy bajo casi todo el día; me costó lo básico','Bajo: pocas ganas y poco disfrute','Algo bajo: funcioné, pero apagado','Neutro: ni bien ni mal','Bien a ratos','Bien la mayor parte del día','Muy bien: con ganas y disfrutando','Excelente casi todo el día','De los mejores días que recuerdo']},
  {k:'dopamina', n:'Control de dopamina', esc:true, on:true, d:[
    'Sin control: todo el día enganchado, sin poder parar','Casi todo el día enganchado; apenas hice lo previsto','Varias horas perdidas; intenté parar y no pude','Caídas largas o repetidas que afectaron al sueño, trabajo o estudio','Más impulso que control: una caída larga o varias cortas','Mitad y mitad: cedí varias veces, pero pude parar','Algún rato de más, sin afectar a lo importante','Cedí una o dos veces, poco rato, y corté yo','Uso casi siempre con intención; dejé pasar impulsos','Nada de lo que intento evitar; móvil solo para lo necesario','Lo mismo y sin esfuerzo: apenas noté impulsos']},
  {k:'energia', n:'Energía', esc:true, d:[
    'Agotado: no salí de la cama','Casi sin fuerzas todo el día','Muy cansado; solo lo imprescindible','Cansado la mayor parte del día','Algo cansado; me costó arrancar','Normal, justa','Suficiente para lo previsto','Buena casi todo el día','Mucha: hice más de lo previsto','Muy alta de principio a fin','De los días con más energía que recuerdo']},
  {k:'estres', n:'Estrés (10 = máximo)', esc:true, d:[
    'Nada: calma total','Casi nada','Muy leve y pasajero','Leve; no me afectó','Algo de tensión a ratos','Moderado: lo noté, pero lo manejé','Bastante; me costó desconectar','Alto la mayor parte del día','Muy alto: afectó a lo que hice','Casi desbordado','Desbordado: no pude con ello']},
  {k:'sueno', n:'Sueño', col:true, on:true},
  {k:'trabajo', n:'Trabajo', col:true, on:true},
  {k:'estudio', n:'Estudio', on:true},
  {k:'ejercicio', n:'Ejercicio'},
  {k:'movil', n:'Móvil'},
];
const MED = Object.fromEntries(MEDIDAS.map(m => [m.k, m]));
const hay = v => v !== '' && v !== undefined && v !== null;
const TIPOS = {normal:'Entrada', test:'Test de interacciones', experimento:'Experimento'};

/* ---------- fechas ---------- */
const iso = d => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
/** Día del diario: hasta la hora de corte (8:00 de serie, se cambia en Ajustes) cuenta como el día anterior */
const diaDiario = (t = new Date()) => { const d = new Date(t); if (d.getHours() < +V.corte) d.setDate(d.getDate() - 1); return iso(d); };
const palabras = t => (String(t || '').match(/\S+/g) || []).length;
const palabrasDe = e => palabras(e.texto) + palabras(e.datos?.prediccion) + palabras(e.datos?.hechos);
const nPal = n => n.toLocaleString('es-ES', { useGrouping: 'always' }) + (n === 1 ? ' palabra' : ' palabras');
const fechaDe = s => { const [y,m,d] = String(s).split('-').map(Number); return new Date(y, m-1, d); };
const tituloFecha = s => { if (!s) return 'Sin fecha'; const d = fechaDe(s); return LETRAS[d.getDay()] + ' ' + String(d.getDate()).padStart(2,'0') + '/' + String(d.getMonth()+1).padStart(2,'0') + '/' + d.getFullYear(); };
const fechaLarga = s => { const d = fechaDe(s); return DIAS[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()] + ' de ' + d.getFullYear(); };
const fechaHora = isoStr => { if (!isoStr) return ''; const d = new Date(isoStr); if (isNaN(d)) return ''; return String(d.getDate()).padStart(2,'0') + '/' + String(d.getMonth()+1).padStart(2,'0') + '/' + d.getFullYear() + ' ' + String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0'); };

/* ---------- IndexedDB ---------- */
let db;
function abrirDB() {
  return new Promise((ok, ko) => {
    const r = indexedDB.open('diario', 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      for (const s of ['entradas','notas','items']) d.createObjectStore(s, {keyPath:'id'});
      d.createObjectStore('cola', {keyPath:'clave'});   // pendientes de subir: tabla:id
      d.createObjectStore('fotos', {keyPath:'id'});     // caché y fotos pendientes
      d.createObjectStore('meta', {keyPath:'k'});
    };
    r.onsuccess = () => ok(db = r.result);
    r.onerror = () => ko(r.error);
  });
}
const tx = (s, m = 'readonly') => db.transaction(s, m).objectStore(s);
const req = r => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const idbAll = s => req(tx(s).getAll());
const idbGet = (s, k) => req(tx(s).get(k));
const idbPut = (s, v) => req(tx(s, 'readwrite').put(v));
const idbDel = (s, k) => req(tx(s, 'readwrite').delete(k));
const meta = async (k, v) => { if (v === undefined) return (await idbGet('meta', k))?.v; return idbPut('meta', {k, v}); };

/* ---------- estado ---------- */
const S = { entradas: new Map(), notas: new Map(), items: new Map(), cola: 0, sincronizando: false, error: '' };
const cfg = (() => { try { return JSON.parse(localStorage.getItem('diario_cfg') || '{}'); } catch { return {}; } })();
// Los enlaces antiguos llevaban la dirección de pruebas (/dev), que Google bloquea fuera del editor
const SERVIDOR = 'https://script.google.com/macros/s/AKfycbwK7UjARqSzAAO1LZb4gy_JyE4rU2ST40SN-GA4BKpmvwR-AlK0X_e41do5vteFRkCJ/exec';
const urlBuena = u => /\/dev$/.test(u || '') ? SERVIDOR : u;
cfg.u = urlBuena(cfg.u);
const guardarCfg = () => localStorage.setItem('diario_cfg', JSON.stringify(cfg));
// Las filas de tipo "dia" (registro del día) y "ajustes" no son entradas
const vivas = () => [...S.entradas.values()].filter(e => !e.borrado && TIPOS[e.tipo]);

/* ---------- aspecto (solo de este dispositivo) ---------- */
const V = (() => { const d = { tema: 'auto', letra: '16', tipo: 'sistema', aire: '1.4375', corte: '8', previa: '2', ubic: true }; try { return { ...d, ...JSON.parse(localStorage.getItem('diario_vista') || '{}') }; } catch { return d; } })();
if (!V.v2) { V.v2 = true; V.letra = '16'; } // tamaño nuevo de serie, igual que en Simplenote
const TIPOGRAFIAS = { sistema: ['Normal', 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'], serif: ['Con serifa (libro)', '"Noto Serif",Georgia,serif'], mono: ['Máquina de escribir', '"Droid Sans Mono",Consolas,monospace'], mano: ['Manuscrita', '"Dancing Script",cursive'] };
function aplicarVista() {
  const r = document.documentElement; r.dataset.tema = V.tema; r.style.setProperty('--fs', V.letra + 'px'); r.style.setProperty('--ff', (TIPOGRAFIAS[V.tipo] || TIPOGRAFIAS.sistema)[1]); r.style.setProperty('--lh', V.aire); r.style.setProperty('--lineas', V.previa);
  const oscuro = V.tema === 'oscuro' || (V.tema === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches);
  $$('meta[name=theme-color]').forEach(m => { m.removeAttribute('media'); m.content = oscuro ? '#16191c' : '#f3efe7'; });
}
aplicarVista(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', aplicarVista);

/* ---------- ajustes compartidos y registro del día ---------- */
const filaVacia = (id, tipo, fecha) => ({ id, tipo, fecha, estado: '', texto: '', etiquetas: [], lugar: '', lat: '', lon: '', fotos: [], animo: '', satisfaccion: '', sueno: '', trabajo: '', clase: '', datos: {}, creado: new Date().toISOString(), escrita_el: '', editado: '', origen: 'app', borrado: false });
const ajustes = () => S.entradas.get('ajustes')?.datos || {};
async function guardarAjustes(p) {
  const o = structuredClone(S.entradas.get('ajustes') || filaVacia('ajustes', 'ajustes', ''));
  o.datos = { ...o.datos, ...p }; o.editado = new Date().toISOString();
  S.entradas.set(o.id, o); await encolar('entradas', o);
}
const medidaActiva = m => ajustes().medidas?.[m.k] ?? !!m.on;
const definicion = (k, v) => ajustes().escalas?.[k]?.[v] ?? MED[k]?.d?.[v] ?? '';
const valorDe = (o, k) => (MED[k].col ? o[k] : o.datos?.[k]) ?? '';
/** Registro de todos los días: manda la fila "dia"; si no existe, los números antiguos guardados en las entradas */
function registros() {
  const r = new Map();
  for (const e of vivas()) for (const m of MEDIDAS) if (m.col && hay(e[m.k])) (r.get(e.fecha) || r.set(e.fecha, {}).get(e.fecha))[m.k] = String(e[m.k]);
  for (const e of S.entradas.values()) if (e.tipo === 'dia' && !e.borrado) { const o = {}; for (const m of MEDIDAS) { const v = valorDe(e, m.k); if (hay(v)) o[m.k] = String(v); } r.set(e.fecha, o); }
  return r;
}
const regDia = f => registros().get(f) || {};
async function guardarDia(fecha, cambios) {
  if (!fecha || !Object.keys(cambios).length) return;
  const id = 'dia-' + fecha, previo = S.entradas.get(id);
  const o = structuredClone(previo || filaVacia(id, 'dia', fecha)), v = { ...regDia(fecha), ...cambios };
  o.borrado = false; o.datos = { ...(o.datos || {}) };
  for (const m of MEDIDAS) { const x = v[m.k] ?? ''; if (m.col) o[m.k] = x; else if (hay(x)) o.datos[m.k] = x; else delete o.datos[m.k]; }
  o.editado = new Date().toISOString();
  S.entradas.set(id, o); await encolar('entradas', o);
}
/** Formulario del registro. No toca nada que el usuario no haya marcado */
function montarRegistro(raiz, fecha, cambios = {}, alCambiar = () => {}) {
  let base, c = { ...cambios };
  const val = k => c[k] ?? base[k] ?? '';
  const pon = (k, v) => { if (v === (base[k] ?? '')) delete c[k]; else c[k] = v; alCambiar(); };
  const visibles = () => MEDIDAS.filter(m => medidaActiva(m) || hay(val(m.k)));
  const pintar = () => {
    base = regDia(fecha);
    raiz.innerHTML = visibles().filter(m => m.esc).map(m => `<div class="med" data-m="${m.k}"><div class="cab"><span>${esc(m.n)}</span><b></b></div>
        <div class="pasos" role="group" aria-label="${esc(m.n)}">${[0,1,2,3,4,5,6,7,8,9,10].map(n => `<button type="button" data-v="${n}">${n}</button>`).join('')}</div>
        <div class="def" aria-live="polite"></div>
        <details class="toda"><summary>Ver toda la escala</summary>${[0,1,2,3,4,5,6,7,8,9,10].map(n => `<div><b>${n}</b> ${esc(definicion(m.k, n))}</div>`).join('')}</details></div>`).join('')
      + `<div class="horas">${visibles().filter(m => !m.esc).map(m => `<div><label for="h-${m.k}">${esc(m.n)} (h)</label><input id="h-${m.k}" data-h="${m.k}" type="number" inputmode="decimal" min="0" max="24" step="any" value="${esc(val(m.k))}"></div>`).join('')}</div>`;
    $$('.med', raiz).forEach(marcar);
  };
  const marcar = box => {
    const k = box.dataset.m, v = val(k);
    $('.cab b', box).textContent = hay(v) ? v : '–';
    $$('[data-v]', box).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
    $('.def', box).textContent = hay(v) ? definicion(k, v) : '';
  };
  raiz.addEventListener('click', ev => { const b = ev.target.closest('[data-v]'); if (!b) return; const box = b.closest('.med'), k = box.dataset.m; pon(k, val(k) === b.dataset.v ? '' : b.dataset.v); marcar(box); });
  raiz.addEventListener('input', ev => { const k = ev.target.dataset.h; if (k) pon(k, ev.target.value === '' ? '' : String(ev.target.value).replace(',', '.')); });
  pintar();
  return { cambios: () => ({ ...c }), fecha: f => { fecha = f; pintar(); }, limpio: () => { c = {}; pintar(); } };
}
const numerosHTML = r => { const l = MEDIDAS.filter(m => hay(r[m.k])); return l.length ? `<div class="nums">${l.map(m => `<div>${esc(m.n)}<b>${esc(r[m.k])}${m.esc ? '<small class="mute">/10</small>' : ' h'}</b>${m.esc ? `<small>${esc(definicion(m.k, r[m.k]))}</small>` : ''}</div>`).join('')}</div>` : ''; };
const ordenadas = () => vivas().sort((a, b) => (b.fecha + b.creado).localeCompare(a.fecha + a.creado));

/* ---------- aviso ---------- */
let avisoT;
function aviso(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('si'); clearTimeout(avisoT); avisoT = setTimeout(() => a.classList.remove('si'), 2600); }

/* ---------- servidor ---------- */
async function api(a, cuerpo = {}) {
  if (!cfg.u || !cfg.k) throw new Error('sin emparejar');
  const r = await fetch(cfg.u, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify({...cuerpo, a, k: cfg.k}), redirect:'follow' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || 'error');
  return j;
}

const JSONCOLS = { etiquetas: [], fotos: [], datos: {} };
function desdeServidor(f) {
  const o = {...f};
  for (const [c, def] of Object.entries(JSONCOLS)) {
    if (!(c in o)) continue;
    try { o[c] = o[c] ? JSON.parse(o[c]) : structuredClone(def); } catch { o[c] = structuredClone(def); }
  }
  o.borrado = o.borrado === '1';
  return o;
}
function haciaServidor(o, conTexto) {
  const f = {};
  for (const [k, v] of Object.entries(o)) {
    if (k.startsWith('_') || k === 'sync') continue;
    if (k === 'texto' && !conTexto) continue;
    f[k] = k in JSONCOLS ? JSON.stringify(v ?? JSONCOLS[k]) : (k === 'borrado' ? (v ? '1' : '') : (v ?? ''));
  }
  return f;
}

async function encolar(tabla, obj) {
  await idbPut(tabla, obj);
  await idbPut('cola', { clave: tabla + ':' + obj.id, tabla, id: obj.id, rev: rid() });
  S.cola = (await idbAll('cola')).length;
  pintarEstado();
  sincronizar();
}

async function subirFotosPendientes() {
  const pend = (await idbAll('fotos')).filter(f => f.pendiente);
  for (const f of pend) {
    const b64 = f.dataUrl.split(',')[1];
    const { fileId } = await api('subirFoto', { b64, mime: 'image/jpeg', nombre: f.nombre });
    await idbPut('fotos', { id: fileId, dataUrl: f.dataUrl });
    await idbDel('fotos', f.id);
    for (const e of S.entradas.values()) {
      const i = (e.fotos || []).indexOf(f.id);
      if (i >= 0) { e.fotos[i] = fileId; await idbPut('entradas', e); await idbPut('cola', { clave: 'entradas:' + e.id, tabla: 'entradas', id: e.id }); }
    }
  }
}

async function completarLugares() {
  for (const e of S.entradas.values()) {
    if (e.lat && !e.lugar && !e.borrado) {
      const n = await nombreLugar(e.lat, e.lon);
      if (n) { e.lugar = n; await idbPut('entradas', e); await idbPut('cola', { clave: 'entradas:' + e.id, tabla: 'entradas', id: e.id }); }
    }
  }
}

let otraVez = false;
async function sincronizar() {
  if (!cfg.u) { pintarEstado(); return; }
  if (S.sincronizando) { otraVez = true; return; }
  if (!navigator.onLine) { pintarEstado(); return; }
  S.sincronizando = true; pintarEstado();
  try {
    await subirFotosPendientes();
    await completarLugares();
    const cola = await idbAll('cola');
    if (cola.length) {
      const cuerpo = { entradas: [], notas: [], items: [] };
      for (const c of cola) {
        const o = await idbGet(c.tabla, c.id);
        if (!o) continue;
        if (c.tabla === 'items') { const {_sync, ...it} = o; cuerpo.items.push(it); }
        else cuerpo[c.tabla].push(haciaServidor(o, o._textoNuevo || !o.sync));
      }
      const r = await api('guardar', cuerpo);
      for (const g of r.guardadas) {
        const tabla = g.tabla === 'Entradas' ? 'entradas' : g.tabla === 'Notas' ? 'notas' : 'items';
        const o = await idbGet(tabla, g.id);
        const c = cola.find(x => x.clave === tabla + ':' + g.id);
        const ya = c && await idbGet('cola', c.clave);
        if (ya && ya.rev !== c.rev) continue; // se ha vuelto a cambiar mientras subía: sigue pendiente
        if (o) { o.sync = g.sync; delete o._textoNuevo; await idbPut(tabla, o); S[tabla].set(o.id, o); }
        if (c) await idbDel('cola', c.clave);
      }
    }
    const desde = await meta('ultimaSync') || '';
    const r = await api('pull', { desde });
    const pendientes = new Set((await idbAll('cola')).map(c => c.clave));
    for (const [tablaS, tabla] of [['Entradas','entradas'], ['Notas','notas']]) {
      for (const f of r[tablaS] || []) {
        if (pendientes.has(tabla + ':' + f.id)) continue;
        const o = desdeServidor(f);
        await idbPut(tabla, o); S[tabla].set(o.id, o);
      }
    }
    for (const it of r.Items || []) {
      if (pendientes.has('items:' + it.id)) continue;
      await idbPut('items', it); if (it.borrado) S.items.delete(it.id); else S.items.set(it.id, it);
    }
    await meta('ultimaSync', r.ahora);
    S.error = '';
    if (r.Entradas?.length || r.Notas?.length || r.Items?.length) refrescar();
  } catch (err) {
    S.error = err.message === 'sin emparejar' ? '' : (err.message || 'error');
  } finally {
    S.sincronizando = false;
    S.cola = (await idbAll('cola')).length;
    pintarEstado();
    if (otraVez) { otraVez = false; setTimeout(sincronizar, 300); }
  }
}

function pintarEstado() {
  const e = $('#estado');
  let t = '', mal = false;
  if (!cfg.u) { t = 'Sin emparejar'; mal = true; }
  else if (S.sincronizando) t = 'Sincronizando…';
  else if (!navigator.onLine) t = S.cola ? `Sin conexión · ${S.cola} por subir` : 'Sin conexión';
  else if (S.error) { t = S.cola ? `${S.cola} por subir` : 'Error al sincronizar'; mal = true; }
  else if (S.cola) t = `${S.cola} por subir`;
  else t = '✓ Guardado';
  e.textContent = t; e.classList.toggle('mal', mal);
}
$('#estado').addEventListener('click', () => aviso(S.error ? 'Error: ' + S.error : $('#estado').textContent));

/* ---------- lugar ---------- */
async function nombreLugar(lat, lon) {
  if (!navigator.onLine) return '';
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&accept-language=es&lat=${lat}&lon=${lon}`);
    if (!r.ok) return '';
    const j = await r.json(), a = j.address || {};
    const zona = a.neighbourhood || a.suburb || a.quarter || a.hamlet || a.village || '';
    const ciudad = a.city || a.town || a.village || a.municipality || a.county || '';
    const partes = [...new Set([zona, ciudad].filter(Boolean))];
    return partes.join(', ') || (j.display_name || '').split(',').slice(0, 2).join(',').trim();
  } catch { return ''; }
}
function pedirUbicacion() {
  return new Promise(ok => {
    if (!navigator.geolocation) return ok(null);
    navigator.geolocation.getCurrentPosition(
      p => ok({ lat: +p.coords.latitude.toFixed(5), lon: +p.coords.longitude.toFixed(5) }),
      () => ok(null), { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 });
  });
}

/* ---------- etiquetas ---------- */
function etiquetasUsadas() {
  const c = new Map();
  for (const o of [...vivas(), ...[...S.notas.values()].filter(n => !n.borrado)])
    for (const t of o.etiquetas || []) c.set(t, (c.get(t) || 0) + 1);
  return [...c.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(x => x[0]);
}
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Componente de etiquetas: devuelve {html, montar(raiz), valor()} */
function campoEtiquetas(iniciales) {
  let lista = [...(iniciales || [])];
  const id = 'et' + rid();
  const html = `<label for="${id}">Etiquetas</label><div class="etq"><div class="chips" data-lista></div>
    <input id="${id}" type="text" autocomplete="off" autocapitalize="off" placeholder="Añadir una etiqueta…" enterkeyhint="done"><div class="sug" data-sug></div></div>`;
  let raiz;
  const pintar = () => {
    $('[data-lista]', raiz).innerHTML = lista.map((t, i) => `<button type="button" class="chip on" data-i="${i}">${esc(t)} <span class="x" aria-label="Quitar">×</span></button>`).join('');
    const q = norm($('input', raiz).value.trim());
    const sug = etiquetasUsadas().filter(t => !lista.includes(t) && (!q || norm(t).includes(q))).slice(0, 10);
    $('[data-sug]', raiz).innerHTML = sug.map(t => `<button type="button" class="chip" data-t="${esc(t)}">${esc(t)}</button>`).join('');
  };
  const anadir = t => { t = t.trim().replace(/,$/, '').trim(); if (t && !lista.includes(t)) lista.push(t); $('input', raiz).value = ''; pintar(); };
  return {
    html,
    montar(r) {
      raiz = r.closest('.etq')?.parentElement || r;
      const inp = $('input', raiz);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); anadir(inp.value); } });
      inp.addEventListener('input', () => { if (inp.value.endsWith(',')) anadir(inp.value); else pintar(); });
      // Que tocar una sugerencia no quite el foco del campo (si no, se añadiría lo escrito a medias)
      raiz.addEventListener('pointerdown', e => { if (e.target.closest('[data-t],[data-i]')) e.preventDefault(); });
      raiz.addEventListener('click', e => {
        const b = e.target.closest('[data-i]'); if (b) { lista.splice(+b.dataset.i, 1); pintar(); return; }
        const s = e.target.closest('[data-t]'); if (s) { anadir(s.dataset.t); inp.focus(); }
      });
      pintar();
    },
    lista: () => [...lista],
    valor: () => { const v = $('input', raiz).value.trim(); if (v) anadir(v); return [...lista]; },
  };
}

/* ---------- escalas 0-10 ---------- */
function escalaHTML(k, nombre, valor, {izq = '', der = '', anclas = null, ayuda = ''} = {}) {
  const set = valor !== '' && valor !== undefined && valor !== null;
  return `<div class="escala${set ? '' : ' sin'}" data-esc="${esc(k)}">
    <div class="cab"><span>${esc(nombre)}</span><b>${set ? esc(valor) : '–'}</b></div>
    ${ayuda ? `<div class="mute peq">${esc(ayuda)}</div>` : ''}
    <input type="range" min="0" max="10" step="1" value="${set ? valor : 5}" aria-label="${esc(nombre)}">
    ${izq || der ? `<div class="polos"><span>0 · ${esc(izq)}</span><span>${esc(der)} · 10</span></div>` : ''}
    ${anclas ? `<div class="def">${set ? esc(anclas[valor] || '') : ''}</div>` : ''}
    <button type="button" class="borrar-v"${set ? '' : ' hidden'}>Dejar sin responder</button></div>`;
}
function montarEscalas(raiz, valores, anclasDe = () => null) {
  const pinta = (box) => {
    const k = box.dataset.esc, v = valores[k], set = v !== undefined && v !== '';
    box.classList.toggle('sin', !set);
    $('.cab b', box).textContent = set ? v : '–';
    $('.borrar-v', box).hidden = !set;
    const d = $('.def', box); if (d) d.textContent = set ? (anclasDe(k)?.[v] || '') : '';
  };
  raiz.addEventListener('input', e => { if (e.target.type !== 'range') return; const box = e.target.closest('[data-esc]'); valores[box.dataset.esc] = String(e.target.value); pinta(box); });
  raiz.addEventListener('pointerdown', e => { if (e.target.type !== 'range') return; const box = e.target.closest('[data-esc]'); if (valores[box.dataset.esc] === undefined || valores[box.dataset.esc] === '') { valores[box.dataset.esc] = String(e.target.value); pinta(box); } });
  raiz.addEventListener('click', e => { const b = e.target.closest('.borrar-v'); if (!b) return; const box = b.closest('[data-esc]'); valores[box.dataset.esc] = ''; $('input', box).value = 5; pinta(box); });
}

/* ---------- fotos ---------- */
function comprimir(file) {
  return new Promise((ok, ko) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const max = 1600, s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error('imagen')); };
    img.src = url;
  });
}
async function fotoSrc(id) {
  const c = await idbGet('fotos', id);
  if (c) return c.dataUrl;
  if (id.startsWith('local:')) return '';
  try { const r = await api('foto', { fileId: id }); const dataUrl = `data:${r.mime};base64,${r.b64}`; await idbPut('fotos', { id, dataUrl }); return dataUrl; }
  catch { return ''; }
}
function cargarFotos(raiz) {
  $$('img[data-foto]', raiz).forEach(async img => { const s = await fotoSrc(img.dataset.foto); if (s) img.src = s; else img.alt = 'Foto no disponible sin conexión'; });
}

/* ---------- texto copiable ---------- */
function comoTexto(e) {
  const l = [tituloFecha(e.fecha)];
  if (e.tipo !== 'normal') l.push(TIPOS[e.tipo] || e.tipo);
  if (e.tipo === 'experimento') {
    const d = e.datos || {};
    l.push('', 'Predicción: ' + (d.prediccion || ''), 'Confianza: ' + (d.confianza ?? '') + '/100');
    l.push('', 'Después (hechos): ' + (d.hechos ? d.hechos : '(pendiente)'));
  }
  if (e.tipo === 'test') {
    l.push('');
    for (const a of Object.values(e.datos?.respuestas || {})) l.push(a.name + ': ' + a.value + (a.type === 'scale' ? '/10' : ''));
  }
  if (e.texto) l.push('', e.texto);
  const r = regDia(e.fecha), nums = MEDIDAS.filter(m => hay(r[m.k])).map(m => m.n + ' ' + r[m.k] + (m.esc ? '/10' : ' h'));
  if (nums.length) l.push('', nums.join(' · '));
  if ((e.etiquetas || []).length) l.push('Etiquetas: ' + e.etiquetas.join(', '));
  if (e.lugar) l.push('Lugar: ' + e.lugar);
  return l.join('\n');
}

/* ---------- router ---------- */
const vista = () => $('#vista');
function ruta() { const h = location.hash.replace(/^#\/?/, ''); const [p, q] = h.split('?'); return { partes: p.split('/').filter(Boolean), q: new URLSearchParams(q || '') }; }
let renderActual = null;
function refrescar() { if (renderActual && !document.querySelector('[data-editando]')) renderActual(); }
function poner(titulo, html, {atras = false, tab = '', hoja = false} = {}) {
  document.body.classList.toggle('escribiendo', hoja);
  $('#acciones').hidden = !hoja;
  $('#titulo').textContent = titulo;
  $('#atras').hidden = !atras;
  $$('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.t === tab));
  vista().innerHTML = html;
}
let alSalir = null; // lo que haya que guardar antes de cambiar de pantalla
function navegar() {
  if (alSalir) { const f = alSalir; alSalir = null; f(); }
  const { partes, q } = ruta();
  const [a, b] = partes;
  window.scrollTo(0, 0);
  const r = !a ? () => vInicio()
    : a === 'escribir' ? () => vEditor(q.get('tipo') || 'normal', b, q.get('fecha'))
    : a === 'entrada' ? () => vEntrada(b)
    : a === 'historial' ? () => vHistorial(q)
    : a === 'calendario' ? () => vCalendario(b)
    : a === 'dia' ? () => vDia(b)
    : a === 'notas' ? () => vNotas()
    : a === 'nota' ? () => vNota(b)
    : a === 'graficas' ? () => vGraficas()
    : a === 'ajustes' ? () => vAjustes()
    : a === 'items' ? () => vItems()
    : a === 'medidas' ? () => vMedidas()
    : () => vInicio();
  renderActual = r; r();
}

/* ---------- vistas ---------- */
function filaEntrada(e, q) {
  let resumen = e.texto || '';
  if (e.tipo === 'experimento') resumen = e.datos?.prediccion || '';
  if (e.tipo === 'test' && !resumen) resumen = Object.values(e.datos?.respuestas || {}).find(a => a.type === 'text')?.value || '';
  if (q) {
    const i = norm(resumen).indexOf(norm(q).split(/\s+/)[0]);
    if (i > 60) resumen = '…' + resumen.slice(i - 40);
  }
  resumen = resumen.replace(/\s+/g, ' ').trim().slice(0, 500);
  const abierto = e.tipo === 'experimento' && e.estado === 'abierto';
  return `<a class="card ent" href="#/entrada/${esc(e.id)}"><div class="t"><b>${esc(tituloFecha(e.fecha))}</b>
    ${e.tipo !== 'normal' ? `<span class="tipo${abierto ? ' abierto' : ''}">${esc(TIPOS[e.tipo])}${abierto ? ' · abierto' : ''}</span>` : ''}</div>
    ${resumen && V.previa !== '0' ? `<p>${esc(resumen)}</p>` : ''}
    ${(e.etiquetas || []).length ? `<div class="chips">${e.etiquetas.map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>` : ''}</a>`;
}

function vInicio() {
  const hoy = diaDiario();
  const todas = ordenadas();
  const abiertos = todas.filter(e => e.tipo === 'experimento' && e.estado === 'abierto');
  const md = hoy.slice(5);
  const haceAnios = todas.filter(e => e.fecha.slice(5) === md && e.fecha.slice(0, 4) < hoy.slice(0, 4));
  const hoyYa = todas.filter(e => e.fecha === hoy);
  poner('Diario', `
    <button class="prim grande" id="nueva">Escribir · ${esc(tituloFecha(hoy))}</button>
    <div class="plantillas">
      <button data-tipo="test"><b>Test de interacciones</b><span class="mute peq">Una interacción del día</span></button>
      <button data-tipo="experimento"><b>Experimento</b><span class="mute peq">Predicción antes, hechos después</span></button>
    </div>
    ${hoyYa.length ? `<h2>Hoy</h2>${hoyYa.map(e => filaEntrada(e)).join('')}` : ''}
    ${abiertos.length ? `<h2>Experimentos abiertos</h2>${abiertos.map(e => filaEntrada(e)).join('')}` : ''}
    ${haceAnios.length ? haceAnios.map(e => { const n = +hoy.slice(0, 4) - +e.fecha.slice(0, 4); return `<h2>Hace ${n === 1 ? 'un año' : n + ' años'}</h2>${filaEntrada(e)}`; }).join('') : ''}
    <h2>Últimas</h2>
    ${todas.filter(e => e.fecha !== hoy).slice(0, 5).map(e => filaEntrada(e)).join('') || '<p class="vacio">Aún no hay entradas.</p>'}
  `, { tab: 'inicio' });
  $('#nueva').onclick = () => location.hash = '#/escribir?tipo=normal';
  $$('[data-tipo]').forEach(b => b.onclick = () => location.hash = '#/escribir?tipo=' + b.dataset.tipo);
}

/* ---- Editor de entradas ---- */
const fijarAltoCabecera = () => document.documentElement.style.setProperty('--hh', ($('#top')?.offsetHeight || 58) + 'px');
addEventListener('resize', fijarAltoCabecera); addEventListener('load', fijarAltoCabecera);
/* ---------- hoja en blanco: la pantalla baja sola al escribir ---------- */
function yDelCursor(ta) {
  const cs = getComputedStyle(ta), d = document.createElement('div');
  for (const p of ['fontFamily','fontSize','fontWeight','fontStyle','lineHeight','letterSpacing','wordSpacing','textIndent','tabSize','paddingTop','paddingRight','paddingBottom','paddingLeft','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','boxSizing']) d.style[p] = cs[p];
  d.style.position = 'absolute'; d.style.visibility = 'hidden'; d.style.left = '-9999px'; d.style.top = '0';
  d.style.whiteSpace = 'pre-wrap'; d.style.overflowWrap = 'break-word'; d.style.width = ta.getBoundingClientRect().width + 'px';
  d.textContent = ta.value.slice(0, ta.selectionStart);
  const m = document.createElement('span'); m.textContent = '\u200b'; d.appendChild(m);
  document.body.appendChild(d);
  const y = m.offsetTop, h = m.offsetHeight || parseFloat(cs.lineHeight) || 24;
  d.remove();
  return { y, h };
}
let seguirT = 0;
function seguirCursor(ta) {
  cancelAnimationFrame(seguirT);
  seguirT = requestAnimationFrame(() => {
    if (document.activeElement !== ta) return;
    const vv = window.visualViewport, vt = vv ? vv.offsetTop : 0, vh = vv ? vv.height : window.innerHeight;
    const topLibre = vt + ($('#top')?.offsetHeight || 0) + ($('.cabecera')?.offsetHeight || 0);
    const { y, h } = yDelCursor(ta);
    const linea = ta.getBoundingClientRect().top + y;       // posición en pantalla de la línea del cursor
    const alto = vt + vh - topLibre;
    const rel = linea + h - topLibre;
    if (rel > alto * 0.55) window.scrollBy(0, rel - alto * 0.45);
    else if (linea < topLibre + 8) window.scrollBy(0, linea - topLibre - alto * 0.3);
  });
}
function ligarSeguimiento(ta) {
  ['keyup', 'click', 'focus'].forEach(ev => ta.addEventListener(ev, () => seguirCursor(ta)));
  window.visualViewport?.addEventListener('resize', () => seguirCursor(ta));
}

/** Deshacer y rehacer del texto. Cada borrado grande o pausa al escribir es un paso */
function montarHistorial(txt) {
  const h = [{ v: txt.value, a: txt.value.length, b: txt.value.length }];
  let i = 0, t = 0, clase = '', propio = false;
  const bot = () => { $('#btnAtras').disabled = i === 0; $('#btnAdelante').disabled = i === h.length - 1; };
  txt.addEventListener('input', () => {
    if (propio) return;
    const v = txt.value; if (v === h[i].v) return;
    const dif = v.length - h[i].v.length, c = dif < 0 ? 'borra' : 'escribe', ahora = Date.now();
    const paso = { v, a: txt.selectionStart, b: txt.selectionEnd };
    const junta = i > 0 && i === h.length - 1 && c === clase && ahora - t < 1000 && Math.abs(dif) < 20 && Math.abs(v.length - h[i - 1].v.length) < 40;
    h.length = i + 1;
    if (junta) h[i] = paso; else { h.push(paso); i++; if (h.length > 300) { h.shift(); i--; } }
    clase = c; t = ahora; bot();
  });
  const ir = n => {
    if (i + n < 0 || i + n >= h.length) return;
    i += n; clase = ''; propio = true;
    txt.value = h[i].v; txt.focus({ preventScroll: true }); txt.setSelectionRange(h[i].a, h[i].b);
    txt.dispatchEvent(new Event('input', { bubbles: true })); propio = false; bot();
  };
  // Sin quitar el foco al texto, para que no se cierre el teclado
  for (const [id, n] of [['#btnAtras', -1], ['#btnAdelante', 1]]) { $(id).onpointerdown = $(id).onmousedown = ev => ev.preventDefault(); $(id).onclick = () => ir(n); }
  bot();
}

function montarHoja(form, txt) {
  montarHistorial(txt);
  const cont = $('#nPal'), contar = () => { cont.textContent = nPal(palabras(txt.value)); };
  txt.addEventListener('input', contar); contar();
  const panel = $('#panel');
  $('#btnGuardar').onclick = () => form.requestSubmit();
  $('#btnInfo').onclick = () => { panel.hidden = !panel.hidden; $('#btnInfo').setAttribute('aria-expanded', !panel.hidden); if (!panel.hidden) document.activeElement?.blur(); };
  $('#btnInfo').setAttribute('aria-expanded', 'false');
  $('#cerrarPanel').onclick = () => $('#btnInfo').click();
  const alto = () => {
    if (!txt.isConnected) { removeEventListener('resize', alto); return; }
    const y = scrollY, libre = innerHeight - $('#top').offsetHeight - $('#et').offsetHeight;
    txt.style.height = 'auto'; txt.style.height = Math.max(txt.scrollHeight, libre) + 'px';
    if (scrollY !== y) scrollTo(0, y);
  };
  addEventListener('resize', alto); alto();
  txt.addEventListener('input', () => { alto(); seguirCursor(txt); });
  ligarSeguimiento(txt);
  return alto;
}

async function vEditor(tipo, id, fechaPedida) {
  const existente = id ? S.entradas.get(id) : null;
  if (id && !existente) { poner('Entrada', '<p class="vacio">No encuentro esta entrada.</p>', {atras:true}); return; }
  if (existente) tipo = existente.tipo;
  const claveBorrador = 'borrador:' + (existente ? existente.id : 'nueva:' + tipo + (fechaPedida ? ':' + fechaPedida : ''));
  let borrador = null;
  try { borrador = JSON.parse(localStorage.getItem(claveBorrador) || 'null'); } catch {}
  if (borrador && !existente) { // un borrador sin nada escrito no se recupera
    const c = borrador.campos || {}, d = c.datos || {};
    if (!(c.texto || '').trim() && !c.fotos?.length && !c.etiquetas?.length && !d.prediccion && !d.hechos && !Object.keys(d.respuestas || {}).length && !Object.keys(c._dia || {}).length) borrador = null;
  }
  const base = existente ? structuredClone(existente) : {
    id: borrador?.id || rid(), tipo, fecha: fechaPedida || diaDiario(), estado: tipo === 'experimento' ? 'abierto' : '', texto: '', etiquetas: [], lugar: '', lat: '', lon: '',
    fotos: [], animo: '', satisfaccion: '', sueno: '', trabajo: '', clase: '', datos: tipo === 'test' ? { respuestas: {} } : {},
    creado: '', escrita_el: '', editado: '', origen: 'app', borrado: false,
  };
  const e = borrador && borrador.id === base.id ? { ...base, ...borrador.campos } : base;
  const textoOriginal = existente ? (existente.texto || '') : '';
  const resp = e.tipo === 'test' ? structuredClone(e.datos?.respuestas || {}) : {};
  const valsTest = Object.fromEntries(Object.entries(resp).filter(([, a]) => a.type === 'scale').map(([k, a]) => [k, String(a.value)]));
  const items = [...S.items.values()].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const itemsVisibles = items.filter(it => it.active !== false || resp[it.id]);
  const et = campoEtiquetas(e.etiquetas);

  const bloqueTest = () => itemsVisibles.length ? itemsVisibles.map(it => {
    if (it.type === 'scale') return `<div class="card">${escalaHTML(it.id, it.name || 'Sin nombre', valsTest[it.id], {izq: it.left, der: it.right, anclas: it.anchors || {}, ayuda: it.hint})}</div>`;
    if (it.type === 'choice') { const ops = String(it.options || '').split(',').map(s => s.trim()).filter(Boolean); return `<div class="card"><b>${esc(it.name)}</b><div class="chips" data-choice="${esc(it.id)}">${ops.map(o => `<button type="button" class="chip" aria-pressed="${resp[it.id]?.value === o}" data-op="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`; }
    return `<div class="card"><label for="ti-${esc(it.id)}" style="margin-top:0"><b style="color:var(--ink);font-size:16px">${esc(it.name)}</b>${it.hint ? ' · ' + esc(it.hint) : ''}</label><textarea id="ti-${esc(it.id)}" data-ti="${esc(it.id)}" rows="2">${esc(resp[it.id]?.value || '')}</textarea></div>`;
  }).join('') : '<p class="mute">No hay ítems activos. Créalos en Ajustes › Ítems del test.</p>';

  const d = e.datos || {};
  const hoja = tipo === 'normal';
  const extras = `<label>Fotos</label><div id="fotos"></div>
      <label class="fila" style="margin-top:6px"><button type="button" id="addFoto">＋ Añadir foto</button></label>
      <input type="file" id="fileFoto" accept="image/*" multiple hidden>
      <label>Registro del día</label><div id="registro"></div>`;
  const avisoBorrador = `${borrador && borrador.id === base.id ? '<p class="mute peq">Borrador recuperado. <button type="button" id="descartar">Descartar borrador</button></p>' : ''}`;
  poner(existente ? 'Editar' : (hoja ? 'Nueva entrada' : TIPOS[tipo]), hoja ? `<form data-editando class="fhoja" autocomplete="off">
    <textarea id="txt" class="hoja" aria-label="Texto"></textarea>
    <div id="et">${et.html}</div>
    <div id="panel" hidden>
      <p class="mute" id="nPal"></p>
      <label for="fecha">Fecha</label><div class="cabecera"><input type="date" id="fecha" value="${esc(e.fecha)}"><span class="mute peq" id="letra"></span></div>
      <label>Ubicación</label><div class="lugar" id="lugar"></div>
      ${extras}
      ${avisoBorrador}
      <button type="button" class="prim" id="cerrarPanel">Volver a escribir</button>
    </div>
  </form>` : `<form data-editando autocomplete="off">
    <div class="cabecera"><input type="date" id="fecha" value="${esc(e.fecha)}" required aria-label="Fecha"><span class="mute peq" id="letra"></span><button type="submit" class="prim guardar">Guardar</button></div>
    ${tipo === 'experimento' ? `
      <label for="pred">Antes · predicción observable</label><textarea id="pred" rows="4" placeholder="Qué crees que va a pasar, de forma que se pueda comprobar">${esc(d.prediccion || '')}</textarea>
      ${escalaHTML('confianza', 'Confianza (0-100)', d.confianza ?? '', {}).replace('max="10"', 'max="100"').replace('value="5"', 'value="50"')}
      <label for="hechos">Después · solo hechos ${existente ? '' : '(puedes rellenarlo más tarde)'}</label><textarea id="hechos" rows="4" placeholder="Qué pasó, sin interpretar">${esc(d.hechos || '')}</textarea>`
    : tipo === 'test' ? `<div id="test">${bloqueTest()}</div><label for="txt">Texto (opcional)</label><textarea id="txt" style="min-height:20vh"></textarea>`
    : ''}
    <div class="lugar" id="lugar"></div>
    <div id="et">${et.html}</div>
    <details class="reg"${(e.fotos || []).length ? ' open' : ''}><summary>Foto y registro (opcional)</summary>${extras}</details>
    ${avisoBorrador}
  </form>`, { atras: true, tab: 'inicio', hoja });

  fijarAltoCabecera();
  const form = $('form', vista());
  const txt = $('#txt');
  // El texto se pone con .value (nunca con innerHTML) para que no se pierda ni un carácter
  if (txt) txt.value = borrador && borrador.id === base.id && borrador.campos.texto !== undefined ? borrador.campos.texto : (e.texto || '');
  const autoAlto = () => { if (!txt) return; txt.style.height = 'auto'; txt.style.height = Math.max(txt.scrollHeight + 2, innerHeight * .2) + 'px'; };
  if (!hoja) { autoAlto(); txt?.addEventListener('input', autoAlto); }
  et.montar($('#et input'));
  if (hoja) { montarHoja(form, txt); if (!existente) txt.focus(); }
  const reg = montarRegistro($('#registro'), e.fecha, borrador?.id === base.id ? borrador.campos._dia : {});
  if (borrador && !existente) aviso('Borrador recuperado' + (hoja ? ' · en ⓘ puedes descartarlo' : ''));
  const conf = { confianza: d.confianza ?? '' };
  if (tipo === 'experimento') {
    const box = $('[data-esc=confianza]');
    box.addEventListener('input', ev => { if (ev.target.type === 'range') { conf.confianza = ev.target.value; box.classList.remove('sin'); $('.cab b', box).textContent = ev.target.value; $('.borrar-v', box).hidden = false; } });
    box.addEventListener('pointerdown', ev => { if (ev.target.type === 'range' && conf.confianza === '') { conf.confianza = ev.target.value; box.classList.remove('sin'); $('.cab b', box).textContent = ev.target.value; $('.borrar-v', box).hidden = false; } });
    $('.borrar-v', box).onclick = () => { conf.confianza = ''; box.classList.add('sin'); $('.cab b', box).textContent = '–'; $('.borrar-v', box).hidden = true; };
  }
  if (tipo === 'test') {
    montarEscalas($('#test'), valsTest, k => S.items.get(k)?.anchors);
    $('#test').addEventListener('click', ev => {
      const b = ev.target.closest('[data-op]'); if (!b) return; const box = b.closest('[data-choice]'), k = box.dataset.choice;
      const cur = resp[k]?.value === b.dataset.op ? '' : b.dataset.op;
      if (cur) resp[k] = { ...(resp[k] || {}), value: cur }; else delete resp[k];
      $$('[data-op]', box).forEach(x => x.setAttribute('aria-pressed', x.dataset.op === cur));
    });
  }
  const pintarLetra = () => { const v = $('#fecha').value; $('#letra').textContent = v ? fechaLarga(v) : ''; $('#titulo').textContent = (existente && !hoja ? 'Editar · ' : '') + tituloFecha(v); };
  $('#fecha').addEventListener('input', () => { pintarLetra(); if ($('#fecha').value) reg.fecha($('#fecha').value); }); pintarLetra();

  // Lugar: solo se pide en entradas nuevas
  const lugar = { nombre: e.lugar, lat: e.lat, lon: e.lon };
  const pintarLugar = (estado) => {
    $('#lugar').innerHTML = lugar.lat
      ? `📍 <span>${esc(lugar.nombre || `${lugar.lat}, ${lugar.lon}`)}</span> <button type="button" id="quitarLugar">Quitar</button>`
      : estado === 'buscando' ? '📍 Buscando ubicación…' : `📍 Sin ubicación <button type="button" id="ponerLugar">Añadir</button>`;
    $('#quitarLugar') && ($('#quitarLugar').onclick = () => { lugar.nombre = ''; lugar.lat = ''; lugar.lon = ''; pintarLugar(); });
    $('#ponerLugar') && ($('#ponerLugar').onclick = buscarLugar);
  };
  const buscarLugar = async () => {
    pintarLugar('buscando');
    const p = await pedirUbicacion();
    if (p) { lugar.lat = p.lat; lugar.lon = p.lon; pintarLugar(); lugar.nombre = await nombreLugar(p.lat, p.lon); }
    pintarLugar();
  };
  if (!existente && !lugar.lat && V.ubic) buscarLugar(); else pintarLugar();

  // Fotos
  const fotos = [...(e.fotos || [])];
  const pintarFotos = () => {
    $('#fotos').innerHTML = fotos.map((f, i) => `<div><img class="foto" data-foto="${esc(f)}" alt="Foto ${i + 1}"><button type="button" class="borrar-v" data-qf="${i}">Quitar foto</button></div>`).join('');
    cargarFotos($('#fotos'));
  };
  pintarFotos();
  $('#fotos').addEventListener('click', ev => { const b = ev.target.closest('[data-qf]'); if (b) { fotos.splice(+b.dataset.qf, 1); pintarFotos(); } });
  $('#addFoto').onclick = () => $('#fileFoto').click();
  $('#fileFoto').onchange = async ev => {
    const fs = [...ev.target.files]; ev.target.value = ''; let mal = 0;
    for (const [i, f] of fs.entries()) {
      if (fs.length > 1) aviso(`Añadiendo foto ${i + 1} de ${fs.length}…`);
      try { const dataUrl = await comprimir(f); const lid = 'local:' + rid(); await idbPut('fotos', { id: lid, dataUrl, pendiente: true, nombre: `diario-${base.id}-${fotos.length + 1}.jpg` }); fotos.push(lid); }
      catch { mal++; }
    }
    if (!form.isConnected) return;
    pintarFotos(); guardarBorrador();
    if (mal) aviso(mal === 1 ? 'Una foto no se pudo leer' : mal + ' fotos no se pudieron leer');
  };

  // Recogida de campos
  const recoger = (final) => {
    const c = { fecha: $('#fecha').value, etiquetas: final ? et.valor() : et.lista(), fotos: [...fotos], lugar: lugar.nombre || '', lat: lugar.lat || '', lon: lugar.lon || '' };
    if (txt) c.texto = txt.value;
    if (tipo === 'experimento') {
      c.datos = { ...(e.datos || {}), prediccion: $('#pred').value, confianza: conf.confianza, hechos: $('#hechos').value };
      if (c.datos.hechos.trim() && !(e.datos || {}).hechos) c.datos.hechos_el = new Date().toISOString();
      c.estado = c.datos.hechos.trim() ? 'cerrado' : 'abierto';
    }
    if (tipo === 'test') {
      const r = {};
      for (const it of itemsVisibles) {
        let v;
        if (it.type === 'scale') v = valsTest[it.id];
        else if (it.type === 'choice') v = resp[it.id]?.value;
        else v = $(`[data-ti="${CSS.escape(it.id)}"]`)?.value;
        if (v === undefined || v === '' ) continue;
        r[it.id] = { name: it.name, type: it.type, left: it.left || '', right: it.right || '', value: it.type === 'scale' ? +v : v,
          ...(it.type === 'scale' && it.anchors?.[v] ? { anchor: it.anchors[v] } : {}) };
      }
      c.datos = { respuestas: r };
    }
    return c;
  };

  // Borrador continuo: si se cierra la app, no se pierde nada
  let bt = 0;
  const yaBorrador = () => { clearTimeout(bt); bt = 0; if (!form.isConnected) return; try { localStorage.setItem(claveBorrador, JSON.stringify({ id: base.id, campos: { ...recoger(), _dia: reg.cambios() } })); } catch {} };
  const guardarBorrador = () => { clearTimeout(bt); bt = setTimeout(yaBorrador, 400); };
  alSalir = () => { if (bt) yaBorrador(); };
  form.addEventListener('input', guardarBorrador);
  form.addEventListener('click', guardarBorrador);
  $('#descartar') && ($('#descartar').onclick = ev => { ev.stopPropagation(); clearTimeout(bt); alSalir = null; localStorage.removeItem(claveBorrador); navegar(); });

  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const c = recoger(true), cambiosDia = reg.cambios();
    if (!c.fecha) { aviso('Falta la fecha'); return; }
    const ahora = new Date().toISOString();
    const obj = { ...e, ...c }; delete obj._dia;
    obj._textoNuevo = !!existente?._textoNuevo;
    if (txt) {
      // Si el usuario no ha tocado el texto, se conserva el original exacto (con sus saltos de línea)
      const igual = existente && c.texto === textoOriginal.replace(/\r\n?/g, '\n');
      if (igual) obj.texto = textoOriginal; else if (existente) obj._textoNuevo = true;
    } else if (!existente) obj.texto = '';
    if (!existente) { obj.creado = ahora; obj.escrita_el = ahora; }
    obj.editado = ahora;
    if (!existente && !obj.texto?.trim() && tipo === 'normal' && !obj.fotos.length) {
      if (!Object.keys(cambiosDia).length) { aviso('La entrada está vacía'); return; }
      clearTimeout(bt); alSalir = null; await guardarDia(c.fecha, cambiosDia); localStorage.removeItem(claveBorrador); aviso('Registro del día guardado'); location.replace('#/dia/' + c.fecha); return;
    }
    clearTimeout(bt); alSalir = null;
    await guardarDia(c.fecha, cambiosDia);
    S.entradas.set(obj.id, obj);
    await encolar('entradas', obj);
    localStorage.removeItem(claveBorrador);
    aviso('Guardada');
    location.replace('#/entrada/' + obj.id);
  });
}

/* ---- Lectura de una entrada ---- */
function vEntrada(id) {
  const e = S.entradas.get(id);
  if (!e || e.borrado) { poner('Entrada', '<p class="vacio">No encuentro esta entrada.</p>', {atras:true}); return; }
  const d = e.datos || {};
  poner(tituloFecha(e.fecha), `
    <div class="meta"><span>${esc(fechaLarga(e.fecha))}</span>${e.tipo !== 'normal' ? `<span class="tipo">${esc(TIPOS[e.tipo])}${e.estado === 'abierto' ? ' · abierto' : ''}</span>` : ''}
      ${palabrasDe(e) ? `<span>${nPal(palabrasDe(e))}</span>` : ''}
      ${e.lugar || e.lat ? `<span>📍 ${esc(e.lugar || e.lat + ', ' + e.lon)}</span>` : ''}
      ${e.escrita_el ? `<span>Escrita el ${esc(fechaHora(e.escrita_el))}</span>` : ''}
      ${e.editado && e.editado !== e.creado && e.origen === 'app' ? `<span>Editada el ${esc(fechaHora(e.editado))}</span>` : ''}</div>
    ${e.tipo === 'experimento' ? `<div class="card"><label style="margin-top:0">Antes · predicción</label><p class="texto" id="pPred"></p>
        <label>Confianza</label><b>${esc(d.confianza ?? '–')}</b>/100
        <label>Después · hechos</label>${d.hechos ? '<p class="texto" id="pHechos"></p>' : `<p class="abierto">Abierto. <a href="#/escribir/${esc(e.id)}">Rellenar el después</a></p>`}</div>` : ''}
    ${e.tipo === 'test' ? `<div class="card">${Object.values(d.respuestas || {}).map(a => a.type === 'scale'
        ? `<div class="barra"><span>${esc(a.name)}</span><i><em style="width:${Math.max(0, Math.min(10, +a.value)) * 10}%"></em></i><b>${esc(a.value)}</b></div>`
        : `<p class="peq"><span class="mute">${esc(a.name)}:</span> ${esc(a.value)}</p>`).join('') || '<p class="mute">Sin respuestas</p>'}</div>` : ''}
    ${e.texto ? '<div class="card"><p class="texto" id="pTexto"></p></div>' : ''}
    ${(e.fotos || []).map((f, i) => `<img class="foto" data-foto="${esc(f)}" alt="Foto ${i + 1}">`).join('')}
    ${numerosHTML(regDia(e.fecha))}
    <p class="peq"><a href="#/dia/${esc(e.fecha)}">Registro del día</a></p>
    ${(e.etiquetas || []).length ? `<div class="chips" style="margin:12px 0">${e.etiquetas.map(t => `<a class="chip" href="#/historial?etiqueta=${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}</div>` : ''}
    <div class="fila" style="margin-top:16px"><button id="editar">Editar</button><button id="copiar">Copiar texto</button><button id="borrar" class="peligro">Borrar</button></div>
  `, { atras: true, tab: 'historial' });
  // textContent: se muestra exactamente lo guardado
  if ($('#pTexto')) $('#pTexto').textContent = e.texto;
  if ($('#pPred')) $('#pPred').textContent = d.prediccion || '';
  if ($('#pHechos')) $('#pHechos').textContent = d.hechos || '';
  cargarFotos(vista());
  $('#editar').onclick = () => location.hash = '#/escribir/' + e.id;
  $('#copiar').onclick = async () => { try { await navigator.clipboard.writeText(comoTexto(e)); aviso('Copiada'); } catch { aviso('No se pudo copiar'); } };
  $('#borrar').onclick = async ev => {
    const b = ev.currentTarget;
    if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro? Toca otra vez'; setTimeout(() => { if (b.isConnected) { delete b.dataset.seguro; b.textContent = 'Borrar'; } }, 4000); return; }
    e.borrado = true; e.editado = new Date().toISOString(); await encolar('entradas', e); aviso('Borrada (se conserva en la hoja)'); history.back();
  };
}

/* ---- Historial ---- */
function vHistorial(q) {
  const estado = { q: q.get('q') || '', et: q.get('etiqueta') || '', tipo: q.get('tipo') || '', limite: 60 };
  const tags = etiquetasUsadas();
  poner('Historial', `
    <input type="search" id="buscar" placeholder="Buscar en el diario" value="${esc(estado.q)}" aria-label="Buscar">
    <div class="chips" id="tipos" style="margin-top:8px">${[['', 'Todas'], ['normal', 'Entradas'], ['test', 'Tests'], ['experimento', 'Experimentos'], ['abierto', 'Abiertos']].map(([k, n]) => `<button class="chip" data-k="${k}" aria-pressed="${estado.tipo === k}">${n}</button>`).join('')}</div>
    <div class="chips" id="tags" style="margin-top:6px;max-height:84px;overflow:auto">${tags.map(t => `<button class="chip" data-t="${esc(t)}" aria-pressed="${estado.et === t}">${esc(t)}</button>`).join('')}</div>
    <p class="mute peq" id="cuenta"></p><div id="lista"></div>`, { tab: 'historial' });
  const pintar = () => {
    const palabras = norm(estado.q).split(/\s+/).filter(Boolean);
    const res = ordenadas().filter(e => {
      if (estado.et && !(e.etiquetas || []).includes(estado.et)) return false;
      if (estado.tipo === 'abierto') { if (!(e.tipo === 'experimento' && e.estado === 'abierto')) return false; }
      else if (estado.tipo && e.tipo !== estado.tipo) return false;
      if (!palabras.length) return true;
      const h = norm([e.texto, (e.etiquetas || []).join(' '), e.lugar, tituloFecha(e.fecha), e.datos?.prediccion, e.datos?.hechos,
        ...Object.values(e.datos?.respuestas || {}).map(a => a.type === 'text' ? a.value : '')].join(' '));
      return palabras.every(p => h.includes(p));
    });
    $('#cuenta').textContent = res.length + (res.length === 1 ? ' entrada' : ' entradas') + ' · ' + nPal(res.reduce((a, e) => a + palabrasDe(e), 0));
    let mes = '', html = '';
    for (const e of res.slice(0, estado.limite)) {
      const m = e.fecha.slice(0, 7);
      if (m !== mes) { mes = m; html += `<div class="mes">${MESES[+m.slice(5) - 1]} ${m.slice(0, 4)}</div>`; }
      html += filaEntrada(e, estado.q);
    }
    if (res.length > estado.limite) html += '<button id="mas" style="width:100%">Ver más</button>';
    $('#lista').innerHTML = html || '<p class="vacio">Nada por aquí.</p>';
    $('#mas') && ($('#mas').onclick = () => { estado.limite += 100; pintar(); });
    const p = new URLSearchParams(); if (estado.q) p.set('q', estado.q); if (estado.et) p.set('etiqueta', estado.et); if (estado.tipo) p.set('tipo', estado.tipo);
    history.replaceState(null, '', '#/historial' + (p.toString() ? '?' + p : ''));
  };
  let t; $('#buscar').addEventListener('input', ev => { clearTimeout(t); t = setTimeout(() => { estado.q = ev.target.value; estado.limite = 60; pintar(); }, 150); });
  $('#tipos').onclick = ev => { const b = ev.target.closest('[data-k]'); if (!b) return; estado.tipo = b.dataset.k; $$('#tipos .chip').forEach(x => x.setAttribute('aria-pressed', x === b)); pintar(); };
  $('#tags').onclick = ev => { const b = ev.target.closest('[data-t]'); if (!b) return; estado.et = estado.et === b.dataset.t ? '' : b.dataset.t; $$('#tags .chip').forEach(x => x.setAttribute('aria-pressed', x.dataset.t === estado.et)); pintar(); };
  pintar();
}

/* ---- Calendario ---- */
const masDias = (f, n) => { const d = fechaDe(f); d.setDate(d.getDate() + n); return iso(d); };
function vCalendario(mes) {
  const hoy = diaDiario(), m = /^\d{4}-\d{2}$/.test(mes || '') ? mes : hoy.slice(0, 7);
  const [y, mm] = m.split('-').map(Number), otro = n => iso(new Date(y, mm - 1 + n, 1)).slice(0, 7);
  const rs = registros(), con = new Set(vivas().map(e => e.fecha));
  const ops = MEDIDAS.filter(x => medidaActiva(x) || [...rs.values()].some(r => hay(r[x.k])));
  let k = sessionStorage.getItem('cal_k') || 'animo'; if (!ops.some(o => o.k === k)) k = ops[0]?.k;
  poner('Calendario', `<div class="mesnav"><button id="ant" aria-label="Mes anterior">‹</button><b>${MESES[mm - 1]} ${y}</b><button id="sig" aria-label="Mes siguiente"${m >= hoy.slice(0, 7) ? ' disabled' : ''}>›</button></div>
    ${ops.length ? `<select id="calk" aria-label="Dato que se ve en cada día">${ops.map(o => `<option value="${o.k}"${o.k === k ? ' selected' : ''}>${esc(o.n)}${o.esc ? '' : ' (h)'}</option>`).join('')}</select>` : ''}
    <div class="cal" id="cal"></div><p class="mute peq">Toca un día para registrar sus datos o ver lo que escribiste. El punto indica que hay una entrada.</p>
    ${m !== hoy.slice(0, 7) ? '<button id="hoyb">Ir a este mes</button>' : ''}`, { tab: 'calendario' });
  const pintar = () => {
    const nd = new Date(y, mm, 0).getDate(), hueco = (new Date(y, mm - 1, 1).getDay() + 6) % 7, med = MED[k];
    const max = med?.esc ? 10 : Math.max(1, ...[...rs.values()].map(r => +(r[k] || 0)));
    $('#cal').innerHTML = ['L','M','X','J','V','S','D'].map(l => `<span class="dl">${l}</span>`).join('') + '<i></i>'.repeat(hueco) + Array.from({ length: nd }, (_, i) => {
      const f = m + '-' + String(i + 1).padStart(2, '0'), v = rs.get(f)?.[k], cl = (f === hoy ? ' hoy' : '');
      const dentro = `<span>${i + 1}</span><b>${hay(v) ? esc(v) : ''}</b><em${con.has(f) ? ' class="si"' : ''}></em>`;
      return f > hoy ? `<div class="d fut">${dentro}</div>` : `<a class="d${cl}" href="#/dia/${f}" aria-label="${esc(fechaLarga(f))}${hay(v) ? ', ' + esc(med.n) + ' ' + esc(v) : ''}${con.has(f) ? ', con entrada' : ''}"${hay(v) ? ` style="--p:${Math.round(8 + Math.min(1, +v / max) * 52)}%"` : ''}>${dentro}</a>`;
    }).join('');
  };
  pintar();
  $('#ant').onclick = () => location.replace('#/calendario/' + otro(-1));
  $('#sig').onclick = () => location.replace('#/calendario/' + otro(1));
  $('#hoyb') && ($('#hoyb').onclick = () => location.replace('#/calendario'));
  $('#calk') && ($('#calk').onchange = ev => { k = ev.target.value; sessionStorage.setItem('cal_k', k); pintar(); });
}
function vDia(f) {
  const hoy = diaDiario();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f || '')) { location.replace('#/calendario'); return; }
  const suyas = ordenadas().filter(e => e.fecha === f);
  poner(tituloFecha(f), `<div class="mesnav"><button id="ant" aria-label="Día anterior">‹</button><b>${esc(fechaLarga(f))}</b><button id="sig" aria-label="Día siguiente"${f >= hoy ? ' disabled' : ''}>›</button></div>
    <form data-editando><div class="card" id="registro"></div><button class="prim" style="width:100%">Guardar</button></form>
    <h2>Entradas de este día</h2>${suyas.map(e => filaEntrada(e)).join('') || '<p class="mute">Sin entradas.</p>'}
    <button id="esc" style="width:100%">＋ Escribir una entrada de este día</button>`, { atras: true, tab: 'calendario' });
  const reg = montarRegistro($('#registro'), f);
  const guardar = () => { const c = reg.cambios(); if (!Object.keys(c).length) return false; guardarDia(f, c); reg.limpio(); return true; };
  alSalir = guardar;
  $('form', vista()).onsubmit = ev => { ev.preventDefault(); aviso(guardar() ? 'Guardado' : 'No hay cambios'); };
  $('#ant').onclick = () => location.replace('#/dia/' + masDias(f, -1));
  $('#sig').onclick = () => location.replace('#/dia/' + masDias(f, 1));
  $('#esc').onclick = () => location.hash = '#/escribir?tipo=normal' + (f === hoy ? '' : '&fecha=' + f);
}

/* ---- Qué registro cada día ---- */
function vMedidas() {
  const abiertas = new Set();
  poner('Qué registro cada día', '<p class="mute peq">Activa lo que quieras apuntar. En las escalas puedes cambiar lo que significa cada número: cuanto más concreto, menos cambia tu criterio con el tiempo.</p><div id="ms"></div>', { atras: true, tab: 'ajustes' });
  const pintar = () => { $('#ms').innerHTML = MEDIDAS.map(m => `<div class="card" data-m="${m.k}"><label class="op"><span>${esc(m.n)}${m.esc ? '' : ' (h)'}</span><input type="checkbox" data-on${medidaActiva(m) ? ' checked' : ''}></label>
    ${m.esc ? `<details class="toda"${abiertas.has(m.k) ? ' open' : ''}><summary>Qué significa cada número</summary>${[0,1,2,3,4,5,6,7,8,9,10].map(n => `<div class="anc"><b>${n}</b><textarea rows="2" data-a="${n}" aria-label="${esc(m.n)} ${n}">${esc(definicion(m.k, n))}</textarea></div>`).join('')}</details>` : ''}</div>`).join(''); };
  pintar();
  $('#ms').addEventListener('change', ev => {
    const k = ev.target.closest('[data-m]')?.dataset.m; if (!k) return;
    if (ev.target.dataset.on !== undefined) guardarAjustes({ medidas: { ...(ajustes().medidas || {}), [k]: ev.target.checked } });
    if (ev.target.dataset.a !== undefined) { const es = ajustes().escalas || {}; guardarAjustes({ escalas: { ...es, [k]: { ...(es[k] || {}), [ev.target.dataset.a]: ev.target.value } } }); aviso('Guardado'); }
  });
}

/* ---- Notas ---- */
const tituloNota = n => (String(n.texto || '').split(/\r?\n/).find(l => l.trim()) || 'Nota sin título').trim();
function vNotas() {
  const lista = [...S.notas.values()].filter(n => !n.borrado).sort((a, b) => (b.editado || b.creado || '').localeCompare(a.editado || a.creado || ''));
  poner('Notas', `<button class="prim grande" id="nuevaNota">＋ Nueva nota</button><div style="margin-top:12px">${lista.map(n => `<a class="card ent" href="#/nota/${esc(n.id)}"><div class="t"><b>${esc(tituloNota(n))}</b></div>
    <p>${esc(String(n.texto || '').replace(/\s+/g, ' ').trim().slice(tituloNota(n).length, 200))}</p></a>`).join('') || '<p class="vacio">Sin notas.</p>'}</div>`, { tab: 'notas' });
  $('#nuevaNota').onclick = () => location.hash = '#/nota/nueva';
}
function vNota(id) {
  const existente = id !== 'nueva' ? S.notas.get(id) : null;
  if (id !== 'nueva' && !existente) { poner('Nota', '<p class="vacio">No encuentro esta nota.</p>', { atras: true, tab: 'notas' }); return; }
  let b = null; const claveB = 'borrador:nota:' + (existente ? id : 'nueva'); try { b = JSON.parse(localStorage.getItem(claveB) || 'null'); } catch {}
  if (b && !existente && !(b.texto || '').trim()) b = null;
  const n = existente ? structuredClone(existente) : { id: b?.id || rid(), texto: '', etiquetas: [], creado: '', escrita_el: '', editado: '', origen: 'app', borrado: false };
  const et = campoEtiquetas(n.etiquetas);
  poner(existente ? tituloNota(n) : 'Nueva nota', `<form data-editando class="fhoja">
    <textarea id="txt" class="hoja" aria-label="Nota"></textarea><div id="et">${et.html}</div>
    <div id="panel" hidden><p class="mute" id="nPal"></p>${existente?.escrita_el ? `<p class="mute peq">Creada el ${esc(fechaHora(existente.escrita_el))}</p>` : ''}
    ${existente ? '<div class="fila" style="margin-top:10px"><button type="button" id="copiar">Copiar</button><button type="button" id="borrar" class="peligro">Borrar</button></div>' : ''}
    <button type="button" class="prim" id="cerrarPanel">Volver a escribir</button></div>
  </form>`, { atras: true, tab: 'notas', hoja: true });
  const txt = $('#txt'), original = existente?.texto || '';
  txt.value = b && b.id === n.id ? b.texto : original;
  txt.addEventListener('input', () => { try { localStorage.setItem(claveB, JSON.stringify({ id: n.id, texto: txt.value })); } catch {} });
  et.montar($('#et input'));
  montarHoja($('form', vista()), txt); if (!existente) txt.focus();
  $('form').onsubmit = async ev => {
    ev.preventDefault();
    const igual = existente && txt.value === original.replace(/\r\n?/g, '\n');
    const obj = { ...n, etiquetas: et.valor(), editado: new Date().toISOString() };
    if (igual) obj.texto = original; else { obj.texto = txt.value; if (existente) obj._textoNuevo = true; }
    if (!existente) { if (!obj.texto.trim()) { aviso('La nota está vacía'); return; } obj.creado = obj.escrita_el = obj.editado; }
    S.notas.set(obj.id, obj); await encolar('notas', obj); localStorage.removeItem(claveB); aviso('Nota guardada'); location.replace('#/notas');
  };
  $('#copiar') && ($('#copiar').onclick = async () => { try { await navigator.clipboard.writeText(existente.texto); aviso('Copiada'); } catch { aviso('No se pudo copiar'); } });
  $('#borrar') && ($('#borrar').onclick = async ev => {
    const bt = ev.currentTarget; if (!bt.dataset.seguro) { bt.dataset.seguro = 1; bt.textContent = '¿Seguro? Toca otra vez'; return; }
    const obj = { ...existente, borrado: true, editado: new Date().toISOString() }; S.notas.set(obj.id, obj); await encolar('notas', obj); aviso('Nota borrada'); location.replace('#/notas');
  });
}

/* ---- Gráficas ---- */
function series() {
  const rs = [...registros().values()];
  const out = MEDIDAS.filter(m => medidaActiva(m) || rs.some(r => hay(r[m.k]))).map(m => ({ k: m.k, n: m.n + (m.esc ? '' : ' (h)'), max: m.esc ? 10 : null, dia: true }));
  out.push({ k: 'confianza', n: 'Confianza (experimentos)', max: 100, u: '', get: e => e.tipo === 'experimento' ? e.datos?.confianza : '' });
  out.push({ k: 'palabras', n: 'Palabras escritas', max: null, suma: true, get: e => palabrasDe(e) || '' });
  const vistos = new Map();
  for (const e of vivas()) for (const [id, a] of Object.entries(e.datos?.respuestas || {})) if (a.type === 'scale') vistos.set(id, S.items.get(id)?.name || a.name);
  for (const [id, n] of vistos) out.push({ k: 't:' + id, n: 'Test · ' + n, max: 10, u: '', get: e => e.datos?.respuestas?.[id]?.value });
  return out;
}
function vGraficas() {
  const ss = series();
  const st = { k: sessionStorage.getItem('graf_k') || 'animo', r: sessionStorage.getItem('graf_r') || '90' };
  poner('Gráficas', `<select id="serie" aria-label="Dato">${ss.map(s => `<option value="${esc(s.k)}"${s.k === st.k ? ' selected' : ''}>${esc(s.n)}</option>`).join('')}</select>
    <div class="chips" id="rango" style="margin:8px 0 12px">${[['30', '30 días'], ['90', '3 meses'], ['365', '1 año'], ['0', 'Todo']].map(([k, n]) => `<button class="chip" data-r="${k}" aria-pressed="${st.r === k}">${n}</button>`).join('')}</div>
    <div class="card" id="g"></div><div class="card" id="sem"></div>`, { tab: 'graficas' });
  const pintar = () => {
    sessionStorage.setItem('graf_k', st.k); sessionStorage.setItem('graf_r', st.r);
    const s = ss.find(x => x.k === st.k) || ss[0];
    const desde = st.r === '0' ? '' : iso(new Date(Date.now() - +st.r * 864e5));
    const porDia = new Map();
    const filas = s.dia ? [...registros()].map(([fecha, r]) => ({ fecha, v: r[s.k] })) : vivas().map(e => ({ fecha: e.fecha, v: s.get(e) }));
    for (const e of filas) {
      if (desde && e.fecha < desde) continue;
      const v = e.v; if (v === '' || v === undefined || v === null || isNaN(+v)) continue;
      (porDia.get(e.fecha) || porDia.set(e.fecha, []).get(e.fecha)).push(+v);
    }
    const pts = [...porDia.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([f, vs]) => ({ f, v: vs.reduce((a, b) => a + b, 0) / (s.suma ? 1 : vs.length) }));
    if (!pts.length) { $('#g').innerHTML = '<p class="vacio">Sin datos en este periodo.</p>'; $('#sem').innerHTML = ''; return; }
    const W = 680, H = 260, L = 34, R = 10, T = 12, B = 28;
    const t0 = fechaDe(desde || pts[0].f).getTime(), t1 = Math.max(fechaDe(pts[pts.length - 1].f).getTime(), t0 + 864e5);
    const vmax = s.max ?? Math.max(1, Math.ceil(Math.max(...pts.map(p => p.v))));
    const x = f => L + (fechaDe(f).getTime() - t0) / (t1 - t0) * (W - L - R);
    const y = v => T + (1 - v / vmax) * (H - T - B);
    const media = pts.reduce((a, p) => a + p.v, 0) / pts.length;
    const ticks = [0, vmax / 2, vmax].map(v => `<line class="eje" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${+v.toFixed(1)}</text>`).join('');
    const etiquetasX = [pts[0].f, pts[pts.length - 1].f].map((f, i) => `<text x="${x(f)}" y="${H - 8}" text-anchor="${i ? 'end' : 'start'}">${tituloFecha(f).slice(2)}</text>`).join('');
    const d = pts.map((p, i) => (i ? 'L' : 'M') + x(p.f).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ');
    $('#g').innerHTML = `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(s.n)}">${ticks}
      <line class="med" x1="${L}" x2="${W - R}" y1="${y(media)}" y2="${y(media)}"/>
      <path class="lin" d="${d}"/>${pts.length <= 120 ? pts.map(p => `<circle cx="${x(p.f)}" cy="${y(p.v)}" r="3.2"><title>${tituloFecha(p.f)}: ${+p.v.toFixed(2)}</title></circle>`).join('') : ''}${etiquetasX}</svg>
      <div class="stats"><div><b>${media.toFixed(1)}</b>media</div><div><b>${+Math.min(...pts.map(p => p.v)).toFixed(1)}</b>mín</div><div><b>${+Math.max(...pts.map(p => p.v)).toFixed(1)}</b>máx</div><div><b>${pts.length}</b>días</div></div>`;
    const sem = [1, 2, 3, 4, 5, 6, 0].map(dw => { const vs = pts.filter(p => fechaDe(p.f).getDay() === dw).map(p => p.v); return { dw, n: vs.length, m: vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : null }; });
    $('#sem').innerHTML = `<b class="peq">Media por día de la semana</b>` + sem.map(z => `<div class="barra"><span>${DIAS[z.dw]}</span><i><em style="width:${z.m === null ? 0 : z.m / vmax * 100}%"></em></i><b>${z.m === null ? '–' : z.m.toFixed(1)}</b></div>`).join('');
  };
  $('#serie').onchange = ev => { st.k = ev.target.value; pintar(); };
  $('#rango').onclick = ev => { const b = ev.target.closest('[data-r]'); if (!b) return; st.r = b.dataset.r; $$('#rango .chip').forEach(x => x.setAttribute('aria-pressed', x === b)); pintar(); };
  pintar();
}

/* ---- Ítems del test ---- */
function vItems() {
  const abiertos = new Set();
  const lista = () => [...S.items.values()].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const TT = { scale: 'Escala 0-10', text: 'Texto libre', choice: 'Opciones' };
  poner('Ítems del test', `<div id="its"></div><button id="add" style="width:100%;border-style:dashed">＋ Añadir ítem</button>`, { atras: true, tab: 'ajustes' });
  const timers = {};
  const guardarIt = (it, ya) => { clearTimeout(timers[it.id]); const f = () => encolar('items', it); if (ya) f(); else timers[it.id] = setTimeout(f, 600); };
  const pintar = () => {
    $('#its').innerHTML = lista().map((it, i) => {
      const a = it.anchors || {}, ab = abiertos.has(it.id);
      return `<div class="card item${it.active === false ? ' off' : ''}" data-id="${esc(it.id)}"><div class="ihead"><span class="num">${i + 1}</span><b style="flex:1">${esc(it.name || 'Sin nombre')}<br><small class="mute">${esc(TT[it.type] || '')}${it.active === false ? ' · desactivado' : ''}</small></b></div>
      ${ab ? `<label>Nombre</label><input data-f="name" value="${esc(it.name)}">
        <label>Tipo</label><select data-f="type">${Object.entries(TT).map(([k, v]) => `<option value="${k}"${it.type === k ? ' selected' : ''}>${v}</option>`).join('')}</select>
        ${it.type === 'scale' ? `<div class="fila"><div><label>Polo del 0</label><input data-f="left" value="${esc(it.left)}"></div><div><label>Polo del 10</label><input data-f="right" value="${esc(it.right)}"></div></div>
          <label>Qué significa cada número</label>${[0,1,2,3,4,5,6,7,8,9,10].map(n => `<div class="anc"><b>${n}</b><textarea rows="1" data-a="${n}">${esc(a[n])}</textarea></div>`).join('')}` : ''}
        ${it.type === 'choice' ? `<label>Opciones, separadas por comas</label><input data-f="options" value="${esc(it.options)}">` : ''}
        <label>Nota para mí</label><input data-f="hint" value="${esc(it.hint)}">
        <div class="fila" style="margin-top:12px"><button data-act="up">Subir</button><button data-act="down">Bajar</button><button data-act="toggle">${it.active === false ? 'Activar' : 'Desactivar'}</button><button data-act="del" class="peligro">Borrar</button></div>` : ''}</div>`;
    }).join('') || '<p class="vacio">Sin ítems.</p>';
  };
  $('#its').addEventListener('click', ev => {
    const card = ev.target.closest('.item'); if (!card) return; const it = S.items.get(card.dataset.id);
    if (ev.target.closest('.ihead')) { abiertos.has(it.id) ? abiertos.delete(it.id) : abiertos.add(it.id); pintar(); return; }
    const act = ev.target.dataset.act; if (!act) return;
    const l = lista(), i = l.indexOf(it);
    if (act === 'up' || act === 'down') { const j = act === 'up' ? i - 1 : i + 1; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; l.forEach((x, n) => { if (x.order !== n) { x.order = n; guardarIt(x, true); } }); }
    else if (act === 'toggle') { it.active = it.active === false; guardarIt(it, true); }
    else if (act === 'del') {
      if (!ev.target.dataset.seguro) { ev.target.dataset.seguro = 1; ev.target.textContent = '¿Seguro?'; return; }
      it.active = false; it.borrado = true; S.items.delete(it.id); guardarIt(it, true);
    }
    pintar();
  });
  $('#its').addEventListener('input', ev => {
    const card = ev.target.closest('.item'); if (!card) return; const it = S.items.get(card.dataset.id);
    if (ev.target.dataset.a !== undefined) it.anchors = { ...(it.anchors || {}), [ev.target.dataset.a]: ev.target.value };
    else if (ev.target.dataset.f && ev.target.dataset.f !== 'type') it[ev.target.dataset.f] = ev.target.value; else return;
    guardarIt(it);
  });
  $('#its').addEventListener('change', ev => { if (ev.target.dataset.f !== 'type') return; const it = S.items.get(ev.target.closest('.item').dataset.id); it.type = ev.target.value; guardarIt(it, true); pintar(); });
  $('#add').onclick = () => { const it = { id: rid(), name: '', type: 'scale', left: '', right: '', anchors: {}, order: S.items.size, active: true }; S.items.set(it.id, it); abiertos.add(it.id); guardarIt(it, true); pintar(); };
  pintar();
}

/* ---- Ajustes ---- */
async function vAjustes() {
  const n = vivas().length, nn = [...S.notas.values()].filter(x => !x.borrado).length;
  poner('Ajustes', `
    <div class="card"><b>Estado</b><p class="peq" id="est"></p>
      <div class="fila"><button id="sync">Sincronizar ahora</button></div>
      <p class="mute peq">${n} entradas · ${nn} notas en este dispositivo · versión ${VERSION}</p></div>
    <div class="card"><b>Aspecto</b>
      ${[['previa', 'Vista previa de las entradas', [['0', 'Solo título'], ['2', '2 líneas de texto'], ['5', '5 líneas de texto']]], ['tema', 'Tema', [['auto', 'Como el móvil'], ['claro', 'Claro'], ['oscuro', 'Oscuro']]], ['letra', 'Tamaño de letra', [['14', '14 · Pequeña'], ['15', '15'], ['16', '16 · Normal'], ['17', '17'], ['18', '18 · Grande'], ['20', '20'], ['22', '22 · Muy grande']]], ['tipo', 'Tipografía', Object.entries(TIPOGRAFIAS).map(([k, t]) => [k, t[0]])], ['aire', 'Interlineado', [['1.25', 'Compacto'], ['1.4375', 'Normal'], ['1.65', 'Amplio'], ['1.9', 'Muy amplio']]]].map(([k, n, os]) => `<label class="op"><span>${n}</span><select data-vista="${k}">${os.map(([v, t]) => `<option value="${v}"${V[k] === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`).join('')}
      <p class="texto muestra" aria-label="Muestra de la letra">Así se verá el texto de tus entradas al escribir y al leer. 0123456789</p>
      <label class="op"><span>El día termina a las</span><select data-vista="corte">${[0,1,2,3,4,5,6,7,8,9,10].map(h => `<option value="${h}"${+V.corte === h ? ' selected' : ''}>${h}:00</option>`).join('')}</select></label>
      <label class="op"><span>Añadir la ubicación automáticamente</span><input type="checkbox" data-vista="ubic"${V.ubic ? ' checked' : ''}></label></div>
    <div class="card"><a href="#/medidas"><b>Qué registro cada día</b></a><p class="mute peq" style="margin:4px 0 0">Ánimo, dopamina, horas… y lo que significa cada número</p></div>
    <div class="card"><a href="#/items"><b>Ítems del test de interacciones</b></a></div>
    <div class="card"><b>Copia de seguridad</b><p class="mute peq">Descarga todo lo que hay en este dispositivo en un archivo.</p><button id="exportar">Descargar copia (JSON)</button></div>
    <details class="card"><summary><b>Conexión con Google</b></summary>
      <p class="mute peq">Normalmente se configura sola al abrir el enlace de emparejamiento.</p>
      <label for="cu">URL del servidor (Apps Script)</label><input id="cu" value="${esc(cfg.u || '')}">
      <label for="ck">Clave</label><input id="ck" type="password" value="${esc(cfg.k || '')}">
      <div class="fila" style="margin-top:10px"><button id="gcfg">Guardar conexión</button><button id="todo">Volver a descargar todo</button></div></details>`, { tab: 'ajustes' });
  const est = async () => { const c = (await idbAll('cola')).length; $('#est') && ($('#est').textContent = !cfg.u ? 'Sin emparejar con Google.' : (navigator.onLine ? 'Con conexión. ' : 'Sin conexión. ') + (c ? c + ' cambios pendientes de subir.' : 'Todo subido.') + (S.error ? ' Último error: ' + S.error : '') + ''); };
  est();
  $$('[data-vista]').forEach(i => i.onchange = () => { V[i.dataset.vista] = i.type === 'checkbox' ? i.checked : i.value; localStorage.setItem('diario_vista', JSON.stringify(V)); aplicarVista(); });
  $('#sync').onclick = async () => { await sincronizar(); est(); aviso(S.error ? 'Error: ' + S.error : 'Sincronizado'); };
  $('#gcfg').onclick = () => { cfg.u = $('#cu').value.trim(); cfg.k = $('#ck').value.trim(); guardarCfg(); aviso('Guardado'); sincronizar(); };
  $('#todo').onclick = async () => { await meta('ultimaSync', ''); await sincronizar(); aviso('Descargado'); };
  $('#exportar').onclick = async () => {
    const datos = { exportado: new Date().toISOString(), entradas: await idbAll('entradas'), notas: await idbAll('notas'), items: await idbAll('items') };
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 1)], { type: 'application/json' }));
    a.download = 'diario-copia-' + iso(new Date()) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
}

/* ---------- arranque ---------- */
async function iniciar() {
  // Emparejamiento: #emparejar=<base64url {u,k}>
  const m = location.hash.match(/^#emparejar=([A-Za-z0-9_\-=]+)/);
  if (m) {
    try { const j = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))))); cfg.u = urlBuena(j.u); cfg.k = j.k; guardarCfg(); setTimeout(() => aviso('Conectado con Google'), 300); }
    catch { setTimeout(() => aviso('Enlace de emparejamiento no válido'), 300); }
    history.replaceState(null, '', location.pathname + '#/');
  }
  await abrirDB();
  for (const t of ['entradas', 'notas', 'items']) for (const o of await idbAll(t)) S[t].set(o.id, o);
  for (const [id, it] of S.items) if (it.borrado) S.items.delete(id);
  S.cola = (await idbAll('cola')).length;
  $('#atras').onclick = () => history.length > 1 ? history.back() : (location.hash = '#/');
  addEventListener('hashchange', navegar);
  navegar(); pintarEstado();
  sincronizar();
  addEventListener('online', sincronizar);
  addEventListener('offline', pintarEstado);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sincronizar(); else if (alSalir) alSalir(); });
  setInterval(() => { if (document.visibilityState === 'visible') sincronizar(); }, 120000);
  if ('serviceWorker' in navigator) {
    const habia = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !$('form[data-editando]')) location.reload(); });
    navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); })).catch(() => {});
  }
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
}
window.__diario = { S, api, sincronizar, idbAll, meta, cfg: () => ({ emparejado: !!cfg.u }) };
iniciar();
})();
