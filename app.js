/* Diario · app (PWA). Sin dependencias.
   Regla de oro: el texto que escribe el usuario nunca se modifica. La app solo lo guarda
   tal como está, y solo lo vuelve a enviar si el usuario lo ha cambiado él mismo. */
'use strict';
(() => {
const VERSION = '1.8.0';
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
  {k:'cortos', n:'Vídeos cortos', u:'min'},
  {k:'siento', n:'Qué he sentido', pal:true, on:true},
];
const NUMS = MEDIDAS.filter(m => !m.pal);
const uni = m => m.esc ? '' : ' ' + (m.u || 'h'), uniP = m => m.esc ? '' : ' (' + (m.u || 'h') + ')';
// Palabras para nombrar lo que se siente: agradables o no, con más o con menos energía. Se pueden añadir propias
const SIENTO = [
  ['Agradable, con energía', 9, ['alegría','ilusión','entusiasmo','orgullo','diversión','curiosidad','deseo','sorpresa','inspiración']],
  ['Agradable, en calma', 7, ['calma','alivio','satisfacción','gratitud','ternura','cariño','confianza','conexión','esperanza']],
  ['Desagradable, con energía', 2, ['ansiedad','miedo','rabia','frustración','irritación','impaciencia','agobio','envidia','celos','vergüenza','asco']],
  ['Desagradable, con poca energía', 4, ['tristeza','soledad','decepción','culpa','inseguridad','desánimo','aburrimiento','apatía','vacío','nostalgia','resignación']],
];
const lasPalabras = v => String(v || '').split(',').map(x => x.trim()).filter(Boolean);
const grupoDe = w => SIENTO.find(g => g[2].includes(w));
const chipsSiento = v => `<div class="chips">${lasPalabras(v).map(w => `<span class="chip sent" style="--c:${CIELO[grupoDe(w)?.[1] ?? 5]}">${esc(w)}</span>`).join('')}</div>`;
const MED = Object.fromEntries(MEDIDAS.map(m => [m.k, m]));
const hay = v => v !== '' && v !== undefined && v !== null;
const RESULTADOS = { si: 'se cumplió', parte: 'se cumplió en parte', no: 'no se cumplió' };
const TIPOS = {normal:'Entrada', test:'Test de interacciones', experimento:'Experimento'};

/* ---------- iconos y colores ---------- */
const ic = d => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  lapiz: ic('<path d="M4 20l1-4.5L16.2 4.3a1.8 1.8 0 0 1 2.6 0l.9.9a1.8 1.8 0 0 1 0 2.6L8.5 19z"/><path d="M14.5 6l3.5 3.5"/>'),
  marca: ic('<path d="M6 21V4.5C6 3.7 6.7 3 7.5 3h9c.8 0 1.5.7 1.5 1.5V21l-6-4.5z"/>'),
  nota: ic('<path d="M6 3h8l5 5v11.5c0 .8-.7 1.5-1.5 1.5h-11C5.700 21 5 20.300 5 19.500v-15C5 3.700 5.300 3 6 3z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'),
  grafica: ic('<path d="M4 4v16h16"/><path d="M7.500 15l3.500-4 3 2.500L19 7"/>'),
  test: ic('<rect x="4" y="3" width="16" height="18" rx="2.500"/><path d="M8 8.500l1.200 1.200L11.500 7.500M8 15l1.200 1.200 2.300-2.200M14.500 9H17M14.500 15.500H17"/>'),
  medir: ic('<path d="M5 20V11M12 20V4M19 20v-6"/>'),
  ajustes: ic('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  enviar: ic('<path d="M12 15V4M8 7.500L12 3.500l4 4"/><path d="M6 11.500H5.500A1.500 1.500 0 0 0 4 13v6.500A1.500 1.500 0 0 0 5.500 21h13a1.500 1.500 0 0 0 1.500-1.500V13a1.500 1.500 0 0 0-1.500-1.500H18"/>'),
  balanza: ic('<path d="M4 20h16"/><path d="M6 20v-5M10 20v-9M14 20V5M18 20v-7"/><path d="M12 2.500h4"/>'),
  suceso: ic('<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>'),
  azar: ic('<path d="M4 7h3.500c5 0 4 10 9 10H20M4 17h3.500c1.700 0 2.700-1.200 3.500-2.700M13 9.500c.8-1.500 1.800-2.500 3.500-2.500H20"/><path d="M17.500 4.500L20 7l-2.500 2.500M17.500 14.500L20 17l-2.500 2.500"/>'),
  ojo: ic('<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>'),
};
// Del 0 (noche cerrada) al 10 (pleno día). El mismo código de color en toda la app
const CIELO = ['#2b2f63','#3a3f86','#4e55a8','#6c74c4','#959ddc','#b9bce6','#dcc3dc','#f0bfc0','#f7bf98','#f9c870','#fbd551'];
const cielo = v => { const i = Math.max(0, Math.min(10, Math.round(+v))); return `background:${CIELO[i]};color:${i < 4 ? '#fff' : '#171b3a'};`; };

/* ---------- fechas ---------- */
const iso = d => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
/** Día del diario: hasta la hora de corte (8:00 de serie, se cambia en Ajustes) cuenta como el día anterior */
const diaDiario = (t = new Date()) => { const d = new Date(t); if (d.getHours() < +V.corte) d.setDate(d.getDate() - 1); return iso(d); };
const palabras = t => (String(t || '').match(/\S+/g) || []).length;
const palabrasDe = e => palabras(e.texto) + palabras(e.datos?.prediccion) + palabras(e.datos?.hechos);
const nNum = n => n.toLocaleString('es-ES', { useGrouping: 'always' });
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
const nombreTipo = e => e.tipo === 'test' ? (cuest(e.datos?.c || 'test')?.nombre || e.datos?.nombre || 'Cuestionario') : (TIPOS[e.tipo] || e.tipo);
/** Días con algo escrito (las entradas que solo tienen fotos no cuentan) */
const diasEscritos = (mes = '') => new Set(vivas().filter(e => e.fecha?.startsWith(mes) && palabrasDe(e)).map(e => e.fecha));

/* ---------- aspecto (solo de este dispositivo) ---------- */
const V = (() => { const d = { tema: 'auto', letra: '16', tipo: 'sistema', aire: '1.4375', corte: '8', previa: '2', ubic: true }; try { return { ...d, ...JSON.parse(localStorage.getItem('diario_vista') || '{}') }; } catch { return d; } })();
if (!V.v2) { V.v2 = true; V.letra = '16'; } // tamaño nuevo de serie, igual que en Simplenote
const TIPOGRAFIAS = { sistema: ['Normal', 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'], serif: ['Con serifa (libro)', '"Noto Serif",Georgia,serif'], mono: ['Máquina de escribir', '"Droid Sans Mono",Consolas,monospace'], mano: ['Manuscrita', '"Dancing Script",cursive'] };
function aplicarVista() {
  const r = document.documentElement; r.dataset.tema = V.tema; r.style.setProperty('--fs', V.letra + 'px'); r.style.setProperty('--ff', (TIPOGRAFIAS[V.tipo] || TIPOGRAFIAS.sistema)[1]); r.style.setProperty('--lh', V.aire); r.style.setProperty('--lineas', V.previa);
  const oscuro = V.tema === 'oscuro' || (V.tema === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches);
  $$('meta[name=theme-color]').forEach(m => { m.removeAttribute('media'); m.content = oscuro ? '#10142b' : '#f4f6fc'; });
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
let regMemo = null; // vale solo mientras se pinta una pantalla
function registros() {
  if (regMemo) return regMemo;
  const r = regMemo = new Map(); queueMicrotask(() => { regMemo = null; });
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
  S.entradas.set(id, o); regMemo = null; await encolar('entradas', o);
}
/** Formulario del registro. No toca nada que el usuario no haya marcado */
function montarRegistro(raiz, fecha, cambios = {}, alCambiar = () => {}) {
  let base, c = { ...cambios };
  const val = k => c[k] ?? base[k] ?? '';
  const pon = (k, v) => { if (v === (base[k] ?? '')) delete c[k]; else c[k] = v; alCambiar(); };
  const visibles = () => MEDIDAS.filter(m => medidaActiva(m) || hay(val(m.k)));
  let abiertoP = false;
  const pintarPal = () => {
    const c = $('.sentir', raiz); if (!c) return; const sel = lasPalabras(val('siento')), mias = [...new Set([...(ajustes().palabras || []), ...sel])].filter(w => !grupoDe(w));
    const ficha = (w, i) => `<button type="button" class="chip sent" data-pal="${esc(w)}" aria-pressed="${sel.includes(w)}" style="--c:${CIELO[i]}">${esc(w)}</button>`;
    c.innerHTML = `<div class="cab"><span>${esc(MED.siento.n)}</span></div>${sel.length ? chipsSiento(sel.join(',')) : ''}
      <details${abiertoP ? ' open' : ''}><summary>${sel.length ? 'Cambiar palabras' : 'Elegir palabras'}</summary>${SIENTO.map(([t, i, ws]) => `<p class="mute peq">${t}</p><div class="chips">${ws.map(w => ficha(w, i)).join('')}</div>`).join('')}
      <p class="mute peq">Mis palabras</p>${mias.length ? `<div class="chips">${mias.map(w => ficha(w, 5)).join('')}</div>` : ''}<div class="fila mia"><input type="text" placeholder="Otra palabra" aria-label="Otra palabra" autocomplete="off" enterkeyhint="done"><button type="button" data-mia style="flex:none">Añadir</button></div></details>`;
    $('details', c).addEventListener('toggle', ev => { abiertoP = ev.target.open; });
  };
  const masPal = () => { const i = $('.mia input', raiz), w = i.value.replace(/,/g, ' ').replace(/\s+/g, ' ').trim(); if (!w) { aviso('Escribe una palabra'); i.focus(); return; }
    if (!grupoDe(w) && !(ajustes().palabras || []).includes(w)) guardarAjustes({ palabras: [...(ajustes().palabras || []), w] });
    const sel = lasPalabras(val('siento')); if (!sel.includes(w)) pon('siento', [...sel, w].join(', ')); pintarPal(); };
  raiz.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.closest('.mia')) { ev.preventDefault(); masPal(); } });
  const pintar = () => {
    base = regDia(fecha);
    raiz.innerHTML = visibles().filter(m => m.esc).map(m => `<div class="med" data-m="${m.k}"><div class="cab"><span>${esc(m.n)}</span><b></b></div>
        <div class="pasos" role="group" aria-label="${esc(m.n)}">${[0,1,2,3,4,5,6,7,8,9,10].map(n => `<button type="button" data-v="${n}" style="--c:${CIELO[n]};--t:${n < 4 ? '#fff' : '#171b3a'}">${n}</button>`).join('')}</div>
        <div class="def" aria-live="polite"></div>
        <details class="toda"><summary>Ver toda la escala</summary>${[0,1,2,3,4,5,6,7,8,9,10].map(n => `<div><b>${n}</b> ${esc(definicion(m.k, n))}</div>`).join('')}</details></div>`).join('')
      + (visibles().some(m => m.pal) ? '<div class="med sentir"></div>' : '')
      + `<div class="horas">${visibles().filter(m => !m.esc && !m.pal).map(m => `<div><label for="h-${m.k}">${esc(m.n)}${uniP(m)}</label><input id="h-${m.k}" data-h="${m.k}" type="number" inputmode="decimal" min="0" max="${m.u === 'min' ? 1440 : 24}" step="any" value="${esc(val(m.k))}"></div>`).join('')}</div>`; pintarPal();
    $$('.med[data-m]', raiz).forEach(marcar);
  };
  const marcar = box => {
    const k = box.dataset.m, v = val(k);
    $('.cab b', box).textContent = hay(v) ? v : '–';
    $$('[data-v]', box).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
    $('.def', box).textContent = hay(v) ? definicion(k, v) : '';
  };
  raiz.addEventListener('click', ev => {
    const p = ev.target.closest('[data-pal]'); if (p) { const w = p.dataset.pal, sel = lasPalabras(val('siento')); pon('siento', (sel.includes(w) ? sel.filter(x => x !== w) : [...sel, w]).join(', ')); pintarPal(); return; }
    if (ev.target.closest('[data-mia]')) { masPal(); return; }
    const b = ev.target.closest('[data-v]'); if (!b) return; const box = b.closest('.med'), k = box.dataset.m; pon(k, val(k) === b.dataset.v ? '' : b.dataset.v); marcar(box); });
  raiz.addEventListener('input', ev => { const k = ev.target.dataset.h; if (k) pon(k, ev.target.value === '' ? '' : String(ev.target.value).replace(',', '.')); });
  pintar();
  return { cambios: () => ({ ...c }), fecha: f => { fecha = f; pintar(); }, limpio: () => { c = {}; pintar(); } };
}
const numerosHTML = r => { const l = NUMS.filter(m => hay(r[m.k])); return (hay(r.siento) ? chipsSiento(r.siento) : '') + (l.length ? `<div class="nums">${l.map(m => `<div>${esc(m.n)}<b>${esc(r[m.k])}${m.esc ? '<small class="mute">/10</small>' : uni(m)}</b>${m.esc ? `<small>${esc(definicion(m.k, r[m.k]))}</small>` : ''}</div>`).join('')}</div>` : ''); };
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

/** La foto puede terminar de subir antes de que se guarde la entrada: aquí se cambia el nombre provisional por el definitivo */
async function ponerFotosSubidas(e) {
  if (!(e.fotos || []).some(f => f.startsWith('local:'))) return false;
  const m = await meta('fotosSubidas') || {}; let c = false;
  e.fotos = e.fotos.map(f => m[f] ? (c = true, m[f]) : f);
  return c;
}
/* Cambios sin confirmar por el servidor (clave -> revisión). Se anota al instante, antes de escribir en disco,
   para que una descarga que llegue a la vez nunca pise lo que se acaba de escribir */
const revs = new Map();
function aCola(tabla, id) { const clave = tabla + ':' + id, rev = rid(); revs.set(clave, rev); return idbPut('cola', { clave, tabla, id, rev }); }
async function encolar(tabla, obj) {
  revs.set(tabla + ':' + obj.id, rid());
  if (tabla === 'entradas') await ponerFotosSubidas(obj);
  await Promise.all([idbPut(tabla, obj), aCola(tabla, obj.id)]);
  S.cola = (await idbAll('cola')).length;
  pintarEstado();
  sincronizar();
}

async function subirFotosPendientes() {
  for (const e of S.entradas.values()) if (await ponerFotosSubidas(e)) { await idbPut('entradas', e); await aCola('entradas', e.id); }
  const pend = (await idbAll('fotos')).filter(f => f.pendiente);
  for (const f of pend) {
    const b64 = f.dataUrl.split(',')[1];
    const { fileId } = await api('subirFoto', { b64, mime: 'image/jpeg', nombre: f.nombre });
    await meta('fotosSubidas', { ...(await meta('fotosSubidas') || {}), [f.id]: fileId });
    await idbPut('fotos', { id: fileId, dataUrl: f.dataUrl });
    await idbDel('fotos', f.id);
    for (const e of S.entradas.values()) {
      const i = (e.fotos || []).indexOf(f.id);
      if (i >= 0) { e.fotos[i] = fileId; await idbPut('entradas', e); await aCola('entradas', e.id); }
    }
  }
}

async function completarLugares() {
  for (const e of S.entradas.values()) {
    if (e.lat && !e.lugar && !e.borrado) {
      const n = await nombreLugar(e.lat, e.lon);
      if (n) { e.lugar = n; await idbPut('entradas', e); await aCola('entradas', e.id); }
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
        const o = await idbGet(tabla, g.id), clave = tabla + ':' + g.id, c = cola.find(x => x.clave === clave);
        if (!c || revs.get(clave) !== c.rev) continue; // se ha vuelto a cambiar mientras subía: sigue pendiente
        revs.delete(clave);
        const ps = [idbDel('cola', clave)];
        if (o) { o.sync = g.sync; delete o._textoNuevo; S[tabla].set(o.id, o); ps.push(idbPut(tabla, o)); }
        await Promise.all(ps);
      }
    }
    const desde = await meta('ultimaSync') || '';
    const r = await api('pull', { desde });
    let cambia = false; // solo se repinta si llega algo distinto a lo que ya hay aquí (no por lo que acaba de subir este aparato)
    const distinta = (f, o) => { if (!o) return true; const l = haciaServidor(o, true); return Object.keys(f).some(k => k !== 'sync' && String(f[k] ?? '') !== String(l[k] ?? '')); };
    for (const [tablaS, tabla] of [['Entradas','entradas'], ['Notas','notas']]) {
      for (const f of r[tablaS] || []) {
        if (revs.has(tabla + ':' + f.id)) continue;
        if (distinta(f, S[tabla].get(f.id))) cambia = true;
        const o = desdeServidor(f);
        S[tabla].set(o.id, o); await idbPut(tabla, o);
      }
    }
    for (const it of r.Items || []) {
      if (revs.has('items:' + it.id)) continue;
      const l = S.items.get(it.id); if (!l ? !it.borrado : Object.keys(it).some(k => k !== 'sync' && JSON.stringify(it[k]) !== JSON.stringify(l[k]))) cambia = true;
      if (it.borrado) S.items.delete(it.id); else S.items.set(it.id, it); await idbPut('items', it);
    }
    await meta('ultimaSync', r.ahora);
    S.error = '';
    if (cambia) refrescar();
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
    ${k === 'confianza' ? `<input type="range" min="0" max="10" step="1" value="${set ? valor : 5}" aria-label="${esc(nombre)}">`
      : `<div class="pasos" role="group" aria-label="${esc(nombre)}">${CIELO.map((c, n) => `<button type="button" data-v="${n}" aria-pressed="${set && String(valor) === String(n)}" style="--c:${c};--t:${n < 4 ? '#fff' : '#171b3a'}">${n}</button>`).join('')}</div>`}
    ${izq || der ? `<div class="polos"><span>0 · ${esc(izq)}</span><span>${esc(der)} · 10</span></div>` : ''}
    ${anclas ? `<div class="def">${set ? esc(anclas[valor] || '') : ''}</div>` : ''}
    ${k === 'confianza' ? `<button type="button" class="borrar-v"${set ? '' : ' hidden'}>Dejar sin responder</button>` : ''}</div>`;
}
function montarEscalas(raiz, valores, anclasDe = () => null) {
  const pinta = (box) => {
    const k = box.dataset.esc, v = valores[k], set = v !== undefined && v !== '';
    box.classList.toggle('sin', !set);
    $('.cab b', box).textContent = set ? v : '–';
    $$('[data-v]', box).forEach(b => b.setAttribute('aria-pressed', set && b.dataset.v === String(v)));
    const d = $('.def', box); if (d) d.textContent = set ? (anclasDe(k)?.[v] || '') : '';
  };
  raiz.addEventListener('click', e => { const b = e.target.closest('[data-esc] [data-v]'); if (!b) return; const box = b.closest('[data-esc]'), k = box.dataset.esc; valores[k] = String(valores[k] ?? '') === b.dataset.v ? '' : b.dataset.v; pinta(box); });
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
  if (id.startsWith('local:')) id = (await meta('fotosSubidas'))?.[id] || id;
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
function comoTexto(e, sinDia = false) {
  const l = [tituloFecha(e.fecha)];
  if (e.tipo !== 'normal') l.push(nombreTipo(e));
  if (e.tipo === 'experimento') {
    const d = e.datos || {};
    l.push('', 'Predicción: ' + (d.prediccion || ''), 'Confianza: ' + (d.confianza ?? '') + '/100');
    l.push('', 'Después (hechos): ' + (d.hechos ? d.hechos : '(pendiente)'));
    if (d.resultado) l.push('', 'La predicción: ' + RESULTADOS[d.resultado]);
  }
  if (e.tipo === 'test') {
    l.push('');
    for (const a of Object.values(e.datos?.respuestas || {})) l.push(a.name + ': ' + a.value + (a.type === 'scale' ? '/10' : a.unit ? ' ' + a.unit : ''));
  }
  if (e.texto) l.push('', e.texto);
  const r = regDia(e.fecha), nums = MEDIDAS.filter(m => hay(r[m.k])).map(m => m.pal ? m.n + ': ' + r[m.k] : m.n + ' ' + r[m.k] + (m.esc ? '/10' : uni(m)));
  if (nums.length && !sinDia) l.push('', nums.join(' · '));
  if ((e.etiquetas || []).length) l.push('Etiquetas: ' + e.etiquetas.join(', '));
  if (e.lugar) l.push('Lugar: ' + e.lugar);
  return l.join('\n');
}

/* ---------- router ---------- */
const vista = () => $('#vista');
function ruta() { const h = location.hash.replace(/^#\/?/, ''); const [p, q] = h.split('?'); return { partes: p.split('/').filter(Boolean), q: new URLSearchParams(q || '') }; }
let renderActual = null;
const ocupado = () => !!document.querySelector('[data-editando],.panelsel,[data-marcando]') || !!document.activeElement?.matches('#vista input,#vista textarea,#vista select');
function refrescar() { if (renderActual && !ocupado()) renderActual(); }
function poner(titulo, html, {atras = false, tab = '', hoja = false} = {}) {
  document.body.classList.toggle('escribiendo', hoja);
  $('#acciones').hidden = !hoja;
  $('#btnMarca').hidden = true;
  $('#titulo').textContent = titulo;
  $('#atras').hidden = !atras;
  $$('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.t === tab));
  vista().innerHTML = html;
}
let alSalir = null; // lo que haya que guardar antes de cambiar de pantalla
function navegar() {
  if (alSalir) { const f = alSalir; alSalir = null; f(); }
  const { partes, q } = ruta();
  const [a, b, c] = partes;
  cerrarPanel();
  window.scrollTo(0, 0);
  const r = !a ? () => vInicio()
    : a === 'escribir' ? () => vEditor(q.get('tipo') || 'normal', b, q.get('fecha'), q.get('c') || 'test')
    : a === 'entrada' ? () => vEntrada(b, q.get('f'))
    : a === 'historial' ? () => vHistorial(q)
    : a === 'calendario' ? () => /^\d{4}$/.test(b || '') ? vAnio(b) : vCalendario(b)
    : a === 'dia' ? () => vDia(b)
    : a === 'notas' ? () => vNotas()
    : a === 'nota' ? () => vNota(b)
    : a === 'graficas' ? () => vGraficas()
    : a === 'ajustes' ? () => vAjustes()
    : a === 'items' ? () => vItems(b || 'test')
    : a === 'cuestionarios' ? () => vCuestionarios()
    : a === 'temas' ? () => vTemas()
    : a === 'tema' ? () => c === 'buscar' ? vTemaBuscar(b) : vTema(b)
    : a === 'listas' ? () => vListas()
    : a === 'lista' ? () => vLista(b)
    : a === 'mas' ? () => vMas()
    : a === 'sucesos' ? () => vSucesos()
    : a === 'suceso' ? () => vSuceso(b)
    : a === 'comparar' ? () => vComparar(b)
    : a === 'compartir' ? () => vCompartir()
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
  const an = regDia(e.fecha).animo, d = e.fecha ? fechaDe(e.fecha) : null;
  return `<a class="ent dia" href="#/entrada/${esc(e.id)}" aria-label="${esc(tituloFecha(e.fecha))}"><span class="fch"${hay(an) ? ` style="${cielo(an)}"` : ''}><small>${d ? LETRAS[d.getDay()] : ''}</small><b>${d ? d.getDate() : '–'}</b><small>${d ? MESES[d.getMonth()].slice(0, 3) + (d.getFullYear() === new Date().getFullYear() ? '' : ' ' + String(d.getFullYear()).slice(2)) : ''}</small></span><span class="cu">
    ${e.tipo !== 'normal' ? `<span class="tipo${abierto ? ' abierto' : ''}">${esc(nombreTipo(e))}${abierto ? ', abierto' : ''}</span>` : ''}
    ${resumen && V.previa !== '0' ? `<span class="res">${esc(resumen)}</span>` : ''}
    ${!resumen && (e.fotos || []).length ? `<span class="res mute">${e.fotos.length === 1 ? '1 foto' : e.fotos.length + ' fotos'}, sin texto</span>` : ''}
    ${V.previa === '0' ? `<span class="res"><b>${esc(tituloFecha(e.fecha))}</b></span>` : ''}
    ${(e.etiquetas || []).length ? `<span class="chips">${e.etiquetas.map(t => `<span class="chip">${esc(t)}</span>`).join('')}</span>` : ''}</span></a>`;

}

/** Últimas 18 semanas: un cuadro por día, más intenso cuanto más se escribió */
function mosaico(hoy) {
  const w = new Map(); for (const e of vivas()) w.set(e.fecha, (w.get(e.fecha) || 0) + palabrasDe(e));
  const lunes = masDias(hoy, -((fechaDe(hoy).getDay() + 6) % 7)); let h = '';
  for (let s = 17; s >= 0; s--) for (let d = 0; d < 7; d++) { const f = masDias(lunes, d - s * 7), n = w.get(f) || 0; h += `<i class="${f > hoy ? 'x' : n ? 'n' + (n < 250 ? 1 : n < 700 ? 2 : n < 1500 ? 3 : 4) : ''}${f === hoy ? ' h' : ''}"></i>`; }
  return `<div class="mosaico" aria-hidden="true">${h}</div>`;
}
function vInicio() {
  const hoy = diaDiario();
  const todas = ordenadas(), dias = diasEscritos();
  const abiertos = todas.filter(e => e.tipo === 'experimento' && e.estado === 'abierto');
  const mesAtras = n => { const h = fechaDe(hoy), d = new Date(h.getFullYear(), h.getMonth() - n, 1); d.setDate(Math.min(h.getDate(), new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); };
  const hace = [[1, 'Hace un mes'], [6, 'Hace seis meses'], ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => [n * 12, n === 1 ? 'Hace un año' : 'Hace ' + n + ' años'])].flatMap(([n, t]) => { const f = mesAtras(n), l = todas.filter(e => e.fecha === f && e.texto); return l.length ? [[t, l]] : []; });
  const hoyYa = todas.filter(e => e.fecha === hoy);
  const animoHoy = regDia(hoy).animo, fh = fechaDe(hoy);
  poner('Diario', `
    <section class="hoysec"><p class="hd">${DIAS[fh.getDay()]}</p><p class="hf">${tituloFecha(hoy)}</p>
      <button class="prim grande" id="nueva">${IC.lapiz}<span>${hoyYa.some(e => e.texto) ? 'Escribir otra entrada' : 'Escribir'}</span></button>
      ${medidaActiva(MED.animo) ? `<div class="ani"><div class="cab"><span>Ánimo de hoy</span><a href="#/dia/${hoy}">Registrar más</a></div><div class="pasos" id="ani">${CIELO.map((c, n) => `<button type="button" data-v="${n}" aria-label="Ánimo ${n}: ${esc(definicion('animo', n))}" aria-pressed="${String(animoHoy) === String(n)}" style="--c:${c};--t:${n < 4 ? '#fff' : '#171b3a'}">${n}</button>`).join('')}</div><p class="def" id="anid">${hay(animoHoy) ? esc(definicion('animo', animoHoy)) : ''}</p><a class="comphoy" id="comph" href="#/comparar/animo"${hay(animoHoy) ? '' : ' hidden'}>Comparar con otros días</a></div>` : ''}</section>
    ${dias.size ? `<a class="mos" href="#/calendario" aria-label="${dias.size} días escritos. Abrir el calendario"><p class="cuenta"><b>${nNum(dias.size)}</b> ${dias.size === 1 ? 'día escrito' : 'días escritos'}<span class="mute">${diasEscritos(hoy.slice(0, 7)).size} este mes</span></p>${mosaico(hoy)}<p class="mute peq mpie">Desde el ${tituloFecha([...dias].sort()[0]).slice(2)}. Cuanto más intenso, más escribiste.</p></a>` : ''}
    <div class="plantillas">
      ${cuests().filter(c => c.activo).map(c => `<button data-c="${esc(c.id)}">${IC.test}<b>${esc(c.nombre || 'Sin nombre')}</b>${c.desc ? `<span class="mute peq">${esc(c.desc)}</span>` : ''}</button>`).join('')}
      <button data-tipo="experimento">${IC.ojo}<b>Experimento</b><span class="mute peq">Predicción antes, hechos después</span></button>
    </div>
    ${hoyYa.length ? `<h2>Hoy</h2>${hoyYa.map(e => filaEntrada(e)).join('')}` : ''}
    ${abiertos.length ? `<h2>Experimentos abiertos</h2>${abiertos.map(e => filaEntrada(e)).join('')}` : ''}
    ${hace.map(([t, l]) => `<h2>${t}</h2>${l.map(e => filaEntrada(e)).join('')}`).join('')}
    ${todas.filter(e => e.texto).length > 9 ? `<button class="releer" id="azar">${IC.azar}<span>Releer un día al azar</span></button>` : ''}
    <h2>Últimas</h2>
    ${todas.filter(e => e.fecha !== hoy).slice(0, 5).map(e => filaEntrada(e)).join('') || '<p class="vacio">Aún no hay entradas.</p>'}
  `, { tab: 'inicio' });
  $('#ani') && ($('#ani').onclick = async ev => {
    const b = ev.target.closest('[data-v]'); if (!b) return; const v = regDia(hoy).animo === b.dataset.v ? '' : b.dataset.v;
    await guardarDia(hoy, { animo: v }); $$('#ani button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === v)); $('#anid').textContent = hay(v) ? definicion('animo', v) : ''; $('#comph').hidden = !hay(v);
  });
  $('#azar') && ($('#azar').onclick = () => { const l = todas.filter(e => e.texto && e.fecha < masDias(hoy, -14)); location.hash = '#/entrada/' + l[Math.floor(Math.random() * l.length)].id; });
  $('#nueva').onclick = () => location.hash = '#/escribir?tipo=normal';
  $$('[data-c]').forEach(b => b.onclick = () => location.hash = '#/escribir?tipo=test&c=' + encodeURIComponent(b.dataset.c));
  $$('[data-tipo]').forEach(b => b.onclick = () => location.hash = '#/escribir?tipo=' + b.dataset.tipo);
}

/* ---------- filas propias: tema, fragmento, lista, idea, cuestionario ----------
   Van en la tabla Entradas con su "tipo". El texto de una entrada nunca se toca al marcar:
   un fragmento es otra fila que apunta a la entrada (posición) y guarda una copia exacta. */
const deTipo = t => [...S.entradas.values()].filter(e => e.tipo === t && !e.borrado);
const nuevaFila = (tipo, fecha, datos, texto = '') => ({ ...filaVacia(tipo + '-' + rid(), tipo, fecha), datos, texto });
async function guardarFila(o, cambios = {}) {
  const n = { ...structuredClone(o), ...cambios, editado: new Date().toISOString() };
  if (o.sync && n.texto !== o.texto) n._textoNuevo = true;
  S.entradas.set(n.id, n); await encolar('entradas', n); return n;
}
/** Guarda sin hacer esperar a la pantalla. Si el móvil no consigue guardar, lo dice */
function guardarYa(o) {
  const t = setTimeout(() => aviso('Está tardando en guardarse. No cierres la app'), 6000);
  guardarFila(o).catch(e => aviso('No se ha podido guardar: ' + (e?.message || e))).finally(() => clearTimeout(t));
  return S.entradas.get(o.id);
}
/** Botón que pide un segundo toque antes de hacer algo que quita cosas */
function seguro(b, fn) {
  const t = b.textContent;
  b.addEventListener('click', () => {
    if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro? Toca otra vez'; setTimeout(() => { if (b.isConnected) { delete b.dataset.seguro; b.textContent = t; } }, 4000); return; }
    fn();
  });
}
const copiarTexto = async t => { try { await navigator.clipboard.writeText(t); aviso('Copiado'); } catch { aviso('No se pudo copiar'); } };
const porNombre = (a, b) => String(a.datos.nombre).localeCompare(String(b.datos.nombre), 'es');

/* ---- temas y fragmentos ---- */
const TONOS = [165, 35, 260, 340, 205, 90, 15, 300, 185, 55];
const temas = () => deTipo('tema').sort(porNombre);
function crearTema(nombre) {
  nombre = nombre.trim(); const ya = temas().find(t => norm(t.datos.nombre) === norm(nombre)); if (ya) return ya;
  const n = deTipo('tema').length;
  return guardarYa(nuevaFila('tema', diaDiario(), { nombre, h: TONOS[n % TONOS.length], palabras: '' }));
}
/** Dónde está ahora el fragmento en su entrada. Si la entrada cambió, lo busca; si ya no está, null */
function ubicar(f) {
  const e = S.entradas.get(f.datos.entrada), t = e && !e.borrado ? String(e.texto || '') : null;
  if (t === null || !f.texto) return null;
  const { ini, fin } = f.datos;
  if (t.slice(ini, fin) === f.texto) return { ini, fin };
  let mejor = -1;
  for (let i = t.indexOf(f.texto); i >= 0; i = t.indexOf(f.texto, i + 1)) if (mejor < 0 || Math.abs(i - ini) < Math.abs(mejor - ini)) mejor = i;
  return mejor < 0 ? null : { ini: mejor, fin: mejor + f.texto.length };
}
const entradaDe = f => { const e = S.entradas.get(f.datos.entrada); return e && !e.borrado ? e : null; };
const fragmentosDe = id => deTipo('fragmento').filter(f => f.datos.entrada === id);
const fragmentosTema = id => deTipo('fragmento').filter(f => (f.datos.temas || []).includes(id) && entradaDe(f))
  .sort((a, b) => entradaDe(b).fecha.localeCompare(entradaDe(a).fecha) || entradaDe(b).creado.localeCompare(entradaDe(a).creado) || a.datos.ini - b.datos.ini);
/** Quita espacios y saltos de los extremos de la marca (no del texto) */
function recortar(t, ini, fin) { while (ini < fin && /\s/.test(t[ini])) ini++; while (fin > ini && /\s/.test(t[fin - 1])) fin--; return { ini, fin }; }
async function crearFragmento(e, ini, fin, ts) {
  const t = String(e.texto || ''); ({ ini, fin } = recortar(t, ini, fin)); if (fin <= ini) return null;
  const ya = fragmentosDe(e.id).find(f => { const u = ubicar(f); return u && u.ini === ini && u.fin === fin; });
  if (ya) return guardarFila(ya, { datos: { ...ya.datos, temas: [...new Set([...ya.datos.temas, ...ts])] } });
  return guardarFila(nuevaFila('fragmento', e.fecha, { entrada: e.id, ini, fin, temas: [...ts] }, t.slice(ini, fin)));
}
const ponerTemas = (f, ts) => guardarFila(f, ts.length ? { datos: { ...f.datos, temas: [...ts] } } : { borrado: true });

/* Panel para elegir temas. Devuelve la lista de temas, [] si se quita la marca, o null si se cancela */
let cerrarPanelSel = null;
function cerrarPanel() { cerrarPanelSel?.(null); }
function elegirTemas(actuales = [], existente = false) {
  cerrarPanel();
  return new Promise(ok => {
    const sel = new Set(actuales), foco = document.activeElement, d = document.createElement('div');
    d.className = 'panelsel'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Elegir tema');
    d.innerHTML = `<div class="caja"><b>¿A qué tema va?</b><div class="chips" data-ts></div>
      <div class="fila nuevo"><input type="text" placeholder="Tema nuevo" aria-label="Tema nuevo" autocomplete="off" enterkeyhint="done"><button type="button" data-crear>Crear</button></div>
      <div class="fila"><button type="button" data-no>Cancelar</button>${existente ? '<button type="button" class="peligro" data-quitar>Quitar marca</button>' : ''}<button type="button" class="prim" data-si>Listo</button></div></div>`;
    document.body.appendChild(d);
    const inp = $('input', d);
    const pintar = () => { $('[data-ts]', d).innerHTML = temas().map(t => `<button type="button" class="chip tm" style="--h:${+t.datos.h || 0}" aria-pressed="${sel.has(t.id)}" data-t="${esc(t.id)}">${esc(t.datos.nombre)}</button>`).join('') || '<span class="mute peq">Aún no hay temas: crea el primero.</span>'; };
    const crear = () => { if (!inp.value.trim()) return; const v = inp.value; inp.value = ''; sel.add(crearTema(v).id); pintar(); };
    const fin = v => { cerrarPanelSel = null; d.remove(); if (foco?.isConnected && foco.matches('textarea')) foco.focus({ preventScroll: true }); ok(v); };
    cerrarPanelSel = fin;
    inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); crear(); } });
    d.addEventListener('keydown', ev => { if (ev.key === 'Escape') fin(null); });
    d.addEventListener('click', async ev => {
      if (ev.target === d || ev.target.closest('[data-no]')) return fin(null);
      const c = ev.target.closest('[data-t]'); if (c) { sel.has(c.dataset.t) ? sel.delete(c.dataset.t) : sel.add(c.dataset.t); pintar(); return; }
      if (ev.target.closest('[data-crear]')) { if (!inp.value.trim()) { aviso('Escribe el nombre del tema'); inp.focus(); } return crear(); }
      if (ev.target.closest('[data-quitar]')) return fin([]);
      if (ev.target.closest('[data-si]')) { crear(); if (!sel.size) { aviso('Elige o crea un tema'); return; } fin([...sel]); }
    });
    pintar();
  });
}

/** Panel que pide un nombre. Devuelve el texto, o null si se cancela */
function pedirNombre(titulo, ejemplo) {
  cerrarPanel();
  return new Promise(ok => {
    const d = document.createElement('div'); d.className = 'panelsel'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', titulo);
    d.innerHTML = `<form class="caja"><b>${esc(titulo)}</b><input type="text" placeholder="${esc(ejemplo)}" aria-label="Nombre" autocomplete="off" enterkeyhint="done"><p class="falta" role="alert" hidden>Escribe un nombre</p>
      <div class="fila"><button type="button" data-no>Cancelar</button><button type="submit" class="prim">Crear</button></div></form>`;
    document.body.appendChild(d);
    const inp = $('input', d), fin = v => { cerrarPanelSel = null; d.remove(); ok(v); };
    cerrarPanelSel = fin; inp.focus();
    inp.addEventListener('input', () => { $('.falta', d).hidden = true; });
    d.addEventListener('keydown', ev => { if (ev.key === 'Escape') fin(null); });
    d.addEventListener('click', ev => { if (ev.target === d || ev.target.closest('[data-no]')) fin(null); });
    $('form', d).addEventListener('submit', ev => { ev.preventDefault(); const v = inp.value.trim(); if (!v) { $('.falta', d).hidden = false; inp.focus(); return; } fin(v); });
  });
}

/* Pinta un texto con sus marcas. Solo usa nodos de texto: lo que se ve es exactamente lo guardado */
function pintarMarcado(el, t, ms) {
  const cortes = [...new Set([0, t.length, ...ms.flatMap(m => [m.ini, m.fin])])].sort((a, b) => a - b), fr = document.createDocumentFragment();
  for (let i = 0; i < cortes.length - 1; i++) {
    const a = cortes[i], b = cortes[i + 1], s = t.slice(a, b), den = ms.filter(m => m.ini <= a && m.fin >= b);
    if (!den.length) { fr.append(s); continue; }
    const m = document.createElement('mark'), menor = den.reduce((x, y) => y.fin - y.ini < x.fin - x.ini ? y : x);
    m.textContent = s; m.style.setProperty('--h', S.entradas.get(menor.temas?.[0])?.datos?.h ?? 165); if (menor.id) m.dataset.f = menor.id; fr.append(m);
  }
  el.replaceChildren(fr);
}

/* ---- marcar mientras se escribe ---- */
// El cuadro de texto convierte \r\n en \n: se pasa de una posición a otra sin tocar el texto
const aCuadro = (t, p) => p - (t.slice(0, p).match(/\r\n/g) || []).length;
function aOriginal(t, p) { let i = 0; for (let n = 0; n < p && i < t.length; n++) i += t[i] === '\r' && t[i + 1] === '\n' ? 2 : 1; return i; }
const marcasDe = e => fragmentosDe(e.id).map(f => { const u = ubicar(f); return u && { id: f.id, ini: aCuadro(e.texto, u.ini), fin: aCuadro(e.texto, u.fin), temas: [...f.datos.temas] }; }).filter(Boolean);
function montarMarcas(txt, iniciales, alCambiar) {
  let ms = structuredClone(iniciales), antes = txt.value, desde = null;
  const capa = $('#capa'), boton = $('#btnMarca'); boton.hidden = false;
  const pintar = () => {
    const t = txt.value, v = ms.filter(m => !m.muerta);
    if (desde !== null && txt.selectionEnd > desde) v.push({ ini: desde, fin: txt.selectionEnd, temas: [] });
    if (v.length) { pintarMarcado(capa, t, v); capa.hidden = false; } else { capa.replaceChildren(); capa.hidden = true; }
    boton.classList.toggle('act', desde !== null);
    boton.setAttribute('aria-pressed', desde !== null);
  };
  // Al cambiar el texto, las marcas se mueven con él
  const mover = () => {
    const b = txt.value, a = antes; if (a === b) return; antes = b;
    const tope = Math.min(a.length, b.length); let p = 0, s = 0;
    // Con letras repetidas, el cursor dice dónde se ha escrito de verdad
    const cur = Math.max(0, Math.min(tope, b.length >= a.length ? txt.selectionEnd - (b.length - a.length) : txt.selectionEnd));
    while (p < cur && a[p] === b[p]) p++;
    while (s < tope - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
    const fa = a.length - s, fb = b.length - s, d = b.length - a.length;
    for (const m of ms) {
      if (m.muerta) { const i = b.indexOf(m.muerta); if (i >= 0) { m.ini = i; m.fin = i + m.muerta.length; delete m.muerta; } continue; }
      const cita = a.slice(m.ini, m.fin);
      if (m.fin <= p) continue;
      if (m.ini >= fa) { m.ini += d; m.fin += d; continue; }
      const fin = m.fin >= fa ? m.fin + d : p, ini = m.ini <= p ? m.ini : fb;
      if (fin <= ini) m.muerta = cita; else { m.ini = ini; m.fin = fin; }
    }
    if (desde !== null && desde > p) desde = desde >= fa ? desde + d : p;
  };
  txt.addEventListener('input', () => { mover(); pintar(); });
  txt.addEventListener('keyup', () => desde !== null && pintar()); txt.addEventListener('click', () => desde !== null && pintar());
  boton.onpointerdown = boton.onmousedown = ev => ev.preventDefault(); // no cierra el teclado ni pierde la selección
  boton.onclick = async () => {
    const a = txt.selectionStart, b = txt.selectionEnd;
    let r = null;
    if (a !== b) r = { ini: a, fin: b };
    else if (desde !== null) r = { ini: Math.min(desde, a), fin: Math.max(desde, a) };
    else {
      const m = ms.find(x => !x.muerta && a > x.ini && a < x.fin);
      if (m) { const ts = await elegirTemas(m.temas, true); if (ts) { if (ts.length) m.temas = ts; else ms = ms.filter(x => x !== m); pintar(); alCambiar(); } return; }
      desde = a; pintar(); aviso('La marca empieza aquí. Toca otra vez el marcador donde termine'); return;
    }
    r = recortar(txt.value, r.ini, r.fin);
    if (r.fin <= r.ini) { desde = null; pintar(); aviso('Marca cancelada'); return; }
    const ts = await elegirTemas();
    if (!txt.isConnected) return;
    desde = null;
    if (ts?.length) { const ya = ms.find(m => !m.muerta && m.ini === r.ini && m.fin === r.fin); if (ya) ya.temas = [...new Set([...ya.temas, ...ts])]; else ms.push({ ...r, temas: ts }); alCambiar(); aviso('Marcado'); }
    pintar();
  };
  pintar();
  return { lista: () => structuredClone(ms) };
}
async function guardarMarcas(e, ms) {
  const previas = new Map(fragmentosDe(e.id).map(f => [f.id, f])), t = String(e.texto || ''), cr = t.includes('\r\n');
  for (const m of ms) {
    if (m.muerta) continue;
    const ini = cr ? aOriginal(t, m.ini) : m.ini, fin = cr ? aOriginal(t, m.fin) : m.fin, r = recortar(t, ini, fin), f = previas.get(m.id);
    previas.delete(m.id);
    if (r.fin <= r.ini) { if (f) await guardarFila(f, { borrado: true }); continue; }
    if (!f) { await crearFragmento(e, r.ini, r.fin, m.temas); continue; }
    const texto = t.slice(r.ini, r.fin);
    if (f.texto !== texto || f.fecha !== e.fecha || f.datos.ini !== r.ini || f.datos.fin !== r.fin || String(f.datos.temas) !== String(m.temas)) await guardarFila(f, { texto, fecha: e.fecha, datos: { ...f.datos, ...r, temas: m.temas } });
  }
  // Marcas quitadas, o cuyo texto ha borrado el usuario. Las que ya estaban sin localizar se quedan
  for (const f of previas.values()) if (ms.some(m => m.id === f.id) || ubicar(f)) await guardarFila(f, { borrado: true });
}

/* ---- marcar al releer ---- */
function montarLectura(e, irA) {
  const el = $('#pTexto'), t = String(e.texto), caja = el.parentElement;
  let modo = false, sel = null, elegidos = new Set(), barra = null;
  const actuales = () => fragmentosDe(e.id).map(f => ({ ...ubicar(f), id: f.id, temas: f.datos.temas })).filter(m => m.fin);
  const pintar = () => pintarMarcado(el, t, actuales());
  const parrafos = [...t.matchAll(/[^\r\n]+/g)].map(m => ({ ini: m.index, fin: m.index + m[0].length })).filter(p => t.slice(p.ini, p.fin).trim());
  const pintarModo = () => {
    const fr = document.createDocumentFragment(); let u = 0;
    parrafos.forEach((p, i) => { fr.append(t.slice(u, p.ini)); const s = document.createElement('span'); s.className = 'par' + (elegidos.has(i) ? ' si' : ''); s.dataset.i = i; s.textContent = t.slice(p.ini, p.fin); fr.append(s); u = p.fin; });
    fr.append(t.slice(u)); el.replaceChildren(fr); pintarBarra();
  };
  const pintarBarra = () => {
    $('span', barra).textContent = sel ? 'Trozo seleccionado' : elegidos.size ? elegidos.size + (elegidos.size === 1 ? ' párrafo' : ' párrafos') : 'Toca párrafos, o mantén pulsado para elegir un trozo';
    $('.prim', barra).disabled = !sel && !elegidos.size;
  };
  const salir = () => { modo = false; sel = null; elegidos.clear(); barra?.remove(); barra = null; delete caja.dataset.marcando; $('#marcar').hidden = false; document.removeEventListener('selectionchange', mirar); getSelection()?.removeAllRanges(); pintar(); };
  function mirar() {
    if (!el.isConnected) { document.removeEventListener('selectionchange', mirar); return; }
    const s = getSelection(); let n = null;
    if (s.rangeCount && !s.isCollapsed && el.contains(s.anchorNode) && el.contains(s.focusNode)) {
      const r = s.getRangeAt(0), q = document.createRange(); q.selectNodeContents(el); q.setEnd(r.startContainer, r.startOffset);
      const ini = q.toString().length; n = recortar(t, ini, ini + r.toString().length); if (n.fin <= n.ini) n = null;
    }
    sel = n; pintarBarra();
  }
  $('#marcar').onclick = () => {
    modo = true; caja.dataset.marcando = 1; $('#marcar').hidden = true;
    barra = document.createElement('div'); barra.className = 'barramarca'; barra.innerHTML = '<span></span><button type="button">Cancelar</button><button type="button" class="prim">Elegir tema</button>';
    vista().appendChild(barra);
    const [no, si] = $$('button', barra); si.onpointerdown = si.onmousedown = ev => ev.preventDefault(); no.onclick = salir;
    si.onclick = async () => {
      const rs = [];
      if (sel) rs.push(sel);
      else for (const i of [...elegidos].sort((a, b) => a - b)) { const u = rs[rs.length - 1]; if (u && u.i === i - 1) { u.fin = parrafos[i].fin; u.i = i; } else rs.push({ ...parrafos[i], i }); }
      const ts = await elegirTemas(); if (!ts?.length || !el.isConnected) return;
      for (const r of rs) await crearFragmento(e, r.ini, r.fin, ts);
      salir(); aviso(rs.length === 1 ? 'Marcado' : rs.length + ' fragmentos marcados');
    };
    document.addEventListener('selectionchange', mirar); pintarModo();
  };
  el.onclick = async ev => {
    if (modo) { const p = ev.target.closest('.par'); if (!p || sel) return; const i = +p.dataset.i; elegidos.has(i) ? elegidos.delete(i) : elegidos.add(i); p.classList.toggle('si', elegidos.has(i)); pintarBarra(); return; }
    const m = ev.target.closest('mark[data-f]'); if (!m || !getSelection().isCollapsed) return;
    const f = S.entradas.get(m.dataset.f), ts = await elegirTemas(f.datos.temas, true);
    if (ts) { await ponerTemas(f, ts); if (el.isConnected) pintar(); }
  };
  pintar();
  if (irA) requestAnimationFrame(() => { const m = $(`mark[data-f="${CSS.escape(irA)}"]`, el); m?.scrollIntoView({ block: 'center' }); });
}

/* ---- sección Temas ---- */
function vTemas() {
  poner('Temas', `<button class="nuevo" id="nt">＋ Nuevo tema</button>
    <div class="rejilla" style="margin-top:16px">${temas().map(t => { const fs = fragmentosTema(t.id); return `<a class="tesela tema" style="--h:${+t.datos.h || 0}" href="#/tema/${esc(t.id)}"><b>${esc(t.datos.nombre)}</b><span>${fs.length} ${fs.length === 1 ? 'fragmento' : 'fragmentos'}</span></a>`; }).join('') || '<p class="vacio">Aún no hay temas. Crea uno aquí, o marca un trozo con el marcador al escribir o al releer.</p>'}</div>`, { tab: 'temas' });
  $('#nt').onclick = async () => { const v = await pedirNombre('Nuevo tema', 'Nombre del tema'); if (v) location.hash = '#/tema/' + crearTema(v).id; };
}
function vTema(id) {
  const t = S.entradas.get(id);
  if (!t || t.borrado) { poner('Tema', '<p class="vacio">No encuentro este tema.</p>', { atras: true, tab: 'temas' }); return; }
  let viejo = sessionStorage.getItem('tema_orden') === 'viejo';
  poner(t.datos.nombre, `<div class="fila"><button id="buscarA">Buscar más</button><button id="copiarT">Copiar todo</button></div>
    <div id="tl"></div><p class="mute peq" id="quedan" hidden></p>
    <div class="fila" style="margin:10px 0"><span class="mute peq" id="nf"></span><button class="chip" id="ord" style="flex:none"></button></div>
    <div id="fs"></div>
    <details class="card"><summary>Editar tema</summary><label for="ten">Nombre</label><input id="ten" value="${esc(t.datos.nombre)}">
      <div class="fila" style="margin-top:10px"><button id="teg">Guardar nombre</button><button id="teb" class="peligro">Borrar tema</button></div><p class="mute peq">Al borrar un tema se quitan sus marcas. Tus entradas no cambian.</p></details>`, { atras: true, tab: 'temas' });
  const lista = () => { const l = fragmentosTema(id); return viejo ? l.reverse() : l; };
  // Días distintos con fragmentos en cada mes, desde el primero hasta hoy
  const lineaTema = l => {
    const dias = new Set(l.map(f => entradaDe(f).fecha)), ms = [...dias].map(f => f.slice(0, 7)).sort(); if (ms.length < 2) { $('#tl').innerHTML = ''; return; }
    const todos = []; for (let d = fechaDe(ms[0] + '-01'), fin = diaDiario().slice(0, 7); iso(d).slice(0, 7) <= fin; d.setMonth(d.getMonth() + 1)) todos.push(iso(d).slice(0, 7));
    const ver = todos.slice(-24), n = ver.map(m => ms.filter(x => x === m).length), mx = Math.max(...n, 1);
    $('#tl').innerHTML = `<div class="card"><div class="tlinea" role="img" aria-label="Días con fragmentos por mes">${ver.map((m, i) => `<div title="${MESES[+m.slice(5) - 1]} ${m.slice(0, 4)}: ${n[i]}"><i style="height:${n[i] ? Math.max(8, n[i] / mx * 56) : 2}px" class="${n[i] ? 'si' : ''}"></i></div>`).join('')}</div><div class="tpie"><span>${MESES[+ver[0].slice(5) - 1].slice(0, 3)} ${ver[0].slice(0, 4)}</span><span>${diasTxt(dias.size)} con este tema</span><span>${MESES[+ver[ver.length - 1].slice(5) - 1].slice(0, 3)} ${ver[ver.length - 1].slice(0, 4)}</span></div></div>`;
    $('#tl').style.setProperty('--h', +t.datos.h || 0);
  };
  const cs = norm(t.datos.palabras).split(',').map(x => x.trim()).filter(x => x.length > 1);
  setTimeout(() => { // aparte, para que la pantalla salga sin esperar
    if (!cs.length || !$('#quedan')) return; const fs = fragmentosTema(id); let n = 0;
    for (const e of vivas()) for (const m of String(e.texto || '').matchAll(/[^\r\n]+/g)) if (cs.some(c => norm(m[0]).includes(c)) && !fs.some(f => { if (f.datos.entrada !== e.id) return false; const u = ubicar(f); return u && u.ini < m.index + m[0].length && u.fin > m.index; })) n++;
    if (n) { $('#quedan').hidden = false; $('#quedan').innerHTML = `<a href="#/tema/${esc(id)}/buscar">${n} ${n === 1 ? 'párrafo más tiene' : 'párrafos más tienen'} tus palabras y no ${n === 1 ? 'está' : 'están'} en el tema</a>`; }
  }, 60);
  const pintar = () => {
    const l = lista(); lineaTema(l); $('#nf').textContent = l.length + (l.length === 1 ? ' fragmento' : ' fragmentos'); $('#ord').textContent = viejo ? 'Más antiguos primero' : 'Más recientes primero';
    $('#fs').innerHTML = l.map(f => { const otros = f.datos.temas.filter(x => x !== id).map(x => S.entradas.get(x)).filter(x => x && !x.borrado);
      return `<div class="card frag" style="--h:${+t.datos.h || 0}" data-f="${esc(f.id)}"><div class="t"><a href="#/entrada/${esc(f.datos.entrada)}?f=${esc(f.id)}"><b>${esc(tituloFecha(entradaDe(f).fecha))}</b></a><button type="button" class="chip" data-ed aria-label="Cambiar los temas de este fragmento">${IC.marca}</button></div><p class="texto"></p>
        ${otros.length ? `<div class="chips">${otros.map(o => `<a class="chip tm" style="--h:${+o.datos.h || 0}" href="#/tema/${esc(o.id)}">${esc(o.datos.nombre)}</a>`).join('')}</div>` : ''}${ubicar(f) ? '' : '<p class="mute peq">Este trozo ya no está igual en la entrada; se muestra como lo marcaste.</p>'}</div>`; }).join('') || '<p class="vacio">Sin fragmentos todavía.</p>';
    $$('[data-f]', $('#fs')).forEach((c, i) => { $('.texto', c).textContent = l[i].texto; });
  };
  pintar();
  $('#ord').onclick = () => { viejo = !viejo; sessionStorage.setItem('tema_orden', viejo ? 'viejo' : ''); pintar(); };
  $('#fs').onclick = async ev => { if (!ev.target.closest('[data-ed]')) return; const f = S.entradas.get(ev.target.closest('[data-f]').dataset.f), ts = await elegirTemas(f.datos.temas, true); if (ts) { await ponerTemas(f, ts); if ($('#fs')) pintar(); } };
  $('#buscarA').onclick = () => location.hash = '#/tema/' + id + '/buscar';
  $('#copiarT').onclick = () => copiarTexto([t.datos.nombre, ...lista().map(f => tituloFecha(entradaDe(f).fecha) + '\n' + f.texto)].join('\n\n'));
  $('#teg').onclick = async () => { const v = $('#ten').value.trim(); if (!v) return; const x = S.entradas.get(id); await guardarFila(x, { datos: { ...x.datos, nombre: v } }); aviso('Guardado'); vTema(id); };
  seguro($('#teb'), async () => {
    for (const f of deTipo('fragmento').filter(f => f.datos.temas.includes(id))) await ponerTemas(f, f.datos.temas.filter(x => x !== id));
    await guardarFila(S.entradas.get(id), { borrado: true }); aviso('Tema borrado'); location.replace('#/temas');
  });
}
/** Busca párrafos por palabras. Las comas separan alternativas: vale con que aparezca una */
function vTemaBuscar(id) {
  const t = S.entradas.get(id); if (!t || t.borrado) { location.replace('#/temas'); return; }
  let limite = 40, res = [];
  poner(t.datos.nombre, `<label for="bp" style="margin-top:0">Palabras, separadas por comas</label><input type="search" id="bp" value="${esc(t.datos.palabras || '')}" autocomplete="off" autocapitalize="off">
    <p class="mute peq" id="bn">Salen los párrafos en los que aparece alguna. Tú decides cuáles van al tema.</p><div id="br"></div>`, { atras: true, tab: 'temas' });
  const claves = () => norm($('#bp').value).split(',').map(x => x.trim()).filter(x => x.length > 1);
  const buscar = () => {
    const cs = claves(); res = [];
    if (cs.length) for (const e of ordenadas()) for (const m of String(e.texto || '').matchAll(/[^\r\n]+/g)) { const h = norm(m[0]); if (cs.some(c => h.includes(c))) res.push({ e, ...recortar(e.texto, m.index, m.index + m[0].length) }); }
    pintar();
  };
  const suyo = r => fragmentosDe(r.e.id).find(f => { if (!f.datos.temas.includes(id)) return false; const u = ubicar(f); return u && u.ini < r.fin && u.fin > r.ini; });
  const resaltar = (el, s, cs) => {
    const h = norm(s); if (h.length !== s.length) { el.textContent = s; return; }
    const ms = []; for (const c of cs) for (let i = h.indexOf(c); i >= 0; i = h.indexOf(c, i + c.length)) ms.push({ ini: i, fin: i + c.length, temas: [id] });
    pintarMarcado(el, s, ms);
  };
  const pintar = () => {
    const cs = claves();
    $('#bn').textContent = cs.length ? res.length + (res.length === 1 ? ' párrafo' : ' párrafos') : 'Salen los párrafos en los que aparece alguna. Tú decides cuáles van al tema.';
    $('#br').innerHTML = res.slice(0, limite).map((r, i) => { const s = suyo(r); return `<div class="card frag" style="--h:${+t.datos.h || 0}"><div class="t"><a href="#/entrada/${esc(r.e.id)}"><b>${esc(tituloFecha(r.e.fecha))}</b></a><button type="button" class="chip" data-r="${i}" aria-pressed="${!!s}">${s ? '✓ En el tema' : '＋ Añadir'}</button></div><p class="texto"></p></div>`; }).join('') + (res.length > limite ? '<button id="mas" style="width:100%">Ver más</button>' : '');
    $$('.texto', $('#br')).forEach((p, i) => resaltar(p, res[i].e.texto.slice(res[i].ini, res[i].fin), cs));
    $('#mas') && ($('#mas').onclick = () => { limite += 40; pintar(); });
  };
  const recordar = () => { const x = S.entradas.get(id); if (x && !x.borrado && x.datos.palabras !== $('#bp').value) guardarFila(x, { datos: { ...x.datos, palabras: $('#bp').value } }); };
  let tt; $('#bp').addEventListener('input', () => { clearTimeout(tt); tt = setTimeout(() => { limite = 40; if ($('#bp')) buscar(); }, 250); });
  $('#bp').addEventListener('change', recordar);
  $('#br').addEventListener('click', async ev => {
    const b = ev.target.closest('[data-r]'); if (!b) return; const r = res[+b.dataset.r], s = suyo(r);
    if (s) await ponerTemas(s, s.datos.temas.filter(x => x !== id)); else await crearFragmento(r.e, r.ini, r.fin, [id]);
    const si = !!suyo(r); b.setAttribute('aria-pressed', si); b.textContent = si ? '✓ En el tema' : '＋ Añadir';
  });
  if ($('#bp').value) buscar(); else $('#bp').focus();
}

/* ---- Listas: ideas propias que cambian con el tiempo ----
   Cada idea guarda desde cuándo está, sus versiones anteriores y, si ya no vale, hasta cuándo valió. */
const listas = () => deTipo('lista').sort(porNombre);
const ideasDe = id => deTipo('idea').filter(i => i.datos.lista === id).sort((a, b) => (b.datos.orden || 0) - (a.datos.orden || 0));
/** Texto que tenía la idea al final de un día, o null si no estaba en la lista */
function ideaEn(i, f) {
  const d = i.datos; if (d.desde > f || (d.fin && d.fin <= f)) return null;
  if (d.v <= f) return i.texto;
  return [...(d.antes || [])].reverse().find(a => a.desde <= f)?.texto ?? null;
}
const corta = f => tituloFecha(f).slice(2);
function vListas() {
  poner('Listas', `<button class="nuevo" id="nl">＋ Nueva lista</button>
    <div style="margin-top:12px">${listas().map(l => { const is = ideasDe(l.id), v = is.filter(i => !i.datos.fin), u = is.map(i => [i.datos.v, i.datos.fin || ''].sort().pop()).sort().pop(); return `<a class="card ent" href="#/lista/${esc(l.id)}"><div class="t"><b>${esc(l.datos.nombre)}</b><span class="mute peq">${v.length}</span></div>${l.datos.desc ? `<p>${esc(l.datos.desc)}</p>` : ''}${u ? `<p>Último cambio: ${corta(u)}</p>` : ''}</a>`; }).join('') || '<p class="vacio">Aún no hay listas. Crea la primera con el nombre que quieras.</p>'}</div>`, { tab: 'listas' });
  $('#nl').onclick = async () => { const v = await pedirNombre('Nueva lista', 'Nombre de la lista'); if (v) location.hash = '#/lista/' + guardarYa(nuevaFila('lista', diaDiario(), { nombre: v, desc: '' })).id; };
}
function vLista(id) {
  const l = S.entradas.get(id);
  if (!l || l.borrado) { poner('Lista', '<p class="vacio">No encuentro esta lista.</p>', { atras: true, tab: 'listas' }); return; }
  const hoy = diaDiario(), claveB = 'borrador:lista:' + id; let abierta = null, modo = '', dia = '';
  poner(l.datos.nombre, `${l.datos.desc ? '<p class="mute" id="ld" style="margin-top:0;white-space:pre-wrap"></p>' : ''}
    <form class="card" id="ni"><textarea id="nit" rows="2" placeholder="Escribe algo nuevo" aria-label="Escribe algo nuevo"></textarea>
      <div class="fila" style="margin-top:8px"><input type="date" id="nif" value="${hoy}" max="${hoy}" aria-label="Desde cuándo"><button class="prim">Añadir</button></div></form>
    <div id="is"></div>
    <div class="card"><label for="ldia" style="margin-top:0">Ver cómo era esta lista el día</label><div class="fila"><input type="date" id="ldia" max="${hoy}"><button type="button" id="lhoy" hidden style="flex:none">Volver a hoy</button></div></div>
    <div class="fila"><button id="lcop">Copiar lista</button></div>
    <details class="card" style="margin-top:12px"><summary>Editar lista</summary><label for="len">Nombre</label><input id="len" value="${esc(l.datos.nombre)}"><label for="led">Para qué es (opcional)</label><textarea id="led" rows="2">${esc(l.datos.desc)}</textarea>
      <div class="fila" style="margin-top:10px"><button id="leg">Guardar</button><button id="leb" class="peligro">Borrar lista</button></div></details>`, { atras: true, tab: 'listas' });
  if ($('#ld')) $('#ld').textContent = l.datos.desc;
  $('#nit').value = localStorage.getItem(claveB) || '';
  $('#nit').addEventListener('input', () => localStorage.setItem(claveB, $('#nit').value));
  const tarjeta = i => {
    const d = i.datos, ab = abierta === i.id, n = (d.antes || []).length;
    return `<div class="card idea${d.fin ? ' fin' : ''}" data-i="${esc(i.id)}">${ab && modo ? `<textarea data-ed rows="3" aria-label="Texto"></textarea><div class="fila" style="margin-top:8px"><button type="button" data-a="no">Cancelar</button><button type="button" class="prim" data-a="guardar">Guardar</button></div>`
      : `<button type="button" class="abrir" aria-expanded="${ab}"><span class="texto"></span><small class="mute">${d.fin ? corta(d.desde) + ' – ' + corta(d.fin) : 'Desde el ' + corta(d.desde)}${n ? ` · ha cambiado ${n === 1 ? 'una vez' : n + ' veces'}` : ''}</small></button>
        ${ab ? `${n ? `<div class="antes">${d.antes.map(a => `<div><small class="mute">${corta(a.desde)} – ${corta(a.hasta)}</small><p class="texto"></p></div>`).reverse().join('')}</div>` : ''}
        <div class="fila accs">${d.fin ? '<button type="button" data-a="vuelve">Vuelve a ser así</button>' : '<button type="button" data-a="cambio">Ha cambiado</button><button type="button" data-a="fin">Ya no es así</button><button type="button" data-a="sube">Subir</button><button type="button" data-a="baja">Bajar</button>'}<button type="button" data-a="corregir">Corregir</button><button type="button" class="peligro" data-a="borrar">Borrar</button></div>` : ''}`}</div>`;
  };
  const poneTextos = () => $$('[data-i]', $('#is')).forEach(c => {
    const i = S.entradas.get(c.dataset.i); if ($('[data-ed]', c)) { $('[data-ed]', c).value = i.texto; return; }
    $('.abrir .texto', c).textContent = i.texto; [...(i.datos.antes || [])].reverse().forEach((a, n) => { const p = $$('.antes .texto', c)[n]; if (p) p.textContent = a.texto; });
  });
  const pintar = () => {
    $('#ni').hidden = !!dia; $('#lhoy').hidden = !dia;
    const is = ideasDe(id);
    if (dia) {
      const l = is.map(i => ideaEn(i, dia)).filter(x => x !== null);
      $('#is').innerHTML = `<h2>${esc(tituloFecha(dia))}</h2>` + (l.map(() => '<div class="card"><p class="texto"></p></div>').join('') || '<p class="vacio">Ese día no había nada en esta lista.</p>');
      $$('.texto', $('#is')).forEach((p, n) => { p.textContent = l[n]; }); return;
    }
    const v = is.filter(i => !i.datos.fin), f = is.filter(i => i.datos.fin).sort((a, b) => b.datos.fin.localeCompare(a.datos.fin)), abf = $('#is details')?.open;
    $('#is').innerHTML = v.map(tarjeta).join('') + (f.length ? `<details class="yano"${abf || f.some(i => i.id === abierta) ? ' open' : ''}><summary>Ya no es así (${f.length})</summary>${f.map(tarjeta).join('')}</details>` : '');
    poneTextos();
  };
  pintar();
  $('#ni').onsubmit = async ev => {
    ev.preventDefault(); const t = $('#nit').value; if (!t.trim()) { aviso('Escribe algo primero'); $('#nit').focus(); return; } const f = $('#nif').value || hoy;
    $('#nit').value = ''; $('#nif').value = hoy; // antes de guardar, para no borrar lo que se escriba mientras tanto
    await guardarFila(nuevaFila('idea', f, { lista: id, desde: f, v: f, antes: [], fin: '', orden: Date.now() }, t));
    if (localStorage.getItem(claveB) === t) localStorage.removeItem(claveB); if ($('#nit')) pintar();
  };
  $('#is').addEventListener('click', async ev => {
    const c = ev.target.closest('[data-i]'); if (!c) return; const i = S.entradas.get(c.dataset.i), d = i.datos;
    if (ev.target.closest('.abrir')) { abierta = abierta === i.id ? null : i.id; modo = ''; pintar(); return; }
    const b = ev.target.closest('[data-a]'), a = b?.dataset.a; if (!a) return;
    if (a === 'cambio' || a === 'corregir') { modo = a; pintar(); $('[data-ed]', $('#is')).focus(); return; }
    if (a === 'guardar') {
      const t = $('[data-ed]', c).value; if (!t.trim()) { aviso('Está vacío'); return; }
      if (t !== i.texto) await guardarFila(i, modo === 'cambio' ? { texto: t, datos: { ...d, antes: [...(d.antes || []), { texto: i.texto, desde: d.v, hasta: hoy }], v: hoy } } : { texto: t });
      modo = '';
    } else if (a === 'no') modo = '';
    else if (a === 'fin') await guardarFila(i, { datos: { ...d, fin: hoy } });
    else if (a === 'vuelve') await guardarFila(i, { datos: { ...d, fin: '', antes: d.fin < hoy ? [...(d.antes || []), { texto: i.texto, desde: d.v, hasta: d.fin }] : d.antes, v: d.fin < hoy ? hoy : d.v } });
    else if (a === 'sube' || a === 'baja') { const v = ideasDe(id).filter(x => !x.datos.fin), n = v.indexOf(i), o = v[n + (a === 'sube' ? -1 : 1)]; if (!o) return; await guardarFila(i, { datos: { ...d, orden: o.datos.orden } }); await guardarFila(o, { datos: { ...o.datos, orden: d.orden } }); }
    else if (a === 'borrar') { if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro?'; return; } await guardarFila(i, { borrado: true }); }
    if ($('#is')) pintar();
  });
  $('#ldia').onchange = () => { dia = $('#ldia').value; if (dia >= hoy) dia = ''; pintar(); };
  $('#lhoy').onclick = () => { dia = ''; $('#ldia').value = ''; pintar(); };
  $('#lcop').onclick = () => { const is = ideasDe(id); copiarTexto([l.datos.nombre + (dia ? ' · ' + corta(dia) : ''), ...(dia ? is.map(i => ideaEn(i, dia)).filter(x => x !== null) : is.filter(i => !i.datos.fin).map(i => i.texto + ' (desde el ' + corta(i.datos.desde) + ')'))].join('\n\n')); };
  $('#leg').onclick = async () => { const n = $('#len').value.trim(); if (!n) return; const x = S.entradas.get(id); await guardarFila(x, { datos: { ...x.datos, nombre: n, desc: $('#led').value } }); aviso('Guardado'); vLista(id); };
  seguro($('#leb'), async () => { for (const i of ideasDe(id)) await guardarFila(i, { borrado: true }); await guardarFila(S.entradas.get(id), { borrado: true }); aviso('Lista borrada'); location.replace('#/listas'); });
}

/* ---- Cuestionarios ----
   Las preguntas están en Items. Las del test original no llevan prefijo; las demás, "q:<cuestionario>:" */
const cuest = id => {
  const f = S.entradas.get('cuestionario-' + id); if (f?.borrado || (!f && id !== 'test')) return null;
  const d = f?.datos || { nombre: 'Test de interacciones', desc: 'Una interacción del día' };
  return { id, nombre: d.nombre || '', desc: d.desc || '', activo: d.activo !== false };
};
const cuests = () => [cuest('test'), ...deTipo('cuestionario').filter(f => f.id !== 'cuestionario-test').sort((a, b) => a.creado.localeCompare(b.creado)).map(f => cuest(f.id.slice(13)))].filter(Boolean);
const itemsDe = id => [...S.items.values()].filter(it => id === 'test' ? !it.id.startsWith('q:') : it.id.startsWith('q:' + id + ':')).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
const opcionesDe = it => it.type === 'yesno' ? ['Sí', 'No'] : String(it.options || '').split(String(it.options || '').includes('\n') ? '\n' : ',').map(s => s.trim()).filter(Boolean);
async function guardarCuest(id, d, borrado = false) {
  const f = S.entradas.get('cuestionario-' + id) || filaVacia('cuestionario-' + id, 'cuestionario', diaDiario());
  await guardarFila(f, { datos: { ...f.datos, ...d }, borrado });
}
function vCuestionarios() {
  poner('Cuestionarios', `<button class="nuevo" id="nc">＋ Nuevo cuestionario</button>
    <div style="margin-top:12px">${cuests().map(c => { const n = itemsDe(c.id).filter(i => i.active !== false).length, r = vivas().filter(e => e.tipo === 'test' && (e.datos?.c || 'test') === c.id).length;
      return `<div class="card"><b>${esc(c.nombre || 'Sin nombre')}</b><p class="mute peq" style="margin:2px 0 8px">${n} ${n === 1 ? 'pregunta' : 'preguntas'} · ${r === 1 ? 'respondido 1 vez' : `respondido ${r} veces`}${c.activo ? '' : ' · oculto'}</p><div class="fila"><a class="boton" href="#/escribir?tipo=test&c=${encodeURIComponent(c.id)}">Responder</a><a class="boton" href="#/items/${esc(c.id)}">Editar</a></div></div>`; }).join('')}</div>`, { atras: true, tab: 'mas' });
  $('#nc').onclick = async () => { const v = await pedirNombre('Nuevo cuestionario', 'Nombre del cuestionario'); if (!v) return; const id = rid(); guardarYa({ ...filaVacia('cuestionario-' + id, 'cuestionario', diaDiario()), datos: { nombre: v, desc: '', activo: true } }); location.hash = '#/items/' + id; };
}
function vMas() {
  poner('Más', `<div class="rejilla">${[['compartir', 'Compartir', IC.enviar], ['comparar', 'Comparar', IC.balanza], ['graficas', 'Gráficas', IC.grafica], ['sucesos', 'Sucesos', IC.suceso], ['notas', 'Notas', IC.nota], ['cuestionarios', 'Cuestionarios', IC.test], ['medidas', 'Qué registro cada día', IC.medir], ['ajustes', 'Ajustes', IC.ajustes]].map(([h, n, i]) => `<a class="tesela" href="#/${h}">${i}<b>${n}</b></a>`).join('')}</div>`, { tab: 'mas' });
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

async function vEditor(tipo, id, fechaPedida, cid = 'test') {
  const existente = id ? S.entradas.get(id) : null;
  if (id && !existente) { poner('Entrada', '<p class="vacio">No encuentro esta entrada.</p>', {atras:true}); return; }
  if (existente) { tipo = existente.tipo; cid = existente.datos?.c || 'test'; }
  const claveBorrador = 'borrador:' + (existente ? existente.id : 'nueva:' + tipo + (tipo === 'test' && cid !== 'test' ? ':' + cid : '') + (fechaPedida ? ':' + fechaPedida : ''));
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
  const itemsVisibles = itemsDe(cid).filter(it => it.active !== false || resp[it.id]);
  const et = campoEtiquetas(e.etiquetas);

  const bloqueTest = () => itemsVisibles.length ? itemsVisibles.map(it => {
    if (it.type === 'scale') return `<div class="card">${escalaHTML(it.id, it.name || 'Sin nombre', valsTest[it.id], {izq: it.left, der: it.right, anclas: it.anchors || {}, ayuda: it.hint})}</div>`;
    if (it.type === 'choice' || it.type === 'yesno') { const ops = opcionesDe(it); return `<div class="card"><b>${esc(it.name)}</b>${it.hint ? `<div class="mute peq">${esc(it.hint)}</div>` : ''}<div class="chips" data-choice="${esc(it.id)}">${ops.map(o => `<button type="button" class="chip" aria-pressed="${resp[it.id]?.value === o}" data-op="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`; }
    if (it.type === 'number') return `<div class="card"><label for="ti-${esc(it.id)}" style="margin-top:0"><b style="color:var(--ink);font-size:16px">${esc(it.name)}</b>${it.unit ? ' (' + esc(it.unit) + ')' : ''}${it.hint ? ' · ' + esc(it.hint) : ''}</label><input id="ti-${esc(it.id)}" data-ti="${esc(it.id)}" type="number" inputmode="decimal" step="any" value="${esc(resp[it.id]?.value ?? '')}"></div>`;
    return `<div class="card"><label for="ti-${esc(it.id)}" style="margin-top:0"><b style="color:var(--ink);font-size:16px">${esc(it.name)}</b>${it.hint ? ' · ' + esc(it.hint) : ''}</label><textarea id="ti-${esc(it.id)}" data-ti="${esc(it.id)}" rows="2">${esc(resp[it.id]?.value || '')}</textarea></div>`;
  }).join('') : `<p class="mute">Este cuestionario no tiene preguntas todavía. <a href="#/items/${esc(cid)}">Añadirlas</a></p>`;

  const d = e.datos || {};
  const hoja = tipo === 'normal';
  const extras = `<label>Fotos</label><div id="fotos"></div>
      <label class="fila" style="margin-top:6px"><button type="button" id="addFoto">＋ Añadir foto</button></label>
      <input type="file" id="fileFoto" accept="image/*" multiple hidden>
      <label>Registro del día</label><div id="registro"></div>`;
  const avisoBorrador = `${borrador && borrador.id === base.id ? '<p class="mute peq">Borrador recuperado. <button type="button" id="descartar">Descartar borrador</button></p>' : ''}`;
  poner(existente ? 'Editar' : (hoja ? 'Nueva entrada' : nombreTipo({ tipo, datos: { c: cid } })), hoja ? `<form data-editando class="fhoja" autocomplete="off">
    <div class="lienzo"><div id="capa" class="hoja" aria-hidden="true"></div><textarea id="txt" class="hoja" aria-label="Texto"></textarea></div>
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
      <label for="hechos">Después · solo hechos ${existente ? '' : '(puedes rellenarlo más tarde)'}</label><textarea id="hechos" rows="4" placeholder="Qué pasó, sin interpretar">${esc(d.hechos || '')}</textarea>
      <label>La predicción (opcional)</label><div class="fila tres" id="resul">${Object.entries(RESULTADOS).map(([k, n]) => `<button type="button" data-res="${k}" aria-pressed="${d.resultado === k}">${n[0].toUpperCase() + n.slice(1)}</button>`).join('')}</div>`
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
  const marcas = hoja ? montarMarcas(txt, borrador?.id === base.id && borrador.campos._marcas ? borrador.campos._marcas : existente ? marcasDe(existente) : [], () => guardarBorrador()) : null;
  if (hoja) { montarHoja(form, txt); if (!existente) txt.focus(); }
  const reg = montarRegistro($('#registro'), e.fecha, borrador?.id === base.id ? borrador.campos._dia : {});
  if (borrador && !existente) aviso('Borrador recuperado' + (hoja ? ' · en ⓘ puedes descartarlo' : ''));
  const conf = { confianza: d.confianza ?? '', resultado: d.resultado || '' };
  $('#resul') && ($('#resul').onclick = ev => { const b = ev.target.closest('[data-res]'); if (!b) return; conf.resultado = conf.resultado === b.dataset.res ? '' : b.dataset.res; $$('#resul button').forEach(x => x.setAttribute('aria-pressed', x.dataset.res === conf.resultado)); guardarBorrador(); });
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
      c.datos = { ...(e.datos || {}), prediccion: $('#pred').value, confianza: conf.confianza, hechos: $('#hechos').value, resultado: conf.resultado };
      if (c.datos.hechos.trim() && !(e.datos || {}).hechos) c.datos.hechos_el = new Date().toISOString();
      c.estado = c.datos.hechos.trim() ? 'cerrado' : 'abierto';
    }
    if (tipo === 'test') {
      // Lo respondido a preguntas que ya no existen se conserva
      const r = Object.fromEntries(Object.entries(e.datos?.respuestas || {}).filter(([k]) => !itemsVisibles.some(it => it.id === k)));
      for (const it of itemsVisibles) {
        let v;
        if (it.type === 'scale') v = valsTest[it.id];
        else if (it.type === 'choice' || it.type === 'yesno') v = resp[it.id]?.value;
        else v = $(`[data-ti="${CSS.escape(it.id)}"]`)?.value;
        if (v === undefined || v === '' ) continue;
        const antes = e.datos?.respuestas?.[it.id];
        if (antes && String(antes.value) === String(v)) { r[it.id] = antes; continue; } // conserva lo que significaba al responder
        r[it.id] = { name: it.name, type: it.type, left: it.left || '', right: it.right || '', value: it.type === 'scale' || it.type === 'number' ? +v : v, ...(it.type === 'number' && it.unit ? { unit: it.unit } : {}),
          ...(it.type === 'scale' && it.anchors?.[v] ? { anchor: it.anchors[v] } : {}) };
      }
      c.datos = { respuestas: r, c: cid, nombre: nombreTipo({ tipo, datos: { c: cid } }) };
    }
    return c;
  };

  // Borrador continuo: si se cierra la app, no se pierde nada
  let bt = 0;
  const yaBorrador = () => { clearTimeout(bt); bt = 0; if (!form.isConnected) return; try { localStorage.setItem(claveBorrador, JSON.stringify({ id: base.id, campos: { ...recoger(), _dia: reg.cambios(), ...(marcas ? { _marcas: marcas.lista() } : {}) } })); } catch {} };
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
    const obj = { ...e, ...c }; delete obj._dia; delete obj._marcas;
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
    if (marcas) await guardarMarcas(obj, marcas.lista());
    localStorage.removeItem(claveBorrador);
    aviso('Guardada');
    location.replace('#/entrada/' + obj.id);
  });
}

/* ---- Lectura de una entrada ---- */
function vEntrada(id, irA) {
  const e = S.entradas.get(id);
  if (!e || e.borrado) { poner('Entrada', '<p class="vacio">No encuentro esta entrada.</p>', {atras:true}); return; }
  const d = e.datos || {};
  const orden = ordenadas().filter(x => palabrasDe(x) || x.id === e.id || x.tipo === 'test'), pos = orden.indexOf(e), vecinas = [orden[pos + 1], pos > 0 ? orden[pos - 1] : null];
  const otra = e.tipo === 'normal' && !e.texto && (e.fotos || []).length ? vivas().find(x => x.id !== e.id && x.fecha === e.fecha && x.tipo === 'normal' && x.texto) : null;
  poner(tituloFecha(e.fecha), `
    <div class="meta"><span>${esc(fechaLarga(e.fecha))}</span>${e.tipo !== 'normal' ? `<span class="tipo">${esc(nombreTipo(e))}${e.estado === 'abierto' ? ' · abierto' : ''}</span>` : ''}
      ${palabrasDe(e) ? `<span>${nPal(palabrasDe(e))}</span>` : ''}
      ${e.lugar || e.lat ? `<span>📍 ${esc(e.lugar || e.lat + ', ' + e.lon)}</span>` : ''}
      ${e.escrita_el ? `<span>Escrita el ${esc(fechaHora(e.escrita_el))}</span>` : ''}
      ${e.editado && e.editado !== e.creado && e.origen === 'app' ? `<span>Editada el ${esc(fechaHora(e.editado))}</span>` : ''}</div>
    ${e.tipo === 'experimento' ? `<div class="card"><label style="margin-top:0">Antes · predicción</label><p class="texto" id="pPred"></p>
        <label>Confianza</label>${hay(d.confianza) ? `<b>${esc(d.confianza)}</b>/100` : '–'}
        <label>Después · hechos</label>${d.hechos ? '<p class="texto" id="pHechos"></p>' : `<p class="abierto">Abierto. <a href="#/escribir/${esc(e.id)}">Rellenar el después</a></p>`}${d.resultado ? `<p class="sello ${esc(d.resultado)}">La predicción ${RESULTADOS[d.resultado] || ''}</p>` : ''}</div>` : ''}
    ${e.tipo === 'test' ? `<div class="card">${Object.values(d.respuestas || {}).map(a => a.type === 'scale'
        ? `<div class="barra"><span>${esc(a.name)}</span><i><em style="width:${Math.max(0, Math.min(10, +a.value)) * 10}%;${cielo(a.value)}"></em></i><b>${esc(a.value)}</b></div>`
        : `<p class="peq"><span class="mute">${esc(a.name)}:</span> ${esc(a.value)}${a.unit ? ' ' + esc(a.unit) : ''}</p>`).join('') || '<p class="mute">Sin respuestas</p>'}</div>` : ''}
    ${e.texto ? '<div class="card"><button type="button" id="marcar" class="bmarcar">' + IC.marca + 'Marcar</button><p class="texto" id="pTexto"></p></div>' : ''}
    ${(e.fotos || []).map((f, i) => `<img class="foto" data-foto="${esc(f)}" alt="Foto ${i + 1}">`).join('')}
    ${numerosHTML(regDia(e.fecha))}
    <p class="peq"><a href="#/dia/${esc(e.fecha)}">Registro del día</a></p>
    ${(e.etiquetas || []).length ? `<div class="chips" style="margin:12px 0">${e.etiquetas.map(t => `<a class="chip" href="#/historial?etiqueta=${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}</div>` : ''}
    <div class="fila" style="margin-top:16px"><button id="editar">Editar</button><button id="copiar">Copiar</button><button id="borrar" class="peligro">Borrar</button></div>
    ${vecinas.some(Boolean) ? `<div class="vecinas">${vecinas.map((v, i) => v ? `<a href="#/entrada/${esc(v.id)}"><small class="mute">${i ? 'Siguiente' : 'Anterior'}</small><b>${esc(tituloFecha(v.fecha))}</b></a>` : '<span></span>').join('')}</div>` : ''}
    ${otra ? `<button id="pasar" style="width:100%;margin-top:8px">Pasar ${e.fotos.length === 1 ? 'la foto' : 'las fotos'} a la otra entrada de este día</button>` : ''}
  `, { atras: true, tab: 'historial' });
  $$('.vecinas a').forEach(a => a.onclick = ev => { ev.preventDefault(); location.replace(a.getAttribute('href')); });
  if (otra) $('#pasar').onclick = async () => {
    const o = structuredClone(otra), ahora = new Date().toISOString();
    o.fotos = [...(o.fotos || []), ...e.fotos]; o.etiquetas = [...new Set([...(o.etiquetas || []), ...(e.etiquetas || [])])]; o.editado = ahora;
    S.entradas.set(o.id, o); await encolar('entradas', o);
    const v = { ...e, borrado: true, editado: ahora }; S.entradas.set(v.id, v); await encolar('entradas', v);
    aviso('Hecho'); location.replace('#/entrada/' + o.id);
  };
  // textContent: se muestra exactamente lo guardado
  if ($('#pTexto')) montarLectura(e, irA);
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
    <div class="chips" id="tipos" style="margin-top:8px">${[['', 'Todas'], ['normal', 'Entradas'], ['test', 'Cuestionarios'], ['experimento', 'Experimentos'], ['abierto', 'Abiertos']].map(([k, n]) => `<button class="chip" data-k="${k}" aria-pressed="${estado.tipo === k}">${n}</button>`).join('')}</div>
    <div class="chips" id="tags" style="margin-top:6px;max-height:84px;overflow:auto">${tags.map(t => `<button class="chip" data-t="${esc(t)}" aria-pressed="${estado.et === t}">${esc(t)}</button>`).join('')}</div>
    ${temas().length ? `<div class="chips" style="margin-top:6px;max-height:84px;overflow:auto">${temas().map(t => `<a class="chip tm" style="--h:${+t.datos.h || 0}" href="#/tema/${esc(t.id)}">${IC.marca}${esc(t.datos.nombre)}</a>`).join('')}</div>` : ''}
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
  const ops = NUMS.filter(x => medidaActiva(x) || [...rs.values()].some(r => hay(r[x.k])));
  let k = sessionStorage.getItem('cal_k') || 'animo'; if (!ops.some(o => o.k === k)) k = ops[0]?.k;
  poner('Calendario', `<div class="mesnav"><button id="ant" aria-label="Mes anterior">‹</button><b>${MESES[mm - 1]} ${y}</b><button id="sig" aria-label="Mes siguiente"${m >= hoy.slice(0, 7) ? ' disabled' : ''}>›</button></div>
    ${ops.length ? `<select id="calk" aria-label="Dato que se ve en cada día">${ops.map(o => `<option value="${o.k}"${o.k === k ? ' selected' : ''}>${esc(o.n)}${uniP(o)}</option>`).join('')}</select>` : ''}
    <div class="cal" id="cal"></div><p class="cuenta"><b>${diasEscritos(m).size}</b> días escritos este mes <span class="mute">${nNum(diasEscritos().size)} en total</span></p><p class="mute peq">Toca un día para registrar sus datos o ver lo que escribiste. El punto indica que hay una entrada.</p>
    <div class="fila">${m !== hoy.slice(0, 7) ? '<button id="hoyb">Ir a este mes</button>' : ''}<a class="boton" href="#/calendario/${y}">Ver el año</a></div>`, { tab: 'calendario' });
  const pintar = () => {
    const nd = new Date(y, mm, 0).getDate(), hueco = (new Date(y, mm - 1, 1).getDay() + 6) % 7, med = MED[k];
    const max = med?.esc ? 10 : Math.max(1, ...[...rs.values()].map(r => +(r[k] || 0)));
    $('#cal').innerHTML = ['L','M','X','J','V','S','D'].map(l => `<span class="dl">${l}</span>`).join('') + '<i></i>'.repeat(hueco) + Array.from({ length: nd }, (_, i) => {
      const f = m + '-' + String(i + 1).padStart(2, '0'), v = rs.get(f)?.[k], cl = (f === hoy ? ' hoy' : '');
      const dentro = `<span>${i + 1}</span><b>${hay(v) ? esc(v) : ''}</b><em${con.has(f) ? ' class="si"' : ''}></em>`;
      return f > hoy ? `<div class="d fut">${dentro}</div>` : `<a class="d${cl}" href="#/dia/${f}" aria-label="${esc(fechaLarga(f))}${hay(v) ? ', ' + esc(med.n) + ' ' + esc(v) : ''}${con.has(f) ? ', con entrada' : ''}"${hay(v) ? ` style="${cielo(+v / max * 10)}border-color:transparent"` : ''}>${dentro}</a>`;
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
  poner('Qué registro cada día', '<p class="mute peq">Activa lo que quieras apuntar. En las escalas puedes cambiar lo que significa cada número: cuanto más concreto, menos cambia tu criterio con el tiempo.</p><div id="ms"></div>', { atras: true, tab: 'mas' });
  const pintar = () => { $('#ms').innerHTML = MEDIDAS.map(m => `<div class="card" data-m="${m.k}"><label class="op"><span>${esc(m.n)}${m.pal ? '' : uniP(m)}</span><input type="checkbox" data-on${medidaActiva(m) ? ' checked' : ''}></label>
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
    <p>${esc(String(n.texto || '').replace(/\s+/g, ' ').trim().slice(tituloNota(n).length, 200))}</p></a>`).join('') || '<p class="vacio">Sin notas.</p>'}</div>`, { atras: true, tab: 'mas' });
  $('#nuevaNota').onclick = () => location.hash = '#/nota/nueva';
}
function vNota(id) {
  const existente = id !== 'nueva' ? S.notas.get(id) : null;
  if (id !== 'nueva' && !existente) { poner('Nota', '<p class="vacio">No encuentro esta nota.</p>', { atras: true, tab: 'mas' }); return; }
  let b = null; const claveB = 'borrador:nota:' + (existente ? id : 'nueva'); try { b = JSON.parse(localStorage.getItem(claveB) || 'null'); } catch {}
  if (b && !existente && !(b.texto || '').trim()) b = null;
  const n = existente ? structuredClone(existente) : { id: b?.id || rid(), texto: '', etiquetas: [], creado: '', escrita_el: '', editado: '', origen: 'app', borrado: false };
  const et = campoEtiquetas(n.etiquetas);
  poner(existente ? tituloNota(n) : 'Nueva nota', `<form data-editando class="fhoja">
    <textarea id="txt" class="hoja" aria-label="Nota"></textarea><div id="et">${et.html}</div>
    <div id="panel" hidden><p class="mute" id="nPal"></p>${existente?.escrita_el ? `<p class="mute peq">Creada el ${esc(fechaHora(existente.escrita_el))}</p>` : ''}
    ${existente ? '<div class="fila" style="margin-top:10px"><button type="button" id="copiar">Copiar</button><button type="button" id="borrar" class="peligro">Borrar</button></div>' : ''}
    <button type="button" class="prim" id="cerrarPanel">Volver a escribir</button></div>
  </form>`, { atras: true, tab: 'mas', hoja: true });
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
  const out = NUMS.filter(m => medidaActiva(m) || rs.some(r => hay(r[m.k]))).map(m => ({ k: m.k, n: m.n + uniP(m), max: m.esc ? 10 : null, dia: true }));
  out.push({ k: 'confianza', n: 'Confianza (experimentos)', max: 100, u: '', get: e => e.tipo === 'experimento' ? e.datos?.confianza : '' });
  out.push({ k: 'palabras', n: 'Palabras escritas', max: null, suma: true, get: e => palabrasDe(e) || '' });
  const vistos = new Map();
  for (const e of vivas()) for (const [id, a] of Object.entries(e.datos?.respuestas || {})) if (['scale', 'number', 'yesno'].includes(a.type)) vistos.set(id, { t: a.type, n: nombreTipo(e) + ' · ' + (S.items.get(id)?.name || a.name) + (a.type === 'yesno' ? ' (1 = sí)' : a.unit ? ' (' + a.unit + ')' : '') });
  for (const [id, x] of vistos) out.push({ k: 't:' + id, n: x.n, max: x.t === 'scale' ? 10 : x.t === 'yesno' ? 1 : null, u: '', get: e => { const a = e.datos?.respuestas?.[id]; return a?.type === 'yesno' ? (a.value === 'Sí' ? 1 : 0) : a?.value; } });
  return out;
}
/** Palabras elegidas en los últimos 90 días */
function resumenSiento() {
  const desde = masDias(diaDiario(), -89), c = new Map(); let n = 0;
  for (const [f, r] of registros()) if (f >= desde && hay(r.siento)) { n++; for (const w of new Set(lasPalabras(r.siento))) c.set(w, (c.get(w) || 0) + 1); }
  if (!n) return ''; const l = [...c].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es')).slice(0, 10), mx = l[0][1];
  return `<div class="card"><h3>Lo que más he sentido</h3><div class="dosb">${l.map(([w, x]) => `<div><span>${esc(w)}</span><i><em style="width:${x / mx * 100}%;background:${CIELO[grupoDe(w)?.[1] ?? 5]}"></em></i><b>${x}</b><small></small></div>`).join('')}</div><p class="mute peq">Días con cada palabra en los últimos 90, de ${diasTxt(n)} con alguna.</p></div>`;
}
/** Lo que se esperaba frente a lo que pasó, con los experimentos que tienen resultado */
function resumenExp() {
  const l = vivas().filter(e => e.tipo === 'experimento' && RESULTADOS[e.datos?.resultado]); if (!l.length) return '';
  const n = k => l.filter(e => e.datos.resultado === k).length, c = l.filter(e => hay(e.datos.confianza)).map(e => ({ v: +e.datos.confianza }));
  return `<div class="card"><h3>Mis predicciones</h3><div class="tresn"><div><b>${n('si')}</b>se cumplieron</div><div><b>${n('parte')}</b>en parte</div><div><b>${n('no')}</b>no se cumplieron</div></div>${c.length ? `<p class="mute peq">Confianza media al predecir: ${Math.round(mediaDe(c))} de 100, en ${c.length} ${c.length === 1 ? 'experimento' : 'experimentos'}.</p>` : ''}</div>`;
}
function vGraficas() {
  const ss = series();
  const st = { k: sessionStorage.getItem('graf_k') || 'animo', r: sessionStorage.getItem('graf_r') || '90' };
  poner('Gráficas', `<select id="serie" aria-label="Dato">${ss.map(s => `<option value="${esc(s.k)}"${s.k === st.k ? ' selected' : ''}>${esc(s.n)}</option>`).join('')}</select>
    <div class="chips" id="rango" style="margin:8px 0 12px">${[['30', '30 días'], ['90', '3 meses'], ['365', '1 año'], ['0', 'Todo']].map(([k, n]) => `<button class="chip" data-r="${k}" aria-pressed="${st.r === k}">${n}</button>`).join('')}</div>
    <div class="card" id="g"></div><div class="card" id="sem"></div>${resumenSiento()}${resumenExp()}`, { atras: true, tab: 'mas' });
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
    const etiquetasX = [t0, t1].map(t => iso(new Date(t))).map((f, i) => `<text x="${i ? W - R : L}" y="${H - 8}" text-anchor="${i ? 'end' : 'start'}">${tituloFecha(f).slice(2)}</text>`).join('');
    const d = pts.map((p, i) => (i ? 'L' : 'M') + x(p.f).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ');
    $('#g').innerHTML = `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(s.n)}">${ticks}
      <line class="med" x1="${L}" x2="${W - R}" y1="${y(media)}" y2="${y(media)}"/>
      <path class="area" d="${d} L${x(pts[pts.length - 1].f).toFixed(1)} ${H - B} L${x(pts[0].f).toFixed(1)} ${H - B}Z"/><path class="lin" d="${d}"/>${pts.length <= 120 ? pts.map(p => `<circle cx="${x(p.f)}" cy="${y(p.v)}" r="3.2"><title>${tituloFecha(p.f)}: ${+p.v.toFixed(2)}</title></circle>`).join('') : ''}${etiquetasX}</svg>
      <div class="stats"><div><b>${media.toFixed(1)}</b>media</div><div><b>${+Math.min(...pts.map(p => p.v)).toFixed(1)}</b>mín</div><div><b>${+Math.max(...pts.map(p => p.v)).toFixed(1)}</b>máx</div><div><b>${pts.length}</b>días</div></div>`;
    const sem = [1, 2, 3, 4, 5, 6, 0].map(dw => { const vs = pts.filter(p => fechaDe(p.f).getDay() === dw).map(p => p.v); return { dw, n: vs.length, m: vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : null }; });
    $('#sem').innerHTML = `<b class="peq">Media por día de la semana</b>` + sem.map(z => `<div class="barra"><span>${DIAS[z.dw]}</span><i><em style="width:${z.m === null ? 0 : z.m / vmax * 100}%"></em></i><b>${z.m === null ? '–' : z.m.toFixed(1)}</b></div>`).join('');
  };
  $('#serie').onchange = ev => { st.k = ev.target.value; pintar(); };
  $('#rango').onclick = ev => { const b = ev.target.closest('[data-r]'); if (!b) return; st.r = b.dataset.r; $$('#rango .chip').forEach(x => x.setAttribute('aria-pressed', x === b)); pintar(); };
  pintar();
}

/* ---- Comparar: ¿es siempre como ahora? ----
   Solo cuenta lo registrado. No interpreta: dice cuántos días hay detrás de cada frase. */
const MIN_DIAS = 14;
const dec = n => (+n.toFixed(1)).toLocaleString('es-ES');
const diasTxt = n => n + (n === 1 ? ' día' : ' días');
const nombreMed = k => MED[k].n.replace(/ \(.*/, '');
const serieDia = k => [...registros()].filter(([, r]) => hay(r[k]) && !isNaN(+r[k])).map(([f, r]) => ({ f, v: +r[k] })).sort((a, b) => a.f.localeCompare(b.f));
const mediaDe = l => l.reduce((a, p) => a + p.v, 0) / l.length;
const medianaDe = l => { const s = l.map(p => p.v).sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const diasEntre = (a, b) => Math.round((fechaDe(b) - fechaDe(a)) / 864e5);
/** Rachas: cada vez que se bajó a v o menos, cuántos días pasaron hasta registrar un número más alto */
function subidas(l, v) {
  const out = []; let ini = null;
  for (const p of l) { if (p.v <= v) ini ??= p.f; else if (ini) { out.push({ desde: ini, dias: diasEntre(ini, p.f), a: p.v, f: p.f }); ini = null; } }
  return out;
}
function vComparar(kPedida) {
  const ops = NUMS.filter(m => serieDia(m.k).length);
  if (!ops.length) { poner('Comparar', '<p class="vacio">Aún no hay días registrados. Marca tu ánimo en Escribir para empezar.</p>', { atras: true, tab: 'mas' }); return; }
  let k = ops.some(o => o.k === kPedida) ? kPedida : (ops.some(o => o.k === 'animo') ? 'animo' : ops[0].k), con = sessionStorage.getItem('comp_con') || '';
  poner('Comparar', `<select id="ck1" aria-label="Dato">${ops.map(o => `<option value="${o.k}"${o.k === k ? ' selected' : ''}>${esc(o.n)}${uniP(o)}</option>`).join('')}</select><div id="co"></div>`, { atras: true, tab: 'mas' });
  const pintar = () => {
    const m = MED[k], l = serieDia(k), u = l[l.length - 1], hoy = diaDiario(), otros = l.slice(0, -1);
    const mas = otros.filter(p => p.v > u.v).length, igual = otros.filter(p => p.v === u.v).length, menos = otros.length - mas - igual;
    const max = m.esc ? 10 : Math.max(1, ...l.map(p => p.v)), un = uni(m), cuando = u.f === hoy ? 'Hoy' : 'Último día registrado, ' + tituloFecha(u.f);
    const cubos = Array.from({ length: 11 }, (_, i) => l.filter(p => Math.round(p.v / max * 10) === i).length), alto = Math.max(...cubos), cu = Math.round(u.v / max * 10);
    const ult = l.filter(p => diasEntre(p.f, hoy) < 30), ant = l.filter(p => { const d = diasEntre(p.f, hoy); return d >= 30 && d < 60; });
    const ss = m.esc && k !== 'estres' && u.v <= medianaDe(l) ? subidas(otros, u.v) : []; // solo tiene sentido en días bajos
    const ord = ss.map(x => x.dias).sort((a, b) => a - b), pares = ops.filter(o => o.k !== k), extra = grupos(), todos = [...pares.map(o => o.k), ...extra.flatMap(g => g[1].map(o => o[0]))]; if (!todos.includes(con)) con = todos[0] || '';
    $('#co').innerHTML = `
      ${l.length < MIN_DIAS ? `<p class="avisoDatos">Hay ${diasTxt(l.length)} con este dato. Con menos de ${MIN_DIAS}, lo que sale aquí puede cambiar mucho.</p>` : ''}
      <section class="card comp"><p class="mute peq" style="margin:0">${cuando}</p><p class="gordo"><b style="${cielo(u.v / max * 10)}">${dec(u.v)}${un}</b>${m.esc ? `<span>${esc(definicion(k, u.v))}</span>` : ''}</p>
        <div class="hist" role="img" aria-label="Días con cada número">${cubos.map((n, i) => `<div${i === cu ? ' class="yo"' : ''}><small>${n || ''}</small><i style="height:${n ? Math.max(6, n / alto * 92) : 2}px;background:${n ? CIELO[i] : 'var(--line)'}"></i><span>${m.esc ? i : i % 5 ? '' : dec(max * i / 10)}</span></div>`).join('')}</div>
        ${otros.length ? `<div class="tresn"><div><b>${mas}</b>más alto</div><div><b>${igual}</b>igual</div><div><b>${menos}</b>más bajo</div></div><p class="mute peq">Tus otros ${diasTxt(otros.length)} registrados, comparados con ${u.f === hoy ? 'hoy' : 'ese día'}.</p>` : ''}</section>
      ${ss.length ? `<section class="card"><h3>Otras veces en ${dec(u.v)} o menos</h3><p class="linea">${ord.length > 1 ? `Las ${ord.length} veces llegó después un número más alto. Lo normal fue a los <b>${diasTxt(Math.round(medianaDe(ord.map(v => ({ v })))))}</b>; la vez que más tardó, a los <b>${diasTxt(ord[ord.length - 1])}</b>.` : 'Pasó una vez, y después llegó un número más alto.'}</p>
        ${ss.slice(-4).reverse().map(x => `<a class="paso" href="#/dia/${x.desde}"><span>${esc(tituloFecha(x.desde))}</span><span class="mute">${dec(x.a)}, ${diasTxt(x.dias)} después</span></a>`).join('')}<p class="mute peq">Se cuenta hasta el siguiente día registrado, así que pudo ser antes.</p></section>` : ''}
      ${ult.length && ant.length ? `<section class="card"><h3>Últimos 30 días y los 30 anteriores</h3><div class="dosb">${[['Anteriores', ant], ['Últimos', ult]].map(([n, x]) => `<div><span>${n}</span><i><em style="width:${mediaDe(x) / max * 100}%;${cielo(mediaDe(x) / max * 10)}"></em></i><b>${dec(mediaDe(x))}</b><small class="mute">${diasTxt(x.length)}</small></div>`).join('')}</div></section>` : ''}
      ${todos.length ? `<section class="card"><h3>${esc(nombreMed(k))} según otra cosa</h3><select id="ck2" aria-label="Comparar con">${pares.length ? `<optgroup label="Datos del día">${pares.map(o => `<option value="${o.k}"${o.k === con ? ' selected' : ''}>${esc(o.n)}${uniP(o)}</option>`).join('')}</optgroup>` : ''}${extra.map(([t, os]) => `<optgroup label="${t}">${os.map(([v, n]) => `<option value="${esc(v)}"${v === con ? ' selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>`).join('')}</select><div id="cr"></div></section>` : ''}`;
    if (todos.length) { cruce(max); $('#ck2').onchange = ev => { con = ev.target.value; sessionStorage.setItem('comp_con', con); cruce(max); }; }
  };
  // Etiquetas, palabras y sucesos que ya tienen algún día con el dato elegido
  const conDato = () => [...registros()].filter(([, r]) => hay(r[k]) && !isNaN(+r[k]));
  const diasCon = v => { const id = v.slice(2);
    if (v[0] === 'e') return new Set(vivas().filter(e => (e.etiquetas || []).includes(id)).map(e => e.fecha));
    if (v[0] === 'p') return new Set([...registros()].filter(([, r]) => lasPalabras(r.siento).includes(id)).map(([f]) => f));
    return new Set(vecesDe(id).map(x => x.fecha)); };
  const grupos = () => { const fs = new Set(conDato().map(([f]) => f)), si = v => [...diasCon(v)].some(f => fs.has(f));
    return [['Etiquetas', etiquetasUsadas().map(t => ['e:' + t, t])], ['Lo que he sentido', [...new Set([...registros().values()].flatMap(r => lasPalabras(r.siento)))].sort().map(w => ['p:' + w, w])], ['Sucesos', sucesos().map(x => ['s:' + x.id, x.datos.nombre])]].map(([t, l]) => [t, l.filter(([v]) => si(v))]).filter(([, l]) => l.length); };
  const barras = (l, max, pie) => `<div class="dosb" style="margin-top:12px">${l.map(([n, x]) => `<div><span>${esc(n)}</span><i><em style="width:${mediaDe(x) / max * 100}%;${cielo(mediaDe(x) / max * 10)}"></em></i><b>${dec(mediaDe(x))}</b><small class="mute">${diasTxt(x.length)}</small></div>`).join('')}</div><p class="mute peq">${pie} Que vayan juntos no dice cuál causa cuál.</p>`;
  const cruce = max => {
    const nk = esc(nombreMed(k).toLowerCase());
    if (con[1] === ':') {
      const ds = diasCon(con), l = conDato().map(([f, r]) => ({ f, v: +r[k] })), a = l.filter(p => ds.has(p.f)), b = l.filter(p => !ds.has(p.f)), n = con[0] === 's' ? S.entradas.get(con.slice(2)).datos.nombre : con.slice(2);
      $('#cr').innerHTML = a.length < 5 || b.length < 5 ? `<p class="mute peq">Hay ${diasTxt(a.length)} con «${esc(n)}» y ${b.length} sin ello. Hacen falta al menos 5 de cada para compararlos.</p>` : barras([[`Con «${n}»`, a], ['Los demás días', b]], max, `Media de ${nk}.`);
      return;
    }
    const rs = conDato().map(([, r]) => r).filter(r => hay(r[con]) && !isNaN(+r[con])).map(r => ({ v: +r[k], x: +r[con] }));
    const med = rs.length ? medianaDe(rs.map(r => ({ v: r.x }))) : 0, a = rs.filter(r => r.x > med), b = rs.filter(r => r.x <= med), uc = uni(MED[con]);
    $('#cr').innerHTML = a.length < 5 || b.length < 5
      ? `<p class="mute peq">Hay ${diasTxt(rs.length)} con los dos datos y hacen falta al menos 5 altos y 5 bajos para compararlos.</p>`
      : barras([[`${dec(med)}${uc} o menos`, b], [`Más de ${dec(med)}${uc}`, a]], max, `Media de ${nk} con ${esc(nombreMed(con).toLowerCase())} bajo y alto.`);
  };
  $('#ck1').onchange = ev => { k = ev.target.value; history.replaceState(null, '', '#/comparar/' + k); pintar(); };
  pintar();
}

/* ---- Compartir con quien yo quiera (texto tal cual, elegido por el usuario) ---- */
function vCompartir() {
  const hoy = diaDiario(), ult = localStorage.getItem('compartido') || '', P = { entradas: true, dias: true, tests: true, exps: true, listas: false, sucesos: false };
  const st = { desde: ult || masDias(hoy, -7), hasta: hoy, fuera: new Set(), temas: new Set() };
  poner('Compartir', `<p class="mute" style="margin-top:0">Reúne lo que elijas para tu psicóloga, para Claude o para ti. Va escrito tal cual lo escribiste.</p>
    <div class="chips" id="cp">${[...(ult ? [[ult, 'Desde la última vez']] : []), [masDias(hoy, -7), '7 días'], [masDias(hoy, -14), '14 días'], [masDias(hoy, -30), '30 días']].map(([f, n]) => `<button class="chip" data-d="${f}">${n}</button>`).join('')}</div>
    <div class="fila" style="margin-top:10px"><div><label for="cd1" style="margin-top:0">Desde</label><input type="date" id="cd1" max="${hoy}"></div><div><label for="cd2" style="margin-top:0">Hasta</label><input type="date" id="cd2" max="${hoy}"></div></div>
    <div class="card" id="cq" style="margin-top:12px">${[['entradas', 'Entradas'], ['dias', 'Registro de cada día'], ['tests', 'Cuestionarios'], ['exps', 'Experimentos'], ['listas', 'Mis listas, con lo que ha cambiado'], ...(sucesos().length ? [['sucesos', 'Sucesos']] : [])].map(([q, n]) => `<label class="op"><span>${n}</span><input type="checkbox" data-q="${q}"${P[q] ? ' checked' : ''}></label>`).join('')}
      ${temas().length ? `<p class="mute peq" style="margin:10px 0 0">Fragmentos de estos temas, de cualquier fecha</p><div class="chips" id="ct">${temas().map(t => `<button type="button" class="chip tm" style="--h:${+t.datos.h || 0}" aria-pressed="false" data-t="${esc(t.id)}">${esc(t.datos.nombre)}</button>`).join('')}</div>` : ''}</div>
    <h2>Qué va dentro</h2><p class="mute peq">Quita lo que no quieras enseñar.</p><div id="cl"></div>
    <details class="card"><summary>Ver el texto completo</summary><p class="texto" id="cv"></p></details>
    <div class="fijo"><p class="mute peq" id="cn"></p><div class="fila">${navigator.share ? '<button class="prim" id="c1">Compartir</button>' : ''}<button id="c2">Copiar</button><button id="c3">PDF</button></div></div>`, { atras: true, tab: 'mas' });
  const en = f => f >= st.desde && f <= st.hasta;
  const elegibles = () => vivas().filter(e => en(e.fecha) && (e.tipo === 'normal' ? P.entradas && e.texto : e.tipo === 'test' ? P.tests : P.exps)).sort((a, b) => (a.fecha + a.creado).localeCompare(b.fecha + b.creado));
  const texto = () => {
    const l = [corta(st.desde) + ' – ' + corta(st.hasta)], rs = registros();
    if (P.dias) { const d = [...rs].filter(([f, r]) => en(f) && MEDIDAS.some(m => hay(r[m.k]))).sort((a, b) => a[0].localeCompare(b[0])); if (d.length) l.push('REGISTRO DE CADA DÍA\n' + d.map(([f, r]) => tituloFecha(f) + ': ' + MEDIDAS.filter(m => hay(r[m.k])).map(m => m.pal ? 'He sentido ' + r[m.k] : nombreMed(m.k) + ' ' + r[m.k] + (m.esc ? '/10' : uni(m))).join('; ')).join('\n')); }
    for (const e of elegibles()) if (!st.fuera.has(e.id)) l.push(comoTexto(e, true));
    for (const t of temas()) if (st.temas.has(t.id)) { const fs = fragmentosTema(t.id).reverse(); if (fs.length) l.push('TEMA: ' + t.datos.nombre + '\n\n' + fs.map(f => tituloFecha(entradaDe(f).fecha) + '\n' + f.texto).join('\n\n')); }
    if (P.listas) for (const x of listas()) {
      const is = ideasDe(x.id); if (!is.length) continue;
      l.push('LISTA: ' + x.datos.nombre + '\n\n' + is.filter(i => !i.datos.fin || en(i.datos.fin)).map(i => '- ' + i.texto + (i.datos.fin ? `\n  (ya no es así desde el ${corta(i.datos.fin)})` : `\n  (desde el ${corta(i.datos.desde)})`) + (i.datos.antes || []).filter(a => en(a.hasta)).map(a => `\n  Antes, hasta el ${corta(a.hasta)}: ${a.texto}`).join('')).join('\n'));
    }
    if (P.sucesos) for (const x of sucesos()) { const vs = vecesDe(x.id).filter(v => en(v.fecha)).reverse(); if (vs.length) l.push('SUCESO: ' + x.datos.nombre + ' (' + vecesTxt(vs.length) + ')\n\n' + vs.map(v => tituloFecha(v.datos.cuando.slice(0, 10)) + ' ' + v.datos.cuando.slice(11) + (v.texto ? '\n' + v.texto : '')).join('\n\n')); }
    return l.join('\n\n———\n\n');
  };
  const pintar = () => {
    $('#cd1').value = st.desde; $('#cd2').value = st.hasta; $$('#cp .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === st.desde && st.hasta === hoy));
    const es = elegibles();
    $('#cl').innerHTML = es.map(e => `<label class="elige"><input type="checkbox" data-e="${esc(e.id)}"${st.fuera.has(e.id) ? '' : ' checked'}><span><b>${esc(tituloFecha(e.fecha))}</b>${e.tipo !== 'normal' ? ` <span class="tipo">${esc(nombreTipo(e))}</span>` : ''}<small></small></span></label>`).join('') || '<p class="vacio">No hay entradas en estas fechas.</p>';
    $$('#cl small').forEach((s, i) => { s.textContent = (es[i].texto || es[i].datos?.prediccion || Object.values(es[i].datos?.respuestas || {}).find(a => a.type === 'text')?.value || '').replace(/\s+/g, ' ').slice(0, 110); });
    resumen();
  };
  const resumen = () => { const t = texto(); $('#cv').textContent = t; $('#cn').textContent = nPal(palabras(t)); };
  const hecho = () => localStorage.setItem('compartido', hoy);
  $('#cp').onclick = ev => { const b = ev.target.closest('[data-d]'); if (b) { st.desde = b.dataset.d; st.hasta = hoy; pintar(); } };
  $('#cd1').onchange = ev => { if (ev.target.value) st.desde = ev.target.value; if (st.desde > st.hasta) st.hasta = st.desde; pintar(); };
  $('#cd2').onchange = ev => { if (ev.target.value) st.hasta = ev.target.value; if (st.desde > st.hasta) st.desde = st.hasta; pintar(); };
  $('#cq').onchange = ev => { const q = ev.target.dataset.q; if (q) { P[q] = ev.target.checked; pintar(); } };
  $('#ct') && ($('#ct').onclick = ev => { const b = ev.target.closest('[data-t]'); if (!b) return; const id = b.dataset.t; st.temas.has(id) ? st.temas.delete(id) : st.temas.add(id); b.setAttribute('aria-pressed', st.temas.has(id)); resumen(); });
  $('#cl').onchange = ev => { const id = ev.target.dataset.e; if (id) { ev.target.checked ? st.fuera.delete(id) : st.fuera.add(id); resumen(); } };
  $('#c1') && ($('#c1').onclick = async () => {
    const t = texto(), file = new File([t], 'diario-' + st.desde + '-' + st.hasta + '.txt', { type: 'text/plain' });
    try { await navigator.share(t.length > 3000 && navigator.canShare?.({ files: [file] }) ? { files: [file] } : { text: t }); hecho(); } catch (e) { if (e.name !== 'AbortError') aviso('No se pudo compartir. Prueba con Copiar'); }
  });
  $('#c2').onclick = async () => { await copiarTexto(texto()); hecho(); };
  $('#c3').onclick = () => { let h = $('#hojaImprimir'); if (!h) { h = document.createElement('div'); h.id = 'hojaImprimir'; document.body.appendChild(h); } h.textContent = texto(); hecho(); print(); };
  pintar();
}

/* ---- Sucesos: algo que pasa de vez en cuando ----
   Cuenta cuántas veces y en qué contexto. A propósito no hay rachas ni "días sin": una vez más no borra nada. */
const sucesos = () => deTipo('suceso').sort(porNombre);
const vecesDe = id => deTipo('vez').filter(v => v.datos.suceso === id).sort((a, b) => b.datos.cuando.localeCompare(a.datos.cuando));
const horaLocal = (d = new Date()) => iso(d) + 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
const FRANJAS = [['Madrugada', 0, 7], ['Mañana', 7, 13], ['Tarde', 13, 20], ['Noche', 20, 24]];
const vecesTxt = n => n + (n === 1 ? ' vez' : ' veces');
function vSucesos() {
  const hoy = diaDiario();
  poner('Sucesos', `<button class="nuevo" id="ns">＋ Nuevo suceso</button><p class="mute peq">Para contar cosas que pasan de vez en cuando y ver en qué momentos.</p>
    ${sucesos().map(s => { const vs = vecesDe(s.id), n = vs.filter(v => diasEntre(v.fecha, hoy) < 30).length; return `<a class="card ent" href="#/suceso/${esc(s.id)}"><div class="t"><b>${esc(s.datos.nombre)}</b><span class="mute">›</span></div><p>${vs.length ? `${vecesTxt(n)} en los últimos 30 días` : 'Sin apuntar todavía'}</p></a>`; }).join('')}`, { atras: true, tab: 'mas' });
  $('#ns').onclick = async () => { const v = await pedirNombre('Nuevo suceso', 'Qué quieres contar'); if (v) location.hash = '#/suceso/' + guardarYa(nuevaFila('suceso', hoy, { nombre: v })).id; };
}
function vSuceso(id) {
  const s = S.entradas.get(id);
  if (!s || s.borrado) { poner('Suceso', '<p class="vacio">No encuentro este suceso.</p>', { atras: true, tab: 'mas' }); return; }
  let abierta = null; const claveB = 'borrador:suceso:' + id;
  poner(s.datos.nombre, `<form class="card" id="nv"><label for="vc" style="margin-top:0">Cuándo</label><input type="datetime-local" id="vc" max="${horaLocal()}" value="${horaLocal()}">
      <label for="vt">Qué pasaba antes (opcional)</label><textarea id="vt" rows="3"></textarea><button class="prim" style="width:100%;margin-top:10px">Apuntar</button></form>
    <div id="sr"></div><div id="sl"></div>
    <details class="card"><summary>Editar suceso</summary><label for="sn">Nombre</label><input id="sn" value="${esc(s.datos.nombre)}"><div class="fila" style="margin-top:10px"><button id="sg">Guardar nombre</button><button id="sb" class="peligro">Borrar suceso</button></div></details>`, { atras: true, tab: 'mas' });
  $('#vt').value = localStorage.getItem(claveB) || '';
  $('#vt').addEventListener('input', () => localStorage.setItem(claveB, $('#vt').value));
  const pintar = () => {
    const vs = vecesDe(id), hoy = diaDiario(), ult = vs.filter(v => diasEntre(v.fecha, hoy) < 30).length, ant = vs.filter(v => { const d = diasEntre(v.fecha, hoy); return d >= 30 && d < 60; }).length;
    const primera = vs.length ? vs[vs.length - 1].fecha : hoy, sem = Array.from({ length: 12 }, (_, i) => vs.filter(v => Math.floor(diasEntre(v.fecha, hoy) / 7) === 11 - i).length), mx = Math.max(...sem, 1);
    const fr = FRANJAS.map(([n, a, b]) => [n, vs.filter(v => { const h = +v.datos.cuando.slice(11, 13); return h >= a && h < b; }).length]), mf = Math.max(...fr.map(f => f[1]), 1);
    $('#sr').innerHTML = !vs.length ? '' : `<section class="card"><div class="tresn dos"><div><b>${ult}</b>últimos 30 días</div><div><b>${diasEntre(primera, hoy) >= 30 ? ant : '–'}</b>los 30 anteriores</div></div>
        <div class="tlinea neutra" style="margin-top:16px" role="img" aria-label="Veces por semana en las últimas 12 semanas">${sem.map(n => `<div><i style="height:${n ? Math.max(8, n / mx * 56) : 2}px" class="${n ? 'si' : ''}"></i></div>`).join('')}</div><div class="tpie"><span>Hace 12 semanas</span><span>Esta semana</span></div></section>
      ${vs.length >= 5 ? `<section class="card"><h3>A qué horas</h3><div class="dosb">${fr.map(([n, c]) => `<div><span>${n}</span><i><em style="width:${c / mf * 100}%;background:var(--n3)"></em></i><b>${c}</b><small></small></div>`).join('')}</div></section>` : ''}`;
    $('#sl').innerHTML = vs.length ? `<h2>Cada vez</h2>${vs.map(v => `<div class="card" data-v="${esc(v.id)}"><button type="button" class="abrirv" aria-expanded="${abierta === v.id}"><b>${esc(tituloFecha(v.datos.cuando.slice(0, 10)))}</b><span class="mute">${esc(v.datos.cuando.slice(11))}</span></button>${abierta === v.id ? '<textarea rows="3" aria-label="Qué pasaba antes"></textarea><div class="fila" style="margin-top:8px"><button type="button" data-a="g">Guardar</button><button type="button" class="peligro" data-a="b">Borrar</button></div>' : v.texto ? '<p class="texto"></p>' : ''}</div>`).join('')}` : '';
    $$('[data-v]', $('#sl')).forEach(c => { const v = S.entradas.get(c.dataset.v); if ($('textarea', c)) $('textarea', c).value = v.texto; else if ($('.texto', c)) $('.texto', c).textContent = v.texto; });
  };
  pintar();
  $('#nv').onsubmit = ev => {
    ev.preventDefault(); const c = $('#vc').value || horaLocal(), t = $('#vt').value, d = new Date(c);
    if (isNaN(d)) { aviso('Revisa la fecha'); return; }
    guardarYa(nuevaFila('vez', diaDiario(d), { suceso: id, cuando: c }, t)); localStorage.removeItem(claveB); $('#vt').value = ''; $('#vc').value = horaLocal(); document.activeElement?.blur(); aviso('Apuntado'); pintar();
  };
  $('#sl').onclick = async ev => {
    const c = ev.target.closest('[data-v]'); if (!c) return; const v = S.entradas.get(c.dataset.v);
    if (ev.target.closest('.abrirv')) { abierta = abierta === v.id ? null : v.id; pintar(); return; }
    const b = ev.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'g') { const t = $('textarea', c).value; if (t !== v.texto) await guardarFila(v, { texto: t }); aviso('Guardado'); }
    else { if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro?'; return; } await guardarFila(v, { borrado: true }); }
    abierta = null; if ($('#sl')) pintar();
  };
  $('#sg').onclick = async () => { const n = $('#sn').value.trim(); if (!n) return; const x = S.entradas.get(id); await guardarFila(x, { datos: { ...x.datos, nombre: n } }); aviso('Guardado'); vSuceso(id); };
  seguro($('#sb'), async () => { for (const v of vecesDe(id)) await guardarFila(v, { borrado: true }); await guardarFila(S.entradas.get(id), { borrado: true }); aviso('Suceso borrado'); location.replace('#/sucesos'); });
}

/* ---- El año entero, un cuadro por día ---- */
function vAnio(anio) {
  const y = +anio, hoy = diaDiario(), rs = registros(), escr = diasEscritos(String(y));
  const ops = NUMS.filter(x => [...rs.values()].some(r => hay(r[x.k])));
  let k = sessionStorage.getItem('cal_k') || 'animo'; if (k !== '_' && !ops.some(o => o.k === k)) k = ops[0]?.k || '_';
  poner(String(y), `<div class="mesnav"><button id="ant" aria-label="Año anterior">‹</button><b>${y}</b><button id="sig" aria-label="Año siguiente"${y >= +hoy.slice(0, 4) ? ' disabled' : ''}>›</button></div>
    <select id="calk" aria-label="Dato que da el color">${ops.map(o => `<option value="${o.k}"${o.k === k ? ' selected' : ''}>${esc(o.n)}${uniP(o)}</option>`).join('')}<option value="_"${k === '_' ? ' selected' : ''}>Días escritos</option></select>
    <div class="anio" id="an"></div><p class="cuenta"><b>${escr.size}</b> ${escr.size === 1 ? 'día escrito' : 'días escritos'} este año</p><p class="mute peq" id="anp"></p>`, { atras: true, tab: 'calendario' });
  const pintar = () => {
    const med = MED[k], max = !med ? 1 : med.esc ? 10 : Math.max(1, ...[...rs.values()].map(r => +(r[k] || 0)));
    $('#an').innerHTML = MESES.map((n, m) => {
      const pre = y + '-' + String(m + 1).padStart(2, '0'), nd = new Date(y, m + 1, 0).getDate(), hueco = (new Date(y, m, 1).getDay() + 6) % 7;
      return `<a href="#/calendario/${pre}"><small>${n}</small><span>${'<i class="x"></i>'.repeat(hueco)}${Array.from({ length: nd }, (_, d) => { const f = pre + '-' + String(d + 1).padStart(2, '0'), v = med ? rs.get(f)?.[k] : ''; return `<i class="${f > hoy ? 'x' : escr.has(f) ? (med ? 'e' : 'n3') : ''}"${hay(v) ? ` style="background:${CIELO[Math.max(0, Math.min(10, Math.round(+v / max * 10)))]}"` : ''}></i>`; }).join('')}</span></a>`;
    }).join('');
    $('#anp').textContent = med ? 'En gris oscuro, los días con entrada y sin este dato. Toca un mes para abrirlo.' : 'Toca un mes para abrirlo.';
  };
  pintar();
  $('#ant').onclick = () => location.replace('#/calendario/' + (y - 1)); $('#sig').onclick = () => location.replace('#/calendario/' + (y + 1));
  $('#calk').onchange = ev => { k = ev.target.value; if (k !== '_') sessionStorage.setItem('cal_k', k); pintar(); };
}

/* ---- Preguntas de un cuestionario ---- */
function vItems(cid) {
  const cu = cuest(cid); if (!cu) { location.replace('#/cuestionarios'); return; }
  const abiertos = new Set();
  const lista = () => itemsDe(cid);
  const TT = { scale: 'Escala 0-10', text: 'Texto', choice: 'Opciones', yesno: 'Sí o no', number: 'Cantidad' };
  poner('Editar cuestionario', `<div class="card" id="cu"><label for="cun" style="margin-top:0">Nombre</label><input id="cun" value="${esc(cu.nombre)}"><label for="cud">Descripción breve (opcional)</label><input id="cud" value="${esc(cu.desc)}">
      <label class="op"><span>Mostrar en Escribir</span><input type="checkbox" id="cua"${cu.activo ? ' checked' : ''}></label>
      ${cid === 'test' ? '' : '<button id="cub" class="peligro">Borrar cuestionario</button>'}</div>
    <h2>Preguntas</h2><div id="its"></div><button id="add" style="width:100%;border-style:dashed">＋ Añadir pregunta</button>`, { atras: true, tab: 'mas' });
  $('#cu').addEventListener('change', () => guardarCuest(cid, { nombre: $('#cun').value, desc: $('#cud').value, activo: $('#cua').checked }));
  $('#cub') && seguro($('#cub'), async () => { await guardarCuest(cid, {}, true); aviso('Borrado. Lo que respondiste se conserva'); location.replace('#/cuestionarios'); });
  const timers = {};
  const guardarIt = (it, ya) => { clearTimeout(timers[it.id]); const f = () => { delete sinGuardar[it.id]; return encolar('items', it); }; revs.set('items:' + it.id, rid()); if (ya) f(); else { sinGuardar[it.id] = f; timers[it.id] = setTimeout(f, 600); } };
  const sinGuardar = {}; alSalir = () => { for (const [k, f] of Object.entries(sinGuardar)) { clearTimeout(timers[k]); f(); } };
  const pintar = () => {
    $('#its').innerHTML = lista().map((it, i) => {
      const a = it.anchors || {}, ab = abiertos.has(it.id);
      return `<div class="card item${it.active === false ? ' off' : ''}" data-id="${esc(it.id)}"><div class="ihead"><span class="num">${i + 1}</span><b style="flex:1">${esc(it.name || 'Sin nombre')}<br><small class="mute">${esc(TT[it.type] || '')}${it.active === false ? ' · desactivado' : ''}</small></b></div>
      ${ab ? `<label>Nombre</label><input data-f="name" value="${esc(it.name)}">
        <label>Tipo</label><select data-f="type">${Object.entries(TT).map(([k, v]) => `<option value="${k}"${it.type === k ? ' selected' : ''}>${v}</option>`).join('')}</select>
        ${it.type === 'scale' ? `<div class="fila"><div><label>Polo del 0</label><input data-f="left" value="${esc(it.left)}"></div><div><label>Polo del 10</label><input data-f="right" value="${esc(it.right)}"></div></div>
          <label>Qué significa cada número</label>${[0,1,2,3,4,5,6,7,8,9,10].map(n => `<div class="anc"><b>${n}</b><textarea rows="1" data-a="${n}">${esc(a[n])}</textarea></div>`).join('')}` : ''}
        ${it.type === 'choice' ? `<label>Opciones, una por línea</label><textarea data-f="options" rows="4">${esc(it.options && !String(it.options).includes('\n') ? opcionesDe(it).join('\n') : it.options)}</textarea>` : ''}
        ${it.type === 'number' ? `<label>Unidad (opcional)</label><input data-f="unit" value="${esc(it.unit)}">` : ''}
        <label>Aclaración (se ve al responder)</label><input data-f="hint" value="${esc(it.hint)}">
        <div class="fila" style="margin-top:12px"><button data-act="up">Subir</button><button data-act="down">Bajar</button><button data-act="toggle">${it.active === false ? 'Activar' : 'Desactivar'}</button><button data-act="del" class="peligro">Borrar</button></div>` : ''}</div>`;
    }).join('') || '<p class="vacio">Sin preguntas.</p>';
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
  $('#add').onclick = () => { const it = { id: (cid === 'test' ? '' : 'q:' + cid + ':') + rid(), name: '', type: 'scale', left: '', right: '', anchors: {}, order: Math.max(-1, ...lista().map(x => x.order ?? 0)) + 1, active: true }; S.items.set(it.id, it); abiertos.add(it.id); guardarIt(it, true); pintar(); };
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
    <div class="card"><a href="#/cuestionarios"><b>Cuestionarios</b></a><p class="mute peq" style="margin:4px 0 0">Crear cuestionarios y editar sus preguntas</p></div>
    <div class="card"><b>Copia de seguridad</b><p class="mute peq">Descarga todo lo que hay en este dispositivo en un archivo.</p><button id="exportar">Descargar copia (JSON)</button></div>
    <details class="card"><summary><b>Conexión con Google</b></summary>
      <p class="mute peq">Normalmente se configura sola al abrir el enlace de emparejamiento.</p>
      <label for="cu">URL del servidor (Apps Script)</label><input id="cu" value="${esc(cfg.u || '')}">
      <label for="ck">Clave</label><input id="ck" type="password" value="${esc(cfg.k || '')}">
      <div class="fila" style="margin-top:10px"><button id="gcfg">Guardar conexión</button><button id="todo">Volver a descargar todo</button></div></details>`, { atras: true, tab: 'mas' });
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

// Un fallo inesperado se ve en pantalla, en vez de parecer que un botón no hace nada
addEventListener('error', e => { if (e.message && !/ResizeObserver/.test(e.message)) aviso('Error: ' + e.message); });
addEventListener('unhandledrejection', e => aviso('Error: ' + (e.reason?.message || e.reason)));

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
  // Reparación de fotos: #fotos=<base64 de {nombre provisional: archivo}>
  const mf = location.hash.match(/^#fotos=([A-Za-z0-9_\-=]+)/);
  if (mf) {
    try { const j = JSON.parse(atob(mf[1].replace(/-/g, '+').replace(/_/g, '/'))); await meta('fotosSubidas', { ...(await meta('fotosSubidas') || {}), ...j }); setTimeout(() => aviso('Fotos recuperadas'), 300); }
    catch { setTimeout(() => aviso('Enlace no válido'), 300); }
    history.replaceState(null, '', location.pathname + '#/');
  }
  for (const t of ['entradas', 'notas', 'items']) for (const o of await idbAll(t)) S[t].set(o.id, o);
  for (const [id, it] of S.items) if (it.borrado) S.items.delete(id);
  const cola = await idbAll('cola'); S.cola = cola.length; for (const c of cola) revs.set(c.clave, c.rev);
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
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !ocupado()) location.reload(); });
    navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); })).catch(() => {});
  }
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
}
window.__diario = { S, api, sincronizar, idbAll, meta, cfg: () => ({ emparejado: !!cfg.u }) };
iniciar();
})();
