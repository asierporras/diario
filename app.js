/* Diario · app (PWA). Sin dependencias.
   Regla de oro: el texto que escribe el usuario nunca se modifica. La app solo lo guarda
   tal como está, y solo lo vuelve a enviar si el usuario lo ha cambiado él mismo. */
'use strict';
(() => {
const VERSION = '2.4.1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n1 = t => String(t || '').replace(/\r\n?/g, '\n'); // para comparar textos, nunca para guardarlos
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const LETRAS = ['D','L','M','X','J','V','S']; // getDay(): 0 = domingo
const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
// Lo que se puede registrar de cada día. col: columna propia en la hoja; el resto va en "datos". on: activa de serie
const MEDIDAS = [
  {k:'animo', n:'Ánimo', esc:true, col:true, on:true, p:['Hundido','De mis mejores días'], d:[
    'Hundido: no pude hacer casi nada','Muy mal todo el día; nada me alivió','Muy bajo casi todo el día; me costó lo básico','Bajo: pocas ganas y poco disfrute','Algo bajo: funcioné, pero apagado','Neutro: ni bien ni mal','Bien a ratos','Bien la mayor parte del día','Muy bien: con ganas y disfrutando','Excelente casi todo el día','De los mejores días que recuerdo']},
  {k:'dopamina', n:'Control de dopamina', esc:true, on:true, p:['Sin control','Sin esfuerzo'], d:[
    'Sin control: todo el día enganchado, sin poder parar','Casi todo el día enganchado; apenas hice lo previsto','Varias horas perdidas; intenté parar y no pude','Caídas largas o repetidas que afectaron al sueño, trabajo o estudio','Más impulso que control: una caída larga o varias cortas','Mitad y mitad: cedí varias veces, pero pude parar','Algún rato de más, sin afectar a lo importante','Cedí una o dos veces, poco rato, y corté yo','Uso casi siempre con intención; dejé pasar impulsos','Nada de lo que intento evitar; móvil solo para lo necesario','Lo mismo y sin esfuerzo: apenas noté impulsos']},
  {k:'energia', n:'Energía', esc:true, p:['Agotado','Al máximo'], d:[
    'Agotado: no salí de la cama','Casi sin fuerzas todo el día','Muy cansado; solo lo imprescindible','Cansado la mayor parte del día','Algo cansado; me costó arrancar','Normal, justa','Suficiente para lo previsto','Buena casi todo el día','Mucha: hice más de lo previsto','Muy alta de principio a fin','De los días con más energía que recuerdo']},
  {k:'estres', n:'Estrés (10 = máximo)', esc:true, p:['Calma total','Desbordado'], d:[
    'Nada: calma total','Casi nada','Muy leve y pasajero','Leve; no me afectó','Algo de tensión a ratos','Moderado: lo noté, pero lo manejé','Bastante; me costó desconectar','Alto la mayor parte del día','Muy alto: afectó a lo que hice','Casi desbordado','Desbordado: no pude con ello']},
  {k:'sueno', n:'Sueño', col:true, on:true, q:'Dormido de verdad, sin contar el rato despierto en la cama'},
  {k:'trabajo', n:'Trabajo', col:true, on:true, q:'Tiempo trabajando, sin las pausas'},
  {k:'estudio', n:'Estudio', on:true, q:'Tiempo estudiando, sin las pausas'},
  {k:'ejercicio', n:'Ejercicio', q:'45 minutos son 0,75'},
  {k:'movil', n:'Móvil', q:'El tiempo de pantalla que marca el móvil'},
  {k:'cortos', n:'Vídeos cortos', u:'min', q:'Lo que marca el móvil para esas apps'},
  {k:'amigos', n:'Tiempo con amigos', q:'En persona y a gusto; sin contar clase ni reuniones'},
  {k:'alcohol', n:'Alcohol', u:'copas', q:'Cada caña, vino o copa cuenta como una'},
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
/* Clases de entrada normal (datos.forma). Se eligen dentro de la propia entrada, en Plantillas */
const FORMAS = {
  memoria: { n: 'Memoria', d: 'Algo que viviste hace tiempo', p: ['¿Dónde estabas y con quién?', '¿Qué se veía, qué se oía, a qué olía?', '¿Qué pasó?', '¿Qué sentías entonces? ¿Y ahora, al recordarlo?', '¿Por qué quieres guardarlo?'] },
  retrato: { n: 'Fotografía', d: 'Cómo es tu vida ahora mismo', p: ['¿Quién eres ahora? ¿Cómo te describirías?', '¿Dónde vives y con quién? ¿Cómo es un día normal?', '¿Con quién pasas el tiempo? ¿Quién te importa más?', '¿Qué es lo más importante para ti? ¿Está en lo que haces?', '¿Qué te preocupa? ¿Qué te hace ilusión?', '¿Qué música, sitios o frases son de esta época?', '¿Qué crees que cambiará? ¿Qué no quieres que cambie?', '¿Qué detalle pequeño se te olvidará si no lo escribes?'] },
  carta: { n: 'Carta al futuro', d: 'Se cierra hasta el día que elijas', p: ['¿A quién le escribes? ¿Cuántos años tendrá quien la abra?', '¿Cómo es tu vida mientras escribes esto?', '¿Qué esperas que haya pasado? ¿Qué temes?', '¿Qué quieres preguntarle?', '¿Qué no quieres que se le haya olvidado?'] },
  mes: { n: 'Revisión del mes', d: 'Cada aspecto de tu vida, con calma', p: ['¿Qué ha sido lo mejor del mes?', '¿Qué aspecto ha cambiado más, y por qué?', '¿Qué hiciste tú para que fuera así?', '¿Qué ha ido bien y has dado por hecho?', '¿Qué una cosa quieres hacer distinta este mes?', '¿Por qué das gracias?'] },
};
const forma = e => FORMAS[e.datos?.forma] ? e.datos.forma : '';
/** Carta cerrada: hasta su fecha no se ve el texto en ningún sitio de la app */
const cerrada = e => e.datos?.forma === 'carta' && !!e.datos.cerrada && e.datos.abre > iso(new Date());
const llegadas = () => vivas().filter(e => forma(e) === 'carta' && e.datos.cerrada && !cerrada(e) && !e.datos.abierta);
const TIPOS = {normal:'Entrada', test:'Test de interacciones', experimento:'Experimento'};

/* ---------- iconos y colores ---------- */
const im = (n, c = '') => `<img class="i3 ${c}" src="i/${n}.webp" alt="" width="28" height="28">`;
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
const cielo = v => { const i = Math.max(0, Math.min(10, Math.round(+v))); return `background:linear-gradient(155deg,color-mix(in srgb,#fff 34%,${CIELO[i]}),${CIELO[i]} 72%);color:${i < 4 ? '#fff' : '#171b3a'};`; };
const pasosHTML = (sel, nombre, def = () => '') => `<div class="pasos" role="group" aria-label="${esc(nombre)}">${CIELO.map((c, n) => `<button type="button" data-v="${n}" aria-pressed="${hay(sel) && String(sel) === String(n)}" aria-label="${n}${def(n) ? ': ' + esc(def(n)) : ''}" style="--c:${c};--t:${n < 4 ? '#fff' : '#171b3a'}">${n}</button>`).join('')}</div>`;
const polosHTML = (a, b) => `<div class="polos"><span>${esc(a)}</span><span>${esc(b)}</span></div>`;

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
/* Lo privado: ajustes().privado = ['tema:<id>', 'lista:<id>', 'suceso:<id>', 'etiqueta:<t>', 'medida:<k>', 'cuest:<id>'].
   Nunca sale en Compartir salvo que se pida. Con el modo discreto (V.discreto) tampoco se ve en la app. No borra ni cambia nada. */
const esPriv = (t, id) => (ajustes().privado || []).includes(t + ':' + id);
const oculto = (t, id) => V.discreto && esPriv(t, id);
const entradaPriv = e => (e.etiquetas || []).some(t => esPriv('etiqueta', t)) || (e.tipo === 'test' && esPriv('cuest', e.datos?.c || 'test'));
const vivas = () => [...S.entradas.values()].filter(e => !e.borrado && TIPOS[e.tipo] && !(V.discreto && entradaPriv(e)));
const fragPriv = f => (f.datos.temas || []).some(t => esPriv('tema', t)) || (f.datos.listas || []).some(l => esPriv('lista', l));
/** Trozos privados de una entrada, sin solaparse. perdidos: marcas cuyo texto ya no aparece igual */
function trozosPriv(e) {
  const fs = fragmentosDe(e.id).filter(fragPriv), us = fs.map(ubicar), l = [];
  for (const u of us.filter(Boolean).sort((a, b) => a.ini - b.ini)) { const z = l[l.length - 1]; if (z && u.ini <= z.fin) z.fin = Math.max(z.fin, u.fin); else l.push({ ...u }); }
  return { l, perdidos: us.filter(u => !u).length };
}
/** Copia del texto sin los trozos privados. El original no se toca */
function publico(e) {
  if (cerrada(e)) return '';
  const t = String(e.texto || ''); let u = 0, o = '';
  for (const z of trozosPriv(e).l) { o += t.slice(u, z.ini) + (ajustes().sinMarca ? '' : '[…]'); u = z.fin; }
  return o + t.slice(u);
}
const textoDe = e => cerrada(e) ? '' : V.discreto ? publico(e) : String(e.texto || '');
const nombreTipo = e => e.tipo === 'test' ? (cuest(e.datos?.c || 'test')?.nombre || e.datos?.nombre || 'Cuestionario') : FORMAS[forma(e)]?.n || TIPOS[e.tipo] || e.tipo;
/** Días con algo escrito (las entradas que solo tienen fotos no cuentan) */
const diasEscritos = (mes = '') => new Set(vivas().filter(e => e.fecha?.startsWith(mes) && palabrasDe(e)).map(e => e.fecha));

/* ---------- aspecto (solo de este dispositivo) ---------- */
const mesTxt = m => MESES[+m.slice(5) - 1] + ' de ' + m.slice(0, 4);
const V = (() => { const d = { tema: 'auto', letra: '16', tipo: 'sistema', aire: '1.4375', corte: '8', orden: 'nuevas', preguntas: true, ubic: true, tiempo: true, discreto: false }; try { return { ...d, ...JSON.parse(localStorage.getItem('diario_vista') || '{}') }; } catch { return d; } })();
if (!V.v2) { V.v2 = true; V.letra = '16'; } // tamaño nuevo de serie, igual que en Simplenote
const TIPOGRAFIAS = { sistema: ['Normal', 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'], serif: ['Con serifa (libro)', '"Noto Serif",Georgia,serif'], mono: ['Máquina de escribir', '"Droid Sans Mono",Consolas,monospace'], mano: ['Manuscrita', '"Dancing Script",cursive'] };
function aplicarVista() {
  const r = document.documentElement; r.dataset.tema = V.tema; r.style.setProperty('--fs', V.letra + 'px'); r.style.setProperty('--ff', (TIPOGRAFIAS[V.tipo] || TIPOGRAFIAS.sistema)[1]); r.style.setProperty('--lh', V.aire);
  r.dataset.osc = V.tema === 'oscuro' || (V.tema === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches) ? '1' : '';
  barraColor();
}
/** Color de la barra de arriba del móvil: sigue a lo que hay debajo */
function barraColor(c = '') { const v = c || (document.documentElement.dataset.osc ? '#10142b' : '#eef1fc'); $$('meta[name=theme-color]').forEach(m => { m.removeAttribute('media'); m.content = v; }); }
const guardarV = p => { Object.assign(V, p); localStorage.setItem('diario_vista', JSON.stringify(V)); };
aplicarVista(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', aplicarVista);

/* ---------- ajustes compartidos y registro del día ---------- */
const filaVacia = (id, tipo, fecha) => ({ id, tipo, fecha, estado: '', texto: '', etiquetas: [], lugar: '', lat: '', lon: '', fotos: [], animo: '', satisfaccion: '', sueno: '', trabajo: '', clase: '', datos: {}, creado: new Date().toISOString(), escrita_el: '', editado: '', origen: 'app', borrado: false });
const ajustes = () => S.entradas.get('ajustes')?.datos || {};
async function guardarAjustes(p) {
  const o = structuredClone(S.entradas.get('ajustes') || filaVacia('ajustes', 'ajustes', ''));
  o.datos = { ...o.datos, ...p }; o.editado = new Date().toISOString();
  S.entradas.set(o.id, o); await encolar('entradas', o);
}
const medidaActiva = m => !oculto('medida', m.k) && (ajustes().medidas?.[m.k] ?? !!m.on);
const definicion = (k, v) => ajustes().escalas?.[k]?.[v] ?? MED[k]?.d?.[v] ?? '';
const valorDe = (o, k) => (MED[k].col ? o[k] : o.datos?.[k]) ?? '';
/** Registro de todos los días: manda la fila "dia"; si no existe, los números antiguos guardados en las entradas */
let regMemo = null; // vale solo mientras se pinta una pantalla
function registros() {
  if (regMemo) return regMemo;
  queueMicrotask(() => { regMemo = null; });
  return regMemo = registrosDe(MEDIDAS.filter(m => !oculto('medida', m.k)));
}
function registrosDe(ms) {
  const r = new Map();
  for (const e of S.entradas.values()) if (!e.borrado && TIPOS[e.tipo]) for (const m of ms) if (m.col && hay(e[m.k])) (r.get(e.fecha) || r.set(e.fecha, {}).get(e.fecha))[m.k] = String(e[m.k]);
  for (const e of S.entradas.values()) if (e.tipo === 'dia' && !e.borrado) { const o = {}; for (const m of ms) { const v = valorDe(e, m.k); if (hay(v)) o[m.k] = String(v); } r.set(e.fecha, o); }
  return r;
}
const regDia = f => registros().get(f) || {};
async function guardarDia(fecha, cambios) {
  if (!fecha || !Object.keys(cambios).length) return;
  const id = 'dia-' + fecha, previo = S.entradas.get(id);
  const o = structuredClone(previo || filaVacia(id, 'dia', fecha)), v = { ...registrosDe(MEDIDAS).get(fecha), ...cambios };
  o.borrado = false; o.datos = { ...(o.datos || {}) };
  for (const m of MEDIDAS) { const x = v[m.k] ?? ''; if (m.col) o[m.k] = x; else if (hay(x)) o.datos[m.k] = x; else delete o.datos[m.k]; }
  o.editado = new Date().toISOString();
  S.entradas.set(id, o); regMemo = null; await encolar('entradas', o);
}
/** Formulario del registro. Se guarda solo. No toca nada que el usuario no haya marcado */
function montarRegistro(raiz, fecha, alCambiar = () => {}) {
  let base, c = {}, t = 0, sesion = {}, abiertoP = false;
  const val = k => c[k] ?? base[k] ?? '';
  const graba = () => { clearTimeout(t); t = 0; if (!Object.keys(c).length) return; const x = c; c = {}; base = { ...base, ...x }; guardarDia(fecha, x).catch(e => aviso('No se ha podido guardar: ' + (e?.message || e))); };
  const pon = (k, v) => { sesion[k] ??= { antes: base[k] ?? '' }; sesion[k].ahora = v; if (v === (base[k] ?? '')) delete c[k]; else c[k] = v; clearTimeout(t); t = setTimeout(graba, 500); alCambiar(); };
  const visibles = () => MEDIDAS.filter(m => !oculto('medida', m.k) && (medidaActiva(m) || hay(val(m.k))));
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
  const pintar = () => {
    base = regDia(fecha);
    raiz.innerHTML = visibles().filter(m => m.esc).map(m => `<div class="med" data-m="${m.k}"><div class="cab"><span>${esc(m.n)}</span>${m.k === 'animo' ? '<i class="cara"></i>' : ''}</div>
        ${pasosHTML('', m.n, n => definicion(m.k, n))}${polosHTML(...m.p)}
        <div class="def" aria-live="polite"></div>
        <details class="toda"><summary>Ver toda la escala</summary>${CIELO.map((_, n) => `<div><b>${n}</b> ${esc(definicion(m.k, n))}</div>`).join('')}</details></div>`).join('')
      + (visibles().some(m => m.pal) ? '<div class="med sentir"></div>' : '')
      + `<div class="horas">${visibles().filter(m => !m.esc && !m.pal).map(m => `<div><label for="h-${m.k}">${esc(m.n)}${uniP(m)}</label><input id="h-${m.k}" data-h="${m.k}" type="number" inputmode="decimal" min="0" max="${m.u === 'min' ? 1440 : 24}" step="any" value="${esc(val(m.k))}"><small>${esc(m.q || '')}</small></div>`).join('')}</div>`; pintarPal();
    $$('.med[data-m]', raiz).forEach(b => marcar(b));
  };
  const marcar = (box, nuevo) => {
    const k = box.dataset.m, v = val(k), cara = $('.cara', box);
    $$('[data-v]', box).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
    ponDef($('.def', box), hay(v) ? definicion(k, v) : '', v, nuevo);
    if (cara) cara.innerHTML = hay(v) ? im('c' + Math.round(+v), nuevo ? 'salta' : '') : '';
  };
  raiz.onclick = ev => {
    const p = ev.target.closest('[data-pal]'); if (p) { const w = p.dataset.pal, sel = lasPalabras(val('siento')); pon('siento', (sel.includes(w) ? sel.filter(x => x !== w) : [...sel, w]).join(', ')); pintarPal(); return; }
    if (ev.target.closest('[data-mia]')) { masPal(); return; }
    const b = ev.target.closest('[data-v]'); if (!b) return; const box = b.closest('.med'), k = box.dataset.m; pon(k, val(k) === b.dataset.v ? '' : b.dataset.v); marcar(box, true); };
  raiz.onkeydown = ev => { if (ev.key === 'Enter' && ev.target.closest('.mia')) { ev.preventDefault(); masPal(); } };
  raiz.oninput = ev => { const k = ev.target.dataset.h; if (k) pon(k, ev.target.value === '' ? '' : String(ev.target.value).replace(',', '.')); };
  pintar();
  return { graba, algo: () => Object.keys(sesion).length > 0,
    /** Cambia de día. Con mover, lo marcado en esta pantalla se va con la entrada a su nuevo día */
    fecha: (f, mover) => { graba(); const m = Object.entries(sesion); if (mover && m.length && f !== fecha) { guardarDia(fecha, Object.fromEntries(m.map(([k, x]) => [k, x.antes]))); guardarDia(f, Object.fromEntries(m.map(([k, x]) => [k, x.ahora]))); for (const [k, x] of m) x.antes = regDia(f)[k] ?? ''; } else sesion = {}; fecha = f; pintar(); } };
}
/** La nota escrita de un número. Siempre sale al marcarlo */
function ponDef(d, t, v, nuevo) { d.innerHTML = t ? `<b style="${cielo(v)}">${esc(v)}</b><span>${esc(t)}</span>` : ''; d.classList.toggle('si', !!t); if (nuevo && t) { d.classList.remove('entra'); void d.offsetWidth; d.classList.add('entra'); } }
const numerosHTML = r => { const l = NUMS.filter(m => hay(r[m.k]) && !oculto('medida', m.k)); return (hay(r.siento) ? chipsSiento(r.siento) : '') + (l.length ? `<div class="nums">${l.map(m => `<div>${esc(m.n)}<b>${esc(r[m.k])}${m.esc ? '<small class="mute">/10</small>' : uni(m)}</b>${m.esc ? `<small>${esc(definicion(m.k, r[m.k]))}</small>` : ''}</div>`).join('')}</div>` : ''); };
const porFecha = (a, b) => (a.fecha + a.creado < b.fecha + b.creado ? 1 : -1);
const ordenadas = () => vivas().sort(porFecha);

/* ---------- aviso ---------- */
let avisoT;
function aviso(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('si'); clearTimeout(avisoT); avisoT = setTimeout(() => a.classList.remove('si'), 2600); }

/* ---------- servidor ---------- */
async function api(a, cuerpo = {}) {
  if (!cfg.u || !cfg.k) throw new Error('sin emparejar');
  const r = await fetch(cfg.u, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify({...cuerpo, a, k: cfg.k}), redirect:'follow' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  if (!j.ok) throw Object.assign(new Error(j.error || 'error'), { servidor: true });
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
  // Solo se leen las que faltan por subir, no todas las fotos guardadas
  const pend = (await req(tx('fotos').getAll(IDBKeyRange.bound('local:', 'local:\uffff')))).filter(f => f.pendiente);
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

/** Copia aparte de una versión que, si no, se perdería al escribir la misma entrada en dos aparatos */
async function guardarCopia(f, t) {
  const o = { ...structuredClone(f), id: rid(), texto: t, datos: { ...(f.datos || {}), copiaDe: f.id }, editado: new Date().toISOString() }; for (const k of ['sync', '_textoNuevo', '_base', 'partes']) delete o[k];
  S.entradas.set(o.id, o); await idbPut('entradas', o); await aCola('entradas', o.id); aviso('Escribiste esta entrada en dos aparatos. He guardado las dos versiones');
}
/** Antes de subir: si otro aparato ha cambiado una entrada que aquí también ha cambiado, no se pisa ninguna */
async function cruzar() {
  const cola = (await idbAll('cola')).filter(c => c.tabla === 'entradas'); if (!cola.some(c => { const o = S.entradas.get(c.id); return o?.sync && TIPOS[o.tipo]; })) return;
  const r = await api('pull', { desde: await meta('ultimaSync') || '' });
  for (const f of r.Entradas || []) {
    const o = S.entradas.get(f.id); if (!revs.has('entradas:' + f.id) || !o?.sync || !TIPOS[f.tipo] || String(f.sync) <= String(o.sync)) continue;
    const suyo = String(f.texto ?? ''), base = o._base ?? o.texto;
    if (suyo !== base && suyo !== o.texto) { if (o._textoNuevo) await guardarCopia({ ...desdeServidor(f), borrado: false }, suyo); else o.texto = suyo; }
    o.sync = f.sync; await idbPut('entradas', o);
  }
}
/** Lo que se restauró de una copia nunca pisa lo que ya hay en Google: manda Google y, si el texto era otro, el de la copia queda aparte */
async function cruzarRestaurado() {
  const T = [['Entradas', 'entradas'], ['Notas', 'notas'], ['Items', 'items']];
  if (!T.some(([, t]) => [...S[t].values()].some(o => o._rest))) return;
  const r = await api('pull', { desde: '' });
  for (const [T1, t] of T) for (const f of r[T1] || []) {
    const o = S[t].get(f.id); if (!o?._rest) continue;
    if (t !== 'items' && o.texto && n1(o.texto) !== n1(f.texto)) await copiaAparte(t, o);
    const n = t === 'items' ? f : desdeServidor(f); if (t === 'items' && n.borrado) S.items.delete(n.id); else S[t].set(n.id, n);
    await idbPut(t, n); await idbDel('cola', t + ':' + n.id); revs.delete(t + ':' + n.id);
  }
}
/** Guarda este texto como una fila nueva, sin tocar la que ya existe. Repetirlo no duplica */
async function copiaAparte(t, f) {
  if ([...S[t].values()].some(x => !x.borrado && x.id !== f.id && n1(x.texto) === n1(f.texto) && x.fecha === f.fecha)) return;
  const o = { ...structuredClone(f), id: rid(), borrado: false }; if (t === 'entradas') o.datos = { ...(f.datos || {}), copiaDe: f.id };
  for (const k of ['sync', '_textoNuevo', '_base', '_rest', 'partes']) delete o[k];
  S[t].set(o.id, o); await idbPut(t, o); await aCola(t, o.id);
}
let otraVez = false;
async function sincronizar() {
  if (!cfg.u) { pintarEstado(); return; }
  if (S.sincronizando) { otraVez = true; return; }
  if (!navigator.onLine) { pintarEstado(); return; }
  S.sincronizando = true; pintarEstado();
  try {
    await cruzarRestaurado();
    await cruzar();
    await subirFotosPendientes();
    await completarLugares();
    const toda = await idbAll('cola');
    for (let i = 0; i < toda.length; i += 60) { // por tandas: al restaurar una copia puede haber cientos
      const cola = toda.slice(i, i + 60), cuerpo = { entradas: [], notas: [], items: [] };
      for (const c of cola) {
        const o = await idbGet(c.tabla, c.id);
        if (!o) continue;
        if (c.tabla === 'items') { const {_sync, _rest, ...it} = o; cuerpo.items.push(it); }
        else cuerpo[c.tabla].push(haciaServidor(o, o._textoNuevo || !o.sync));
      }
      const r = await api('guardar', cuerpo);
      for (const g of r.guardadas) {
        const tabla = g.tabla === 'Entradas' ? 'entradas' : g.tabla === 'Notas' ? 'notas' : 'items';
        const o = await idbGet(tabla, g.id), clave = tabla + ':' + g.id, c = cola.find(x => x.clave === clave);
        if (!c || revs.get(clave) !== c.rev) continue; // se ha vuelto a cambiar mientras subía: sigue pendiente
        revs.delete(clave);
        const ps = [idbDel('cola', clave)];
        if (o) { o.sync = g.sync; delete o._textoNuevo; delete o._base; delete o._rest; S[tabla].set(o.id, o); ps.push(idbPut(tabla, o)); }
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
    S.error = ''; fallos = 0;
    if (cambia) { fragMemo = null; refrescar(); }
    migrar();
  } catch (err) {
    S.error = err.message === 'sin emparejar' ? '' : (err.message || 'error'); fallos++;
  } finally {
    S.sincronizando = false;
    S.cola = (await idbAll('cola')).length;
    pintarEstado();
    if (otraVez) { otraVez = false; setTimeout(sincronizar, 300); }
  }
}

/** Todo se guarda y se sube solo. Solo se avisa, con un punto en el menú, si lleva varios intentos fallando */
let fallos = 0;
function pintarEstado() { $('#menu').classList.toggle('mal', !cfg.u || (fallos > 2 && S.cola > 0)); }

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
    for (const t of o.etiquetas || []) if (!oculto('etiqueta', t)) c.set(t, (c.get(t) || 0) + 1);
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
/* Toda escala lleva los dos polos y una nota en cada número. Manda lo que escriba el usuario; esto es lo de serie */
const NOTAS = Object.fromEntries(Object.entries({
  i01inva: 'Todo cabeza: no noté ninguna emoción|Casi todo cabeza; la emoción apenas se notaba|Pensaba casi todo el rato, con alguna emoción suelta|Bastante más cabeza que emoción|Algo más cabeza que emoción|Mitad y mitad|Algo más emoción que cabeza|Bastante más emoción que cabeza|Me llevaba la emoción y pensaba poco|Casi todo emoción|Todo emoción: me dejé llevar del todo',
  i02conf: '|||||||Conozco el contexto de más de 15 veces.|Lo conozco muy bien; solo alguna cosa era nueva.|Casi todo conocido: el lugar, las personas y la dinámica.|',
  i03raci: 'No pensé nada: hablé y actué según salía|Pensé una vez, de pasada|Pensé en algún momento suelto|Pensé poco; casi todo salió solo|Pensé menos de la mitad del rato|Pensé la mitad del rato|Pensé algo más de la mitad del rato|Medí bastantes de las cosas que dije|Medí casi todo lo que dije|Pensé cada frase antes de decirla|Lo pensé todo: no dije nada sin calcularlo',
  i04auto: 'Nada: estaba en la conversación, no en mí|Me fijé en mí una vez, un segundo|Me fijé en mí un par de veces|Alguna vez me vi desde fuera, y se me pasó pronto|A ratos pensaba en cómo quedaba|La mitad del tiempo en mí y la mitad en la conversación|Más pendiente de mí que de lo que se decía|Me costaba dejar de fijarme en mí|Casi todo el rato mirando cómo quedaba|Perdí parte de la conversación por mirarme|Solo estaba pendiente de mí; no seguí la conversación',
  i05dive: 'Nada: se me hizo pesado de principio a fin|Casi nada; me aburrí casi todo el rato|Un momento gracioso y poco más|Poca: algún rato entretenido|Más aburrido que divertido, con ratos buenos|Entretenido, sin más|Más divertido que aburrido|Me lo pasé bien la mayor parte|Me reí o disfruté casi todo el rato|Muy divertido: quería que durase más|De las veces que mejor me lo he pasado',
  i06esfu: 'Ninguno: salió solo|Casi ninguno|Un pequeño empujón al empezar|Poco: algún momento me costó|Algo: tuve que poner de mi parte a ratos|La mitad del rato me costó|Me costó más de la mitad del rato|Bastante: tuve que empujarme varias veces|Mucho: me empujé casi todo el rato|Enorme: estuve a punto de dejarlo|Agotador: no podría haber hecho más',
  i07term: 'Mucho peor que antes; me duró el resto del día|Bastante peor, durante horas|Peor; tardé en quitármelo de encima|Algo peor durante un rato|Un poco peor, enseguida se me pasó|Igual que antes|Un poco mejor durante un rato|Mejor que antes|Bastante mejor, durante horas|Muy bien; me cambió el día|Mucho mejor que antes; de lo mejor de la semana',
  i08irme: 'Nada: no pensé en irme|Se me pasó por la cabeza una vez|Lo pensé un par de veces, sin ganas|Alguna vez miré la hora|A ratos prefería estar en otro sitio|La mitad del rato quería irme|Más rato queriendo irme que quedarme|Buscaba un buen momento para irme|Quería irme casi todo el rato|Estuve a punto de irme o de poner una excusa|Todo el rato; me fui en cuanto pude',
  i09libr: 'Totalmente cohibido: no dije nada de lo que pensaba|Casi bloqueado; solo respondía lo justo|Muy contenido: me callé casi todo|Me callé bastantes cosas|Me callé alguna cosa que quería decir|Mitad y mitad|Dije casi todo, con algún freno|Bastante suelto: solo me guardé una cosa|Suelto casi todo el rato|Dije e hice lo que quise, con un momento de duda|Totalmente libre: fui como soy cuando estoy solo o en confianza',
  i10prod: 'Nada: sentí que perdía el tiempo|Casi nada|Saqué una cosa pequeña|Sirvió de poco|Algo sirvió, menos de lo que esperaba|Sirvió, sin más|Sirvió para algo concreto|Bastante útil: avancé en algo que me importa|Muy útil|Muy útil, y sé qué voy a hacer con ello|De lo más útil del mes',
  i11comp: 'No me comparé con nadie|Me comparé una vez y se me pasó|Me comparé un par de veces|Alguna comparación suelta, sin peso|A ratos me comparaba|Me comparé la mitad del rato|Me comparé más de la mitad del rato|Bastante: me cambió cómo estaba|Mucho: me costaba pensar en otra cosa|Casi todo el rato|Todo el rato: no pude dejar de compararme',
  i12cari: 'Nada: sentí que sobraba|Casi nada; pasé desapercibido y lo noté|Muy poco: nadie siguió lo que decía|Poco: alguna respuesta por educación|Algo menos de lo normal en mí|Lo normal en mí|Algo más de lo normal en mí|Noté interés por lo que decía|Noté que apetecía estar conmigo|Muy carismático: llevé el rato con naturalidad|De las veces que más he gustado a la gente',
  i13atra: 'Nada: habría preferido que no me vieran|Muy poco; evité que me mirasen|Poco: me vi mal casi todo el rato|Menos de lo normal en mí|Algo menos de lo normal en mí|Lo normal en mí|Algo más de lo normal en mí|Me vi bien|Me vi muy bien casi todo el rato|Muy atractivo, y noté que se fijaban|De los días que más atractivo me he sentido',
  i14term: 'Nada: quería que siguiera|Se me pasó por la cabeza una vez|Lo pensé un par de veces|Alguna vez miré la hora|A ratos quería que acabara|La mitad del rato quería que acabara|Más rato queriendo que acabara que que siguiera|Tenía bastantes ganas de que acabara|Lo quería casi todo el rato|Contaba los minutos|Todo el rato: solo quería que acabara',
  i15inte: 'Ninguno: estaba por obligación|Casi ninguno|Poco: respondía por educación|Me interesó algún momento suelto|Me interesó menos de la mitad|A medias|Me interesó más de la mitad|Bastante: hice preguntas porque quería saber|Mucho: estaba atento casi todo el rato|Muchísimo: se me pasó el tiempo volando|Total: no habría querido estar en otro sitio',
}).map(([k, v]) => [k, v.split('|')]));
const POLOS = { i01inva: ['Racional', 'Emocional'], i02conf: ['Fuera', 'Dentro'], i03raci: ['No pensé nada', 'Lo pensé todo'], i04auto: ['Pendiente de la conversación', 'Pendiente de mí'], i05dive: ['Pesado', 'Divertidísimo'], i06esfu: ['Salió solo', 'Agotador'], i07term: ['Acabé mucho peor', 'Acabé mucho mejor'], i08irme: ['Nada', 'Todo el rato'], i09libr: ['Cohibido', 'Libre'], i10prod: ['No sirvió', 'Muy útil'], i11comp: ['No me comparé', 'Todo el rato'], i12cari: ['Nada', 'Muchísimo'], i13atra: ['Nada', 'Muchísimo'], i14term: ['Nada', 'Todo el rato'], i15inte: ['Por obligación', 'Total'] };
const polosDe = it => [String(it.left || '').trim() || POLOS[it.id]?.[0] || 'Nada', String(it.right || '').trim() || POLOS[it.id]?.[1] || 'Al máximo'];
function notaDe(it, n) {
  const suya = String(it.anchors?.[n] ?? ''); if (suya.trim()) return suya; if (NOTAS[it.id]?.[n]) return NOTAS[it.id][n];
  if (!String(it.left || '').trim() && !String(it.right || '').trim()) return ['Nada', 'Casi nada', 'Muy poco', 'Poco', 'Algo menos de la mitad', 'La mitad', 'Algo más de la mitad', 'Bastante', 'Mucho', 'Casi al máximo', 'Al máximo'][n];
  const [a, b] = polosDe(it); return ['Del todo: ' + a, 'Casi del todo: ' + a, 'Claramente: ' + a, 'Más bien: ' + a, 'Un poco más cerca de: ' + a, 'Justo en medio', 'Un poco más cerca de: ' + b, 'Más bien: ' + b, 'Claramente: ' + b, 'Casi del todo: ' + b, 'Del todo: ' + b][n];
}
function escalaHTML(k, nombre, valor, { it = null, ayuda = '' } = {}) {
  const set = hay(valor);
  return `<div class="escala${set ? '' : ' sin'}" data-esc="${esc(k)}"><div class="cab"><span>${esc(nombre)}</span>${it ? '' : `<b>${set ? esc(valor) : '–'}</b>`}</div>
    ${ayuda ? `<div class="mute peq">${esc(ayuda)}</div>` : ''}
    ${it ? pasosHTML(valor, nombre, n => notaDe(it, n)) + polosHTML(...polosDe(it)) + '<div class="def" aria-live="polite"></div>'
      : `<input type="range" min="0" max="100" step="1" value="${set ? esc(valor) : 50}" aria-label="${esc(nombre)}"><button type="button" class="borrar-v"${set ? '' : ' hidden'}>Dejar sin responder</button>`}</div>`;
}
function montarEscalas(raiz, valores) {
  const pinta = (box, nuevo) => {
    const k = box.dataset.esc, v = valores[k], set = hay(v), it = S.items.get(k); box.classList.toggle('sin', !set);
    $$('[data-v]', box).forEach(b => b.setAttribute('aria-pressed', set && b.dataset.v === String(v)));
    ponDef($('.def', box), set && it ? notaDe(it, +v) : '', v, nuevo);
  };
  $$('[data-esc]', raiz).forEach(b => pinta(b));
  raiz.addEventListener('click', e => { const b = e.target.closest('[data-esc] [data-v]'); if (!b) return; const box = b.closest('[data-esc]'), k = box.dataset.esc; valores[k] = String(valores[k] ?? '') === b.dataset.v ? '' : b.dataset.v; pinta(box, true); });
}
/** Cambios de una sola vez en las preguntas, cuando ya se ha descargado todo. Ids fijos: hacerlo en dos aparatos no duplica nada */
async function migrar() {
  if ((ajustes().mig || 0) >= 2 || !S.items.has('i08irme')) return;
  await guardarAjustes({ mig: 2 });
  const t = S.items.get('i14term'); if (t && t.active !== false) { t.active = false; await encolar('items', t); } // preguntaba lo mismo que i08irme
  const nuevas = [['i20cuan', 'Con cuánta gente', 'Con una persona\nCon dos o tres\nEn un grupo de cuatro a ocho\nEn un grupo más grande\nHabía gente, pero estaba solo'], ['i21quie', 'Quién era', 'Amigos\nFamilia\nPareja o alguien que me gusta\nCompañeros de clase o trabajo\nConocidos\nDesconocidos\nDe varios tipos'], ['i22como', 'Cómo fue', 'En persona\nPor llamada o vídeo\nPor mensajes'], ['i23empe', 'Quién empezó', 'Yo\nLa otra persona\nEstaba planeado\nSurgió sin más']];
  for (const [n, [id, name, options]] of nuevas.entries()) if (!S.items.has(id)) { const it = { id, name, type: 'choice', options, order: .1 + n / 10, active: true }; S.items.set(id, it); await encolar('items', it); }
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
function comoTexto(e, sinDia = false, pub = V.discreto) {
  const l = [tituloFecha(e.fecha)];
  if (e.tipo !== 'normal' || forma(e)) l.push(nombreTipo(e));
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
  if (forma(e) === 'memoria' && e.datos.epoca) l.push('De cuándo es: ' + e.datos.epoca);
  for (const a of Object.values(e.datos?.aspectos || {})) l.push(a.n + ' ' + a.v + '/10: ' + a.nota);
  const tx = pub ? publico(e) : textoDe(e); if (tx) l.push('', tx);
  const r = regDia(e.fecha), nums = MEDIDAS.filter(m => hay(r[m.k]) && !(pub && esPriv('medida', m.k))).map(m => m.pal ? m.n + ': ' + r[m.k] : m.n + ' ' + r[m.k] + (m.esc ? '/10' : uni(m)));
  if (nums.length && !sinDia) l.push('', nums.join(' · '));
  const et = (e.etiquetas || []).filter(t => !(pub && esPriv('etiqueta', t))); if (et.length) l.push('Etiquetas: ' + et.join(', '));
  if (e.lugar) l.push('Lugar: ' + e.lugar);
  return l.join('\n');
}

/* ---------- router ---------- */
const vista = () => $('#vista');
function ruta() { const h = location.hash.replace(/^#\/?/, ''); const [p, q] = h.split('?'); return { partes: p.split('/').filter(Boolean), q: new URLSearchParams(q || '') }; }
let renderActual = null;
const ocupado = () => !!document.querySelector('[data-editando],.panelsel,[data-marcando]') || !!document.activeElement?.matches('#vista input,#vista textarea,#vista select');
function refrescar() { if (!renderActual || ocupado()) return; const y = scrollY; altura = y; renderActual(); altura = 0; if (scrollY !== y) scrollTo(0, y); }
const ORDEN = ['calendario', 'inicio', 'graficas'];
let animar = '', tabActual = 'inicio';
function poner(titulo, html, { atras = false, tab = '', hoja = false } = {}) {
  const b = document.body; b.classList.toggle('escribiendo', hoja); b.classList.remove('portada', 'baja');
  b.classList.remove('cheq'); $('#acciones').hidden = !hoja; $('#btnMarca').hidden = true;
  $('#titulo').textContent = titulo; $('#atras').hidden = !atras; $('#menu').hidden = atras;
  if (tab !== tabActual || animar) {
    const a = ORDEN.indexOf(tabActual), z = ORDEN.indexOf(tab);
    if (animar === 'tab') animar = a < 0 || z < 0 || a === z ? 'sube' : z > a ? 'der' : 'izq';
    if (tab) tabActual = tab;
  }
  $$('#tabs a').forEach(a => { const on = a.dataset.t === tab; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  barraColor();
  const v = vista(); v.innerHTML = html; v.classList.remove('der', 'izq', 'sube', 'entra', 'sale');
  if (animar) { void v.offsetWidth; v.classList.add(hoja && animar !== 'sale' ? 'sube' : animar); animar = ''; }
}
let alSalir = null; // lo que haya que guardar antes de cambiar de pantalla
/* Al volver atrás, cada pantalla aparece donde se dejó */
let paso = 0, lugares = new Map(), claveAhora = '';
function navegar(ev) {
  if (alSalir) { const f = alSalir; alSalir = null; f(true); }
  if (claveAhora) lugares.set(claveAhora, scrollYPrevio);
  const n = history.state?.n, vuelve = n !== undefined && n < paso, repite = n === paso;
  if (n === undefined) { paso++; history.replaceState({ n: paso }, ''); } else paso = n;
  claveAhora = String(paso);
  const { partes, q } = ruta();
  const [a, b, c] = partes;
  cerrarPanel();
  const esTab = !b && ['', 'calendario', 'graficas', 'historial'].includes(a || '');
  animar = !ev || repite ? '' : esTab && !vuelve ? 'tab' : vuelve ? 'sale' : 'entra';
  const r = !a || a === 'historial' ? () => vInicio(q)
    : a === 'escribir' ? () => vEditor(q.get('tipo') || 'normal', b, q.get('fecha'), q.get('c') || 'test', q.has('nueva'))
    : a === 'entrada' ? () => vEntrada(b, q.get('f'))
    : a === 'calendario' ? () => /^\d{4}$/.test(b || '') ? vAnio(b) : vCalendario(b)
    : a === 'dia' ? () => vDia(b)
    : a === 'notas' ? () => vNotas()
    : a === 'nota' ? () => vNota(b, q.has('nueva'))
    : a === 'graficas' ? () => vGraficas()
    : a === 'ajustes' ? () => vAjustes()
    : a === 'items' ? () => vItems(b || 'test')
    : a === 'cuestionarios' || a === 'test' ? () => vTest()
    : a === 'momentos' ? () => vMomentos()
    : a === 'creencias' ? () => vCreencias()
    : a === 'vocabulario' ? () => b ? vConcepto(b) : vVocabulario()
    : a === 'temas' ? () => vTemas()
    : a === 'tema' ? () => c === 'buscar' ? vTemaBuscar(b) : vTema(b)
    : a === 'listas' ? () => vListas()
    : a === 'lista' ? () => vLista(b)
    : a === 'sucesos' ? () => vSucesos()
    : a === 'suceso' ? () => vSuceso(b)
    : a === 'comparar' ? () => vComparar(b)
    : a === 'compartir' ? () => vCompartir()
    : a === 'medidas' ? () => vMedidas()
    : a === 'privado' ? () => vPrivado()
    : a === 'etiquetas' ? () => vEtiquetas()
    : a === 'guias' ? () => vGuias()
    : () => vInicio(q);
  if (!cfg.u && !S.entradas.size) { renderActual = null; vConectar(); return; }
  renderActual = r;
  const y = vuelve ? lugares.get(claveAhora) || 0 : 0; altura = y;
  r(); altura = 0;
  scrollTo(0, y); scrollYPrevio = y;
}
let scrollYPrevio = 0, altura = 0;
addEventListener('scroll', () => { scrollYPrevio = scrollY; document.body.classList.toggle('baja', scrollY > 150); if (document.body.classList.contains('portada')) barraColor(scrollY > 150 ? '' : Cielo.pinta()); }, { passive: true });

/* ---- paneles: se cierran con el gesto de volver del móvil ---- */
function alAtras(fn) { if (!('CloseWatcher' in window)) return () => {}; try { const w = new CloseWatcher(); w.onclose = fn; return () => { w.onclose = null; w.destroy(); }; } catch { return () => {}; } }
function quitarPanel(d) { d.classList.add('sale'); setTimeout(() => d.remove(), 170); }
/** Panel que sube desde abajo. fn(caja, cerrar) lo monta */
function panel(titulo, html, fn = () => {}) {
  cerrarPanel();
  const d = document.createElement('div'); d.className = 'panelsel'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', titulo);
  d.innerHTML = `<div class="caja"><b class="pt">${esc(titulo)}</b>${html}</div>`; document.body.appendChild(d);
  let hecho = false; const cerrar = () => { if (hecho) return; hecho = true; cerrarPanelSel = null; suelta(); quitarPanel(d); }, suelta = alAtras(cerrar);
  cerrarPanelSel = cerrar; d.addEventListener('click', ev => { if (ev.target === d) cerrar(); }); d.addEventListener('keydown', ev => { if (ev.key === 'Escape') cerrar(); });
  fn(d, cerrar); return cerrar;
}
function abrirCajon() {
  cerrarPanel();
  const d = document.createElement('div'); d.className = 'cajon'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Menú');
  const nr = repasos().length;
  const g = (k, n, l, fila) => `<details class="lg" data-lg="${k}"${(V.plegado || []).includes(k) ? '' : ' open'}><summary>${im(k)}<span>${n}</span></summary>${l.map(fila).join('') || '<a class="sub" href="#/ajustes"><span class="mute">Crear en Ajustes</span></a>'}</details>`;
  const L = [['momentos', 'Cartas y memorias'], ['notas', 'Notas'], ['vocabulario', 'Vocabulario', nr || ''], ['test', 'Test de interacciones'], ['creencias', 'Creencias a prueba', '', 'comparar'], ['sucesos', 'Contar algo que se repite'], 0, ['compartir', 'Compartir'], ['privado', 'Privado'], ['medidas', 'Qué registro cada día'], ['guias', 'Plantillas', '', 'plantillas'], ['ajustes', 'Ajustes']];
  d.innerHTML = `<nav class="lat"><div class="lcab">${Cielo.html()}<b>Diario</b></div>${g('listas', 'Listas', listas(), l => `<a class="sub" href="#/lista/${esc(l.id)}"><span>${esc(l.datos.nombre)}</span></a>`)}${g('temas', 'Temas', temas().filter(t => !t.datos.creencia), t => `<a class="sub" href="#/tema/${esc(t.id)}"><i style="--h:${+t.datos.h || 0}"></i><span>${esc(t.datos.nombre)}</span></a>`)}<hr>${L.map(x => x ? `<a href="#/${x[0]}">${im(x[3] || x[0])}<span>${x[1]}</span>${x[2] ? `<em aria-label="${x[2]} por repasar">${x[2]}</em>` : ''}</a>` : '<hr>').join('')}${!cfg.u ? '<p class="falta">Sin conectar con Google. Abre tu enlace de emparejamiento.</p>' : $('#menu').classList.contains('mal') ? `<p class="falta">Hay ${S.cola} ${S.cola === 1 ? 'cambio' : 'cambios'} sin subir. Siguen guardados en el móvil.</p>` : ''}</nav>`;
  document.body.appendChild(d);
  Cielo.pinta($('.lcab', d));
  $$('[data-lg]', d).forEach(x => x.addEventListener('toggle', () => guardarV({ plegado: $$('[data-lg]:not([open])', d).map(y => y.dataset.lg) })));
  let hecho = false; const cerrar = () => { if (hecho) return; hecho = true; cerrarPanelSel = null; suelta(); quitarPanel(d); }, suelta = alAtras(cerrar);
  cerrarPanelSel = cerrar; d.addEventListener('click', ev => { if (ev.target === d || ev.target.closest('a')) cerrar(); }); d.addEventListener('keydown', ev => { if (ev.key === 'Escape') cerrar(); });
  let x0 = null; d.addEventListener('touchstart', ev => { x0 = ev.touches[0].clientX; }, { passive: true }); d.addEventListener('touchend', ev => { if (x0 !== null && ev.changedTouches[0].clientX < x0 - 60) cerrar(); x0 = null; }, { passive: true });
  $('summary', d).focus({ preventScroll: true });
}

/* ---------- vistas ---------- */
const lecturas = id => S.entradas.get('lectura-' + id)?.datos?.veces || [];
/** Entrada en el listado: lo general de ese día. El texto solo asoma, por la palabra encontrada, cuando se busca */
function filaEntrada(e, q) {
  const r = regDia(e.fecha), an = r.animo, d = e.fecha ? fechaDe(e.fecha) : null, nf = (e.fotos || []).length, nl = lecturas(e.id).length, np = palabrasDe(e);
  const fs = fragmentosDe(e.id), ts = [...new Set(fs.flatMap(f => f.datos.temas))].filter(t => !oculto('tema', t)).map(t => S.entradas.get(t)).filter(t => t && !t.borrado), et = (e.etiquetas || []).filter(t => !oculto('etiqueta', t));
  const pend = fs.some(esPendiente) || (e.tipo === 'experimento' && e.estado === 'abierto');
  let res = '';
  if (q) { const t = [textoDe(e), e.datos?.prediccion, e.datos?.hechos, ...Object.values(e.datos?.respuestas || {}).filter(a => a.type === 'text').map(a => a.value)].filter(Boolean).join(' ').replace(/\s+/g, ' '), i = norm(t).indexOf(norm(q).split(/\s+/)[0]); if (i >= 0) res = (i > 40 ? '…' : '') + t.slice(Math.max(0, i - 40), i + 90) + '…'; }
  const datos = NUMS.filter(m => hay(r[m.k])).map(m => `<span class="dato">${m.esc ? `<i style="${cielo(r[m.k])}">${esc(r[m.k])}</i>` : ''}${esc(nombreMed(m.k))}${m.esc ? '' : ' ' + dec(+r[m.k]) + uni(m)}</span>`).join('');
  const pal = lasPalabras(r.siento);
  return `<a class="ent dia" href="#/entrada/${esc(e.id)}" aria-label="${esc(tituloFecha(e.fecha))}"><span class="fch${hay(an) ? ' con' : ''}"${hay(an) ? ` style="${cielo(an)}"` : ''}><small>${d ? LETRAS[d.getDay()] : ''}</small><b>${d ? d.getDate() : '–'}</b><small>${d ? MESES[d.getMonth()].slice(0, 3) + (d.getFullYear() === new Date().getFullYear() ? '' : ' ' + String(d.getFullYear()).slice(2)) : ''}</small></span><span class="cu">
    ${e.tipo !== 'normal' || forma(e) ? `<span class="tipo">${forma(e) ? im(forma(e), 'p') : ''}${esc(nombreTipo(e))}${forma(e) === 'memoria' && e.datos.epoca ? ', ' + esc(e.datos.epoca) : ''}${cerrada(e) ? ', hasta el ' + corta(e.datos.abre) : ''}</span>` : ''}
    <span class="gen">${np ? `<span>${nPal(np)}</span>` : ''}${e.lugar ? `<span class="lug">${esc(e.lugar.split(',')[0])}</span>` : ''}</span>
    ${res ? `<span class="res">${esc(res)}</span>` : ''}
    ${datos ? `<span class="datos">${datos}</span>` : ''}
    ${pal.length || et.length || ts.length ? `<span class="chips">${ts.map(t => `<span class="chip tm" style="--h:${+t.datos.h || 0}">${esc(t.datos.nombre)}</span>`).join('')}${et.map(t => `<span class="chip">${esc(t)}</span>`).join('')}${pal.slice(0, 4).map(w => `<span class="chip sent" style="--c:${CIELO[grupoDe(w)?.[1] ?? 5]}">${esc(w)}</span>`).join('')}</span>` : ''}</span>
    <span class="sen">${nf ? `<span class="mini" data-mini="${esc(e.fotos[0])}" aria-label="${nf === 1 ? '1 foto' : nf + ' fotos'}">${im('foto')}${nf > 1 ? `<b>${nf}</b>` : ''}</span>` : ''}${pend ? `<span aria-label="Tiene algo pendiente">${im('pendiente', 'p')}</span>` : ''}${nl ? `<span class="nl" aria-label="Leída ${vecesTxt(nl)}">${im('leida', 'p')}${nl}</span>` : ''}</span></a>`;
}
/** Miniaturas del listado: se hacen una vez y se guardan aparte, para no abrir la foto entera */
async function miniaturas(raiz) {
  for (const s of $$('[data-mini]:not(.ya)', raiz)) {
    s.classList.add('ya'); const id = (await meta('fotosSubidas'))?.[s.dataset.mini] || s.dataset.mini;
    try {
      let m = (await idbGet('fotos', 'mini:' + id))?.dataUrl;
      if (!m) { const f = await idbGet('fotos', id); if (!f) continue; const i = new Image(); i.src = f.dataUrl; await i.decode(); const c = document.createElement('canvas'), l = Math.min(i.width, i.height); c.width = c.height = 128; c.getContext('2d').drawImage(i, (i.width - l) / 2, (i.height - l) / 2, l, l, 0, 0, 128, 128); m = c.toDataURL('image/jpeg', .8); await idbPut('fotos', { id: 'mini:' + id, dataUrl: m }); }
      $('.i3', s).outerHTML = `<img class="fmini" src="${m}" alt="" width="52" height="52">`;
    } catch {}
  }
}
const ORDENES = { nuevas: 'Más recientes primero', antiguas: 'Más antiguas primero', editadas: 'Última edición', largas: 'Más largas primero' };
const enOrden = l => V.orden === 'antiguas' ? l.reverse() : V.orden === 'editadas' ? l.sort((a, b) => String(b.editado || b.creado).localeCompare(String(a.editado || a.creado))) : V.orden === 'largas' ? l.map(e => [palabrasDe(e), e]).sort((a, b) => b[0] - a[0]).map(x => x[1]) : l;
let hechas = { clave: '', n: 0 }; // cuántas entradas se habían ido abriendo, para volver al mismo sitio
function vInicio(q = new URLSearchParams()) {
  const hoy = diaDiario(), todas = ordenadas(), dias = diasEscritos(), fh = fechaDe(hoy), an = regDia(hoy).animo;
  const F = { q: q.get('q') || '', et: q.get('etiqueta') || '', tipo: q.get('tipo') || '', tema: q.get('tema') || '', leer: q.get('leer') || '', mes: q.get('mes') || '' };
  const deHoy = todas.find(e => e.fecha === hoy && e.tipo === 'normal' && !forma(e)), nr = repasos().length;
  const mesAnt = iso(new Date(fh.getFullYear(), fh.getMonth() - 1, 1)).slice(0, 7), toca = fh.getDate() <= 10 && diasEscritos(mesAnt).size > 2 && !todas.some(e => forma(e) === 'mes' && e.datos.mes === mesAnt);
  const mesAtras = n => { const h = fechaDe(hoy), d = new Date(h.getFullYear(), h.getMonth() - n, 1); d.setDate(Math.min(h.getDate(), new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); };
  const hace = [[1, 'Hace un mes'], [6, 'Hace seis meses'], ...Array.from({ length: 60 }, (_, i) => [(i + 1) * 12, i ? 'Hace ' + (i + 1) + ' años' : 'Hace un año'])].flatMap(([n, t]) => { const f = mesAtras(n), e = todas.find(e => e.fecha === f && e.texto && !cerrada(e)); return e ? [[t, e]] : []; });
  poner('Diario', `<div class="arriba">
    <section class="cielo">${Cielo.html()}<div class="cz"><p class="hd">${DIAS[fh.getDay()]}</p><p class="hf">${fh.getDate()} de ${MESES[fh.getMonth()]}</p></div>
      ${dias.size ? `<p class="hc"><span><b>${diasEscritos(hoy.slice(0, 7)).size}</b> días escritos este mes</span><span><b>${nNum(dias.size)}</b> en total</span></p>` : ''}</section>
    <div class="lanza"><button class="prim grande" id="nueva">${im('escribir')}<span>${deHoy ? 'Seguir con la de hoy' : 'Escribir'}</span></button>
      <div class="rapidos">${deHoy ? '<button id="otra">Otra entrada</button>' : ''}${oculto('cuest', 'test') ? '' : `<button data-c="test">${im('test')}Test de interacciones</button>`}</div>
      <a class="como" href="#/dia/${hoy}">${hay(an) ? `${im('c' + Math.round(+an))}<span><b>Ánimo ${esc(an)}</b>${esc(definicion('animo', an))}</span>` : `${im('c6')}<span><b>¿Cómo estás?</b>Responder ahora, sin escribir</span>`}</a></div>
    ${llegadas().map(e => `<a class="llega" href="#/entrada/${esc(e.id)}">${im('carta')}<span><b>Ha llegado una carta</b>La escribiste el ${corta(e.fecha)}</span></a>`).join('')}
    ${toca ? `<button class="llega" id="mesrev">${im('mes')}<span><b>Revisión de ${MESES[+mesAnt.slice(5) - 1]}</b>El mes acaba de cerrarse. Escribiste ${diasTxt(diasEscritos(mesAnt).size)}</span></button>` : tocaCopia() ? `<button class="llega" id="copiames">${im('privado')}<span><b>Copia de seguridad</b>${ajustes().copia ? 'Hace más de un mes de la última' : 'Guarda tu diario fuera del móvil'}</span></button>` : ''}
    ${hace.length || todas.length > 9 ? `<div class="hace">${hace.map(([t, e]) => `<a href="#/entrada/${esc(e.id)}"><small>${t}</small><b>${esc(tituloFecha(e.fecha))}</b></a>`).join('')}${nr ? `<a href="#/vocabulario"><small>Vocabulario</small><b>${nr === 1 ? '1 palabra por repasar' : nr + ' palabras por repasar'}</b></a>` : ''}<button id="azar">${im('azar')}<span>Releer un día al azar</span></button></div>` : ''}</div>
    <div class="busca"><input type="search" id="buscar" placeholder="Buscar" value="${esc(F.q)}" aria-label="Buscar en el diario" enterkeyhint="search"><button id="filtros">Filtrar</button></div>
    <div class="chips" id="activos"></div><p class="mute peq" id="cuenta" hidden></p><div id="lista"></div><div id="fin"></div>`, { tab: 'inicio' });
  if ($('#copiames')) $('#copiames').onclick = pedirCopia;
  { const l = todas.find(e => e.lat); if (l) Cielo.lugar(l.lat, l.lon); } Cielo.pinta($('.cielo')); if (V.tiempo) Cielo.mirar().then(si => { if (si && $('.cielo')) { Cielo.pinta($('.cielo')); if (document.body.classList.contains('portada') && scrollY < 150) barraColor(Cielo.pinta()); } });
  let res = [], n = 0, mes = '', clave = '';
  const filtra = () => {
    const ps = norm(F.q).split(/\s+/).filter(Boolean);
    return todas.filter(e => {
      if (F.et && !(e.etiquetas || []).includes(F.et)) return false;
      if (F.mes && !e.fecha.startsWith(F.mes)) return false;
      if (F.tipo === 'fotos') { if (!(e.fotos || []).length) return false; }
      else if (F.tipo === 'pendiente') { if (!(e.tipo === 'experimento' && e.estado === 'abierto') && !fragmentosDe(e.id).some(esPendiente)) return false; }
      else if (FORMAS[F.tipo]) { if (forma(e) !== F.tipo) return false; }
      else if (F.tipo && (e.tipo !== F.tipo || forma(e))) return false;
      if (F.tema && !fragmentosDe(e.id).some(f => f.datos.temas.includes(F.tema))) return false;
      if (F.leer && !lecturas(e.id).length !== (F.leer === 'no')) return false;
      if (!ps.length) return true;
      const h = norm([textoDe(e), (e.etiquetas || []).filter(t => !oculto('etiqueta', t)).join(' '), e.lugar, tituloFecha(e.fecha), e.fecha ? fechaLarga(e.fecha) : '', e.datos?.prediccion, e.datos?.hechos, ...Object.values(e.datos?.respuestas || {}).map(a => a.type === 'text' ? a.value : '')].join(' '));
      return ps.every(p => h.includes(p));
    });
  };
  const mas = c => {
    let h = ''; const porMes = V.orden === 'nuevas' || V.orden === 'antiguas';
    for (const e of res.slice(n, n + c)) { const m = e.fecha.slice(0, 7); if (porMes && m !== mes) { mes = m; h += `<div class="mes">${MESES[+m.slice(5) - 1]} ${m.slice(0, 4)}</div>`; } h += filaEntrada(e, F.q); }
    n = Math.min(res.length, n + c); hechas = { clave, n }; $('#lista').insertAdjacentHTML('beforeend', h); miniaturas($('#lista'));
  };
  const pintar = primera => {
    const con = [F.et && ['et', F.et], F.tipo && ['tipo', { normal: 'Entradas', test: 'Cuestionarios', experimento: 'Experimentos', fotos: 'Con fotos', pendiente: 'Con algo pendiente' }[F.tipo] || FORMAS[F.tipo]?.n], F.tema && ['tema', S.entradas.get(F.tema)?.datos?.nombre], F.leer && ['leer', F.leer === 'no' ? 'Sin leer' : 'Leídas'], F.mes && ['mes', MESES[+F.mes.slice(5) - 1] + ' ' + F.mes.slice(0, 4)]].filter(Boolean);
    const hay = con.length || F.q; clave = JSON.stringify(F) + V.orden;
    $('.arriba').hidden = !!hay; document.body.classList.toggle('portada', !hay); if (!hay && scrollY < 150) barraColor(Cielo.pinta()); else barraColor();
    $('#activos').innerHTML = con.map(([k, t]) => `<button class="chip on" data-quita="${k}">${esc(t)} <span class="x">×</span></button>`).join('');
    res = enOrden(filtra()); n = 0; mes = ''; $('#lista').innerHTML = '';
    $('#cuenta').hidden = !hay; $('#cuenta').textContent = res.length + (res.length === 1 ? ' entrada' : ' entradas') + ', ' + nPal(res.reduce((a, e) => a + palabrasDe(e), 0));
    if (!res.length) $('#lista').innerHTML = `<p class="vacio">${hay ? 'Ninguna entrada con estos filtros.' : 'Tu primera entrada aparecerá aquí.'}</p>`;
    mas(primera && altura && hechas.clave === clave ? Math.max(20, hechas.n) : 20);
    const p = new URLSearchParams(); for (const [k, v] of [['q', F.q], ['etiqueta', F.et], ['tipo', F.tipo], ['tema', F.tema], ['leer', F.leer], ['mes', F.mes]]) if (v) p.set(k, v);
    if (!primera) history.replaceState(history.state, '', '#/' + (p.toString() ? '?' + p : ''));
  };
  pintar(true);
  const ob = new IntersectionObserver(es => { if (!$('#fin')) return ob.disconnect(); if (es.some(x => x.isIntersecting) && n < res.length) { mas(30); ob.unobserve($('#fin')); ob.observe($('#fin')); } }, { rootMargin: '900px' }); ob.observe($('#fin'));
  let t; $('#buscar').addEventListener('input', ev => { clearTimeout(t); t = setTimeout(() => { if (!$('#buscar')) return; F.q = ev.target.value.trim(); pintar(); if (F.q) scrollTo(0, 0); }, 180); });
  $('#activos').onclick = ev => { const b = ev.target.closest('[data-quita]'); if (b) { F[b.dataset.quita] = ''; pintar(); } };
  $('#filtros').onclick = () => {
    const g = (k, t, l) => l.length ? `<p class="gt">${t}</p><div class="chips">${l.map(([v, n, h]) => `<button class="chip${h !== undefined ? ' tm' : ''}"${h !== undefined ? ` style="--h:${h}"` : ''} data-k="${k}" data-v="${esc(v)}" aria-pressed="${F[k] === v}">${esc(n)}</button>`).join('')}</div>` : '';
    panel('Filtrar', `<div class="fil">${g('tipo', 'Qué', [['normal', 'Entradas'], ...Object.entries(FORMAS).map(([k, f]) => [k, f.n]), ['test', 'Test de interacciones'], ['pendiente', 'Con algo pendiente'], ['fotos', 'Con fotos']])}${g('leer', 'Lectura', [['no', 'Sin leer'], ['si', 'Leídas']])}${g('et', 'Etiquetas', etiquetasUsadas().map(t => [t, t]))}${g('tema', 'Temas', temas().map(t => [t.id, t.datos.nombre, +t.datos.h || 0]))}<label for="fmes">Mes</label><input type="month" id="fmes" value="${F.mes}" max="${hoy.slice(0, 7)}"></div><button class="prim" data-si>Ver entradas</button>`, (d, cerrar) => {
      d.addEventListener('click', ev => { const b = ev.target.closest('[data-k]'); if (b) { const { k, v } = b.dataset; F[k] = F[k] === v ? '' : v; $$(`[data-k="${k}"]`, d).forEach(x => x.setAttribute('aria-pressed', x.dataset.v === F[k])); pintar(); } if (ev.target.closest('[data-si]')) { cerrar(); scrollTo(0, 0); } });
      $('#fmes', d).onchange = ev => { F.mes = ev.target.value; pintar(); };
    });
  };
  $('#azar') && ($('#azar').onclick = () => { const l = todas.filter(e => e.texto && !cerrada(e) && e.fecha < masDias(hoy, -14)); if (l.length) location.hash = '#/entrada/' + l[Math.floor(Math.random() * l.length)].id; });
  $('#nueva').onclick = () => location.hash = deHoy ? '#/escribir/' + deHoy.id : '#/escribir?tipo=normal';
  $('#otra') && ($('#otra').onclick = () => location.hash = '#/escribir?tipo=normal');
  $('#mesrev') && ($('#mesrev').onclick = () => { formaPedida = 'mes'; location.hash = '#/escribir?tipo=normal'; });
  $$('[data-c]').forEach(b => b.onclick = () => location.hash = '#/escribir?tipo=test&c=' + encodeURIComponent(b.dataset.c));
}

/* ---- guías: preguntas a la vista mientras se escribe. Nunca se meten en el texto ---- */
const GUIAS = [
  { id: 'gracias', n: 'Dar gracias', d: 'Lo bueno que ha habido', p: ['¿Qué tres cosas de hoy agradeces?', '¿Quién tuvo que ver en alguna de ellas?', '¿Qué hiciste tú para que pasara?', '¿Qué das por hecho y echarías de menos?'] },
  { id: 'oracion', n: 'Oración', d: 'Hablar con Dios, o en silencio', p: ['¿Por qué quieres dar gracias?', '¿Por quién quieres pedir?', '¿Qué te pesa y quieres soltar?', '¿Qué te ha quedado de este rato en silencio?'] },
  { id: 'mejor', n: 'Mi mejor futuro', d: 'Cómo sería si todo saliera bien', p: ['Dentro de unos años todo ha ido lo mejor posible. ¿Cómo es tu vida?', '¿Cómo es un día cualquiera? ¿Con quién estás?', '¿Qué hiciste tú para llegar ahí?', '¿Qué parte de eso ya está pasando?'] },
  { id: 'aprendi', n: 'Lo que he aprendido', d: 'Antes de que se escape', p: ['¿Qué has entendido hoy que ayer no veías?', '¿Qué pasó para que lo vieras?', '¿Ya lo habías pensado antes? ¿Qué cambia ahora?', '¿Dónde podrás probarlo esta semana?'] },
  { id: 'normal', n: 'Un día normal', d: 'Lo que nunca cuento porque es de siempre', p: ['¿Qué has hecho desde que te has levantado, paso a paso?', '¿Qué olores, ruidos o frases tiene un día así?', '¿Qué parte echarías de menos si dejara de existir?'] },
  { id: 'decision', n: 'Una decisión', d: 'Para aclararme', p: ['¿Qué tienes que decidir, y para cuándo?', '¿Qué opciones hay? ¿Falta alguna?', '¿Qué le dirías a un amigo en tu lugar?', '¿Qué eliges si nadie se fuera a enterar?', '¿Qué crees que pasará? Apúntalo para compararlo.'] },
  { id: 'sueno', n: 'Un sueño', d: 'Mientras aún lo recuerdas', p: ['¿Qué pasaba? Escríbelo en presente, tal como salga.', '¿Quién estaba?', '¿Qué sentías dentro del sueño? ¿Y al despertar?'] },
  { id: 'compromiso', n: 'Compromiso', d: 'Algo que vas a hacer', p: ['¿Qué vas a hacer, en concreto?', '¿Cuándo y dónde?', '¿Qué puede impedirlo, y qué harás si pasa?', 'Toca «Compromiso», abajo, en ese párrafo. Te lo enseñaré la próxima vez que escribas.'] },
  { id: 'experimento', n: 'Experimento', d: 'Comprobar lo que crees que pasará', p: ['¿Qué crees que va a pasar? Dilo de forma que se pueda comprobar.', '¿Hasta qué punto lo crees?', '¿Qué vas a hacer para comprobarlo, y cuándo?', 'Toca «Experimento», abajo, en ese párrafo. Te lo enseñaré la próxima vez que escribas.'] },
  { id: 'hondo', n: 'Algo que me pesa', d: 'Ir más allá de lo que pasó', p: ['¿Qué pasó? Solo los hechos.', '¿Qué sentiste, y dónde lo notaste en el cuerpo?', '¿Qué pensaste en ese momento?', '¿Qué otra explicación puede haber?', '¿Qué necesitas ahora? Puedes parar cuando quieras.'] },
  { id: 'evito', n: 'Lo que evito', d: 'Lo que dejo para otro día', p: ['¿Qué llevas tiempo sin querer mirar o hacer?', '¿Qué temes que pase si lo haces?', '¿Qué te cuesta no hacerlo?', '¿Cuál es el paso más pequeño que podrías dar?'] },
  { id: 'personas', n: 'Personas', d: 'Con quién estoy y cómo', p: ['¿Con quién has estado y cómo te quedaste después?', '¿Qué hizo alguien por ti? ¿Y tú por alguien?', '¿Hay algo que quieras decirle a alguien?', '¿A quién echas de menos?'] },
  { id: 'despedida', n: 'Carta que no envío', d: 'A alguien, o a mí', p: ['¿A quién le escribes?', '¿Qué no le has dicho nunca?', '¿Qué te gustaría que entendiera?', '¿Cómo quieres despedirte de esta carta?'] },
  { id: 'objetivos', n: 'Hacia dónde voy', d: 'Lo importante, con distancia', p: ['¿Qué ha sido importante este último mes?', '¿En qué se nota, o no, que lo es para ti?', '¿Qué te gustaría leer aquí dentro de un año?', '¿Qué harías distinto esta semana?'] },
];
const guias = () => [...GUIAS, ...(ajustes().guias || []).map(g => ({ ...g, propia: true, d: g.p.length + (g.p.length === 1 ? ' pregunta' : ' preguntas') }))];
let guiaPedida = null, formaPedida = null;
const tarjetaForma = k => `<button type="button" class="guia" data-fo="${k}">${im(k)}<span><b>${FORMAS[k].n}</b><small>${FORMAS[k].d}</small></span></button>`;
const tarjetaGuia = g => `<button type="button" class="guia" data-g="${esc(g.id)}">${im(g.propia ? 'propia' : g.id)}<span><b>${esc(g.n)}</b><small>${esc(g.d)}</small></span></button>`;
/** Panel de plantillas de la entrada. fn({guia}) o fn({forma}) */
function elegirPlantilla(actual, fn) {
  panel('Plantillas', `<div class="fil"><p class="gt">Qué estás escribiendo</p><div class="guias">${Object.keys(FORMAS).map(tarjetaForma).join('')}${actual ? '<button type="button" class="guia" data-fo="">' + im('escribir') + '<span><b>Entrada normal</b><small>Dejar de ser ' + FORMAS[actual].n.toLowerCase() + '</small></span></button>' : ''}</div>
    <p class="gt">Preguntas para tirar del hilo</p><p class="mute peq" style="margin:2px 0 8px">Se quedan a la vista encima del texto. No se añaden a él.</p><div class="guias">${guias().map(tarjetaGuia).join('')}</div>
    <p class="gt">¿No te sale la palabra?</p><button type="button" class="guia" data-voz>${im('vocabulario')}<span><b>Encontrar la palabra</b><small>De «mal» o «raro» a algo más preciso</small></span></button></div>`, (d, cerrar) => {
    $$('[data-fo]', d).forEach(b => b.classList.toggle('on', !!actual && b.dataset.fo === actual));
    d.addEventListener('click', ev => { const g = ev.target.closest('[data-g]'), f = ev.target.closest('[data-fo]'); if (g) { cerrar(); fn({ guia: guias().find(x => x.id === g.dataset.g) }); } else if (f) { cerrar(); fn({ forma: f.dataset.fo }); } else if (ev.target.closest('[data-voz]')) { cerrar(); encontrarPalabra(); } });
  });
}
function vGuias() {
  poner('Plantillas', `<p class="mute" style="margin-top:0">Preguntas que se quedan a la vista mientras escribes. No se añaden a tu texto. En la entrada las abres con el botón Plantillas.</p><div class="guias">${guias().map(tarjetaGuia).join('')}</div><button class="nuevo" id="ng" style="margin-top:12px">＋ Nueva plantilla</button>`, { atras: true });
  const editar = g => panel(g ? g.n : 'Nueva plantilla', g && !g.propia ? `<ul class="preg">${g.p.map(p => `<li>${esc(p)}</li>`).join('')}</ul><button class="prim" data-usar>Escribir con estas preguntas</button>`
    : `<label for="gn">Nombre</label><input id="gn" value="${esc(g?.n || '')}" autocomplete="off"><label for="gp">Preguntas, una por línea</label><textarea id="gp" rows="6"></textarea><div class="fila">${g ? '<button class="peligro" data-borrar>Borrar</button><button data-usar>Usar</button>' : ''}<button class="prim" data-guardar>Guardar</button></div>`, (d, cerrar) => {
      if ($('#gp', d)) $('#gp', d).value = (g?.p || []).join('\n');
      const usar = $('[data-usar]', d), bor = $('[data-borrar]', d), gua = $('[data-guardar]', d), otras = () => (ajustes().guias || []).filter(x => x.id !== g?.id);
      if (usar) usar.onclick = () => { cerrar(); guiaPedida = g; location.hash = '#/escribir?tipo=normal'; };
      if (bor) seguro(bor, async () => { cerrar(); await guardarAjustes({ guias: otras() }); vGuias(); });
      if (gua) gua.onclick = async () => { const n = $('#gn', d).value.trim(), p = $('#gp', d).value.split('\n').map(x => x.trim()).filter(Boolean); if (!n || !p.length) { aviso(n ? 'Escribe al menos una pregunta' : 'Escribe un nombre'); return; } cerrar(); await guardarAjustes({ guias: [...otras(), { id: g?.id || rid(), n, p }] }); vGuias(); };
    });
  $('.guias').onclick = ev => { const b = ev.target.closest('[data-g]'); if (b) editar(guias().find(g => g.id === b.dataset.g)); };
  $('#ng').onclick = () => editar(null);
}

/* ---------- filas propias: tema, fragmento, lista, idea, cuestionario ----------
   Van en la tabla Entradas con su "tipo". El texto de una entrada nunca se toca al marcar:
   un fragmento es otra fila que apunta a la entrada (posición) y guarda una copia exacta. */
const deTipo = t => [...S.entradas.values()].filter(e => e.tipo === t && !e.borrado);
const nuevaFila = (tipo, fecha, datos, texto = '') => ({ ...filaVacia(tipo + '-' + rid(), tipo, fecha), datos, texto });
async function guardarFila(o, cambios = {}) {
  fragMemo = null;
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
const temas = () => deTipo('tema').filter(t => !oculto('tema', t.id)).sort(porNombre);
/* Temas especiales: lo que se marca con ellos queda pendiente y sale la próxima vez que se escribe */
const ESPECIALES = {
  'tema-experimento': { nombre: 'Experimento', h: 285, ic: 'experimento', r: { si: 'Se cumplió', parte: 'En parte', no: 'No se cumplió' } },
  'tema-compromiso': { nombre: 'Compromiso', h: 28, ic: 'compromiso', r: { si: 'Hecho', parte: 'A medias', no: 'No lo hice' } },
};
function especial(id) { const t = S.entradas.get(id); if (t && !t.borrado) return t; const { nombre, h } = ESPECIALES[id]; return guardarYa({ ...(t || filaVacia(id, 'tema', diaDiario())), borrado: false, datos: { nombre, h, palabras: '' } }); }
const especialDe = f => (f.datos.temas || []).find(t => ESPECIALES[t]);
const esPendiente = f => !!especialDe(f) && !f.datos.resultado;
const resultadoTxt = f => f.datos.resultado === 'x' ? 'Ya no importa' : ESPECIALES[especialDe(f)]?.r[f.datos.resultado] || '';
/** Lo que acompaña a un experimento o compromiso marcado: cuánto lo creía (0-10), en qué se notaría, para cuándo */
const EXTRAS = ['conf', 'senal', 'para'], extras = o => Object.fromEntries(EXTRAS.filter(k => hay(o[k])).map(k => [k, o[k]]));
const CREE = { left: 'No creo que pase', right: 'Seguro que pasa', anchors: 'Imposible|Me extrañaría muchísimo|Muy poco probable|Poco probable|Algo menos probable que lo contrario|Igual de probable que lo contrario|Algo más probable que lo contrario|Bastante probable|Muy probable|Casi seguro|Seguro del todo'.split('|') };
const extrasHTML = d => { const l = [d.senal && 'Lo notarás en: ' + d.senal, hay(d.conf) && `Lo creías ${d.conf} de 10: ${CREE.anchors[d.conf].toLowerCase()}`, d.para && (d.para < diaDiario() ? 'Era para el ' : 'Para el ') + corta(d.para)].filter(Boolean); return l.length ? `<p class="peq ex">${l.map(esc).join('<br>')}</p>` : ''; };
function pedirExtras(tema, m, fin) {
  const e = tema === 'tema-experimento';
  panel(e ? 'Tu predicción' : 'Tu compromiso', e ? `<p class="mute peq" style="margin:0">Marcado: te lo enseñaré la próxima vez que escribas. Esto es opcional y sirve para comparar lo que esperabas con lo que pase.</p><label for="xs">¿En qué lo notarás, si pasa?</label><textarea id="xs" rows="2" placeholder="Algo que se pueda ver u oír"></textarea><div class="med" id="xc"><div class="cab"><span>¿Hasta qué punto lo crees?</span></div>${pasosHTML(m.conf ?? '', 'Confianza', n => CREE.anchors[n])}${polosHTML(CREE.left, CREE.right)}<div class="def" aria-live="polite"></div></div><button type="button" class="prim" data-ok>Listo</button>`
    : `<p class="mute peq" style="margin:0">Marcado: te lo enseñaré la próxima vez que escribas.</p><label for="xp">¿Para cuándo? (opcional)</label><input type="date" id="xp" min="${iso(new Date())}" value="${esc(m.para || '')}"><button type="button" class="prim" data-ok>Listo</button>`, (d, cerrar) => {
    if (e) { $('#xs', d).value = m.senal || ''; $('#xs', d).oninput = ev => { m.senal = ev.target.value; fin(); }; const pin = n => { $$('[data-v]', d).forEach(b => b.setAttribute('aria-pressed', hay(m.conf) && b.dataset.v === String(m.conf))); ponDef($('.def', d), hay(m.conf) ? CREE.anchors[m.conf] : '', m.conf, n); }; pin();
      $('#xc', d).onclick = ev => { const b = ev.target.closest('[data-v]'); if (b) { m.conf = String(m.conf) === b.dataset.v ? '' : +b.dataset.v; pin(true); fin(); } }; }
    else $('#xp', d).onchange = ev => { m.para = ev.target.value; fin(); };
    $('[data-ok]', d).onclick = () => { cerrar(); $('#txt')?.focus({ preventScroll: true }); };
  });
}
const pendientes = () => deTipo('fragmento').filter(f => esPendiente(f) && entradaDe(f) && !oculto('tema', especialDe(f))).sort((a, b) => porFecha(entradaDe(a), entradaDe(b)));
const cerrarPendiente = (f, res, en = '') => { const { resultado, resuelto, en: _, ...d } = f.datos; return guardarFila(f, { datos: res ? { ...d, resultado: res, resuelto: new Date().toISOString(), en } : d }); };
/** Los temas para los botones de la entrada: primero los que más usa */
function temasPorUso() { const n = new Map(); for (const f of deTipo('fragmento')) for (const t of f.datos.temas || []) n.set(t, (n.get(t) || 0) + 1); return temas().filter(t => !t.datos.creencia && !ESPECIALES[t.id]).sort((a, b) => (n.get(b.id) || 0) - (n.get(a.id) || 0)); }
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
const entradaDe = f => { const e = S.entradas.get(f.datos.entrada); return e && !e.borrado && !cerrada(e) && !(V.discreto && (entradaPriv(e) || fragPriv(f))) ? e : null; };
let fragMemo = null; // índice por entrada; vale solo mientras se pinta una pantalla
function fragmentosDe(id) {
  if (!fragMemo) { fragMemo = new Map(); queueMicrotask(() => { fragMemo = null; }); for (const f of deTipo('fragmento')) (fragMemo.get(f.datos.entrada) || fragMemo.set(f.datos.entrada, []).get(f.datos.entrada)).push(f); }
  return [...(fragMemo.get(id) || [])];
}
const fragmentosTema = id => deTipo('fragmento').filter(f => (f.datos.temas || []).includes(id) && entradaDe(f))
  .sort((a, b) => entradaDe(b).fecha.localeCompare(entradaDe(a).fecha) || entradaDe(b).creado.localeCompare(entradaDe(a).creado) || a.datos.ini - b.datos.ini);
/** Quita espacios y saltos de los extremos de la marca (no del texto) */
function recortar(t, ini, fin) { while (ini < fin && /\s/.test(t[ini])) ini++; while (fin > ini && /\s/.test(t[fin - 1])) fin--; return { ini, fin }; }
async function crearFragmento(e, ini, fin, ts, id, ex = {}) {
  const t = String(e.texto || ''); ({ ini, fin } = recortar(t, ini, fin)); if (fin <= ini) return null;
  const ya = fragmentosDe(e.id).find(f => { const u = ubicar(f); return u && u.ini === ini && u.fin === fin; });
  if (ya) return ponerTemas(ya, [...new Set([...destinos(ya), ...ts])]);
  const n = nuevaFila('fragmento', e.fecha, conDestinos({ entrada: e.id, ini, fin, ...ex }, ts), t.slice(ini, fin)); if (id) n.id = id;
  const g = await guardarFila(n); await pasarAListas(g); return g;
}
/* Un fragmento puede ir a temas y a listas. En pantalla van juntos (destinos); en la hoja, separados: datos.temas y datos.listas */
const esLista = id => String(id).startsWith('lista-');
const destinos = f => [...(f.datos.temas || []), ...(f.datos.listas || [])];
const conDestinos = (d, ds) => { const ls = ds.filter(esLista); return { ...d, temas: ds.filter(x => !esLista(x)), ...(ls.length || d.listas ? { listas: ls } : {}) }; };
/** Cambia a qué va un fragmento. Sin nada, se quita la marca. El texto de la entrada no se toca */
async function ponerTemas(f, ds) { const n = await guardarFila(f, ds.length ? { datos: conDestinos(f.datos, ds) } : { borrado: true }); await pasarAListas(n, f); return n; }
/* Cada fragmento marcado en una lista tiene allí su idea (datos.frag). Mientras él no la cambie en la lista, sigue a la entrada */
const idIdea = (f, l) => 'idea-' + f.id.replace('fragmento-', '') + '-' + l.replace('lista-', '');
const intacta = (i, f) => i.texto === f.texto && !i.datos.antes?.length && !i.datos.ejemplos?.length && !i.datos.fin;
/** n: el fragmento como queda; a: como estaba */
async function pasarAListas(n, a = null) {
  const eran = a && !a.borrado ? a.datos.listas || [] : [], son = n.borrado ? [] : n.datos.listas || [];
  for (const l of son) {
    const id = idIdea(n, l), i = S.entradas.get(id);
    if (!i || (i.borrado && a && !eran.includes(l))) await guardarFila({ ...(i || filaVacia(id, 'idea', n.fecha)), borrado: false, fecha: n.fecha }, { texto: n.texto, datos: { lista: l, desde: n.fecha, v: n.fecha, antes: [], fin: '', orden: Date.now(), frag: n.id } });
    else if (a && !i.borrado && intacta(i, a) && (a.texto !== n.texto || a.fecha !== n.fecha)) await guardarFila(i, { texto: n.texto, fecha: n.fecha, datos: { ...i.datos, desde: n.fecha, v: n.fecha } });
  }
  for (const l of eran) if (!son.includes(l)) { const i = S.entradas.get(idIdea(a, l)); if (i && !i.borrado && intacta(i, a)) await guardarFila(i, { borrado: true }); }
}
/** Al borrar una idea que vino de una entrada se quita su marca, no el párrafo */
async function borrarIdea(i) {
  await guardarFila(i, { borrado: true });
  const f = S.entradas.get(i.datos.frag); if (f && !f.borrado) await ponerTemas(f, destinos(f).filter(x => x !== i.datos.lista));
}
/** La entrada de la que salió una idea, si sigue marcada en ella */
const origenDe = i => { const f = S.entradas.get(i.datos.frag); return f && !f.borrado && (f.datos.listas || []).includes(i.datos.lista) && entradaDe(f) ? f : null; };

/* Panel para elegir temas. Devuelve la lista de temas, [] si se quita la marca, o null si se cancela */
let cerrarPanelSel = null;
function cerrarPanel() { cerrarPanelSel?.(null); }
function elegirTemas(actuales = [], existente = false) {
  cerrarPanel();
  return new Promise(ok => {
    const sel = new Set(actuales), foco = document.activeElement, d = document.createElement('div');
    d.className = 'panelsel'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Elegir tema o lista');
    d.innerHTML = `<div class="caja"><b>¿A dónde va?</b><div data-ts></div>
      <div class="fila nuevo"><input type="text" placeholder="Tema nuevo" aria-label="Tema nuevo" autocomplete="off" enterkeyhint="done"><button type="button" data-crear>Crear</button></div>
      <div class="fila"><button type="button" data-no>Cancelar</button>${existente ? '<button type="button" class="peligro" data-quitar>Quitar marca</button>' : ''}<button type="button" class="prim" data-si>Listo</button></div></div>`;
    document.body.appendChild(d);
    const inp = $('input', d);
    const pintar = () => { const l = [...Object.keys(ESPECIALES).filter(k => !oculto('tema', k)).map(k => ({ id: k, datos: ESPECIALES[k] })), ...temas().filter(t => !ESPECIALES[t.id])].sort((a, b) => !!a.datos.creencia - !!b.datos.creencia); $('[data-ts]', d).innerHTML = (listas().length ? '<p class="gt">Temas</p>' : '') + '<div class="chips">' + l.map(t => `<button type="button" class="chip tm" style="--h:${+t.datos.h || 0}" aria-pressed="${sel.has(t.id)}" data-t="${esc(t.id)}">${t.datos.ic ? im(t.datos.ic, 'p') : t.datos.creencia ? im('comparar', 'p') : ''}${esc(t.datos.nombre)}</button>`).join('') + '</div>' + (listas().length ? `<p class="gt">Listas</p><div class="chips">${listas().map(t => `<button type="button" class="chip tm" style="--h:215" aria-pressed="${sel.has(t.id)}" data-t="${esc(t.id)}">${im('listas', 'p')}${esc(t.datos.nombre)}</button>`).join('')}</div>` : ''); };
    const crear = () => { if (!inp.value.trim()) return; const v = inp.value; inp.value = ''; sel.add(crearTema(v).id); pintar(); };
    let hecho = false; const fin = v => { if (hecho) return; hecho = true; cerrarPanelSel = null; suelta(); quitarPanel(d); if (foco?.isConnected && foco.matches('textarea')) foco.focus({ preventScroll: true }); ok(v); }, suelta = alAtras(() => fin(null));
    cerrarPanelSel = fin;
    inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); crear(); } });
    d.addEventListener('keydown', ev => { if (ev.key === 'Escape') fin(null); });
    d.addEventListener('click', async ev => {
      if (ev.target === d || ev.target.closest('[data-no]')) return fin(null);
      const c = ev.target.closest('[data-t]'); if (c) { sel.has(c.dataset.t) ? sel.delete(c.dataset.t) : sel.add(c.dataset.t); pintar(); return; }
      if (ev.target.closest('[data-crear]')) { if (!inp.value.trim()) { aviso('Escribe el nombre del tema'); inp.focus(); } return crear(); }
      if (ev.target.closest('[data-quitar]')) return fin([]);
      if (ev.target.closest('[data-si]')) { crear(); if (!sel.size) { aviso('Elige un tema o una lista'); return; } for (const k of sel) if (ESPECIALES[k]) especial(k); fin([...sel]); }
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
    let hecho = false; const inp = $('input', d), fin = v => { if (hecho) return; hecho = true; cerrarPanelSel = null; suelta(); quitarPanel(d); ok(v); }, suelta = alAtras(() => fin(null));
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
    m.textContent = s; m.style.setProperty('--h', S.entradas.get(menor.temas?.[0])?.datos?.h ?? ESPECIALES[menor.temas?.[0]]?.h ?? (esLista(menor.temas?.[0]) ? 215 : 165)); if (menor.id) m.dataset.f = menor.id; fr.append(m);
  }
  el.replaceChildren(fr);
}

/* ---- marcar mientras se escribe ---- */
// El cuadro de texto convierte \r\n en \n: se pasa de una posición a otra sin tocar el texto
const aCuadro = (t, p) => p - (t.slice(0, p).match(/\r\n/g) || []).length;
function aOriginal(t, p) { let i = 0; for (let n = 0; n < p && i < t.length; n++) i += t[i] === '\r' && t[i + 1] === '\n' ? 2 : 1; return i; }
const marcasDe = e => fragmentosDe(e.id).map(f => { const u = ubicar(f); return u && { id: f.id, ini: aCuadro(e.texto, u.ini), fin: aCuadro(e.texto, u.fin), temas: destinos(f), ...extras(f.datos) }; }).filter(Boolean);
function montarMarcas(txt, iniciales, alCambiar) {
  let ms = structuredClone(iniciales).filter(m => m.fin > m.ini || m.muerta), antes = txt.value, desde = null;
  for (const m of ms) delete m.viva;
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
      if (m.viva) { // tema abierto: llega hasta donde se escribe
        if (p < m.ini && fa <= m.ini) { m.ini += d; m.fin += d; }
        else { m.fin = m.fin >= fa ? m.fin + d : fb > p ? Math.max(m.fin, fb) : Math.min(m.fin, b.length); m.ini = Math.min(m.ini, p); m.fin = Math.max(m.ini, m.fin); }
        continue;
      }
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
    if (ts?.length) { poner1(r, ts); alCambiar(); aviso('Marcado'); }
    pintar();
  };
  // Cada marca nace con su identificador: guardar varias veces mientras se escribe no la duplica
  const poner1 = (r, ts) => { const ya = ms.find(m => !m.muerta && !m.viva && m.ini === r.ini && m.fin === r.fin); if (ya) ya.temas = [...new Set([...ya.temas, ...ts])]; else ms.push({ id: 'fragmento-' + rid(), ...r, temas: ts }); };
  /** Marca lo seleccionado, o el párrafo del cursor, con un tema especial. Si ya lo está, lo quita */
  const alternar = tema => {
    const t = txt.value; let ini = txt.selectionStart, fin = txt.selectionEnd;
    const ya = ms.find(m => !m.muerta && m.temas.includes(tema) && ini >= m.ini && fin <= m.fin + 1);
    if (ya) { ya.temas = ya.temas.filter(x => x !== tema); if (!ya.temas.length) ms = ms.filter(m => m !== ya); pintar(); alCambiar(); aviso('Marca quitada'); return; }
    if (ini === fin) { if (!t.slice(0, ini).split('\n').pop().trim() && !t.slice(ini).split('\n')[0].trim()) { const p = t.slice(0, ini).trimEnd(); ini = fin = p.length; } ini = t.lastIndexOf('\n', ini - 1) + 1; const z = t.indexOf('\n', fin); fin = z < 0 ? t.length : z; }
    const r = recortar(t, ini, fin); if (r.fin <= r.ini) { aviso('Escríbelo primero y luego toca aquí'); return; }
    if (ESPECIALES[tema]) especial(tema); poner1(r, [tema]); pintar(); alCambiar();
    if (esLista(tema)) { aviso('Irá a «' + S.entradas.get(tema).datos.nombre + '»'); return; }
    pedirExtras(tema, ms.find(m => !m.muerta && m.ini === r.ini && m.fin === r.fin), alCambiar);
  };
  /** Abre un tema donde está el cursor, o lo cierra si ya estaba abierto. Con algo seleccionado, marca eso */
  const seccion = tema => {
    const n = S.entradas.get(tema).datos.nombre, a = txt.selectionStart, b = txt.selectionEnd, v = ms.find(m => m.viva && m.temas.includes(tema));
    if (v) {
      const r = recortar(txt.value, v.ini, Math.max(v.fin, b)), ya = ms.find(m => !m.muerta && !m.viva && m.ini === r.ini && m.fin === r.fin); ms = ms.filter(m => m !== v);
      if (r.fin <= r.ini) aviso('No has escrito nada dentro: no se marca');
      else { if (ya) ya.temas = [...new Set([...ya.temas, tema])]; else ms.push({ id: v.id, ...r, temas: v.temas }); aviso('«' + n + '» termina aquí'); }
    } else if (a !== b) { const r = recortar(txt.value, a, b); if (r.fin <= r.ini) return; poner1(r, [tema]); aviso('Marcado en «' + n + '»'); }
    else {
      const m = ms.find(m => !m.muerta && !m.viva && m.temas.includes(tema) && a > m.ini && a < m.fin);
      if (m) { m.temas = m.temas.filter(x => x !== tema); if (!m.temas.length) ms = ms.filter(x => x !== m); aviso('Marca quitada'); }
      else { ms.push({ id: 'fragmento-' + rid(), ini: a, fin: a, temas: [tema], viva: true }); aviso('Empieza «' + n + '». Tócalo otra vez cuando termines'); }
    }
    pintar(); alCambiar();
  };
  pintar();
  return { lista: () => structuredClone(ms), alternar, seccion, abierta: tema => ms.some(m => m.viva && m.temas.includes(tema)), tiene: tema => ms.some(m => !m.muerta && m.temas.includes(tema)) };
}
async function guardarMarcas(e, ms) {
  const previas = new Map(fragmentosDe(e.id).map(f => [f.id, f])), t = String(e.texto || ''), cr = t.includes('\r\n');
  for (const m of ms) {
    if (m.muerta) continue;
    const ini = cr ? aOriginal(t, m.ini) : m.ini, fin = cr ? aOriginal(t, m.fin) : m.fin, r = recortar(t, ini, fin), f = previas.get(m.id), ds = destinos({ datos: conDestinos({}, m.temas) });
    previas.delete(m.id);
    if (r.fin <= r.ini) { if (f) await guardarFila(f, { borrado: true }); continue; }
    if (!f) { await crearFragmento(e, r.ini, r.fin, m.temas, m.id, extras(m)); continue; }
    const texto = t.slice(r.ini, r.fin);
    if (f.texto !== texto || f.fecha !== e.fecha || f.datos.ini !== r.ini || f.datos.fin !== r.fin || String(destinos(f)) !== String(ds) || EXTRAS.some(k => String(f.datos[k] ?? '') !== String(m[k] ?? ''))) await pasarAListas(await guardarFila(f, { texto, fecha: e.fecha, datos: conDestinos({ ...f.datos, conf: '', senal: '', para: '', ...extras(m), ...r }, ds) }), f);
  }
  // Marcas quitadas, o cuyo texto ha borrado el usuario. Las que ya estaban sin localizar se quedan
  for (const f of previas.values()) {
    if (ms.some(m => m.id === f.id)) await guardarFila(f, { borrado: true }); // ha borrado el texto: lo que pasó a una lista se queda en ella
    else if (ubicar(f)) await ponerTemas(f, []);
  }
}

/* ---- marcar al releer ---- */
function montarLectura(e, irA) {
  const el = $('#pTexto'), t = String(e.texto), caja = el.parentElement;
  let modo = false, sel = null, elegidos = new Set(), barra = null, ver = !!irA;
  const actuales = () => fragmentosDe(e.id).map(f => ({ ...ubicar(f), id: f.id, temas: destinos(f) })).filter(m => m.fin);
  const pintar = () => { const l = actuales(), b = $('#vermarcas'); pintarMarcado(el, t, ver ? l : []); b.hidden = !l.length || modo; b.setAttribute('aria-pressed', ver); b.textContent = ver ? 'Ocultar marcas' : 'Ver marcas'; };
  $('#vermarcas').onclick = () => { ver = !ver; pintar(); };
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
    modo = true; caja.dataset.marcando = 1; $('#marcar').hidden = $('#vermarcas').hidden = true;
    barra = document.createElement('div'); barra.className = 'barramarca'; barra.innerHTML = '<span></span><button type="button">Cancelar</button><button type="button" class="prim">Elegir</button>';
    vista().appendChild(barra);
    const [no, si] = $$('button', barra); si.onpointerdown = si.onmousedown = ev => ev.preventDefault(); no.onclick = salir;
    si.onclick = async () => {
      const rs = [];
      if (sel) rs.push(sel);
      else for (const i of [...elegidos].sort((a, b) => a - b)) { const u = rs[rs.length - 1]; if (u && u.i === i - 1) { u.fin = parrafos[i].fin; u.i = i; } else rs.push({ ...parrafos[i], i }); }
      const ts = await elegirTemas(); if (!ts?.length || !el.isConnected) return;
      for (const r of rs) await crearFragmento(e, r.ini, r.fin, ts);
      ver = true; salir(); aviso(rs.length === 1 ? 'Marcado' : rs.length + ' fragmentos marcados');
    };
    document.addEventListener('selectionchange', mirar); pintarModo();
  };
  el.onclick = async ev => {
    if (modo) { const p = ev.target.closest('.par'); if (!p || sel) return; const i = +p.dataset.i; elegidos.has(i) ? elegidos.delete(i) : elegidos.add(i); p.classList.toggle('si', elegidos.has(i)); pintarBarra(); return; }
    const m = ev.target.closest('mark[data-f]'); if (!m || !getSelection().isCollapsed) return;
    const f = S.entradas.get(m.dataset.f), ts = await elegirTemas(destinos(f), true);
    if (ts) { await ponerTemas(f, ts); if (el.isConnected) pintar(); }
  };
  pintar();
  if (irA) requestAnimationFrame(() => { const m = $(`mark[data-f="${CSS.escape(irA)}"]`, el); m?.scrollIntoView({ block: 'center' }); });
}

/* ---- sección Temas ---- */
const creencias = () => temas().filter(t => t.datos.creencia);
async function nuevoTema() { const v = await pedirNombre('Nuevo tema', 'Nombre del tema'); if (v) location.hash = '#/tema/' + crearTema(v).id; }
async function nuevaLista() { const v = await pedirNombre('Nueva lista', 'Nombre de la lista'); if (v) location.hash = '#/lista/' + guardarYa(nuevaFila('lista', diaDiario(), { nombre: v, desc: '' })).id; }
function vTemas() {
  poner('Temas', `<button class="nuevo" id="nt">＋ Nuevo tema</button>
    <div class="rejilla" style="margin-top:16px">${temas().filter(t => !t.datos.creencia).map(t => { const fs = fragmentosTema(t.id); return `<a class="tesela tema" style="--h:${+t.datos.h || 0}" href="#/tema/${esc(t.id)}">${ESPECIALES[t.id] ? im(ESPECIALES[t.id].ic) : ''}<b>${esc(t.datos.nombre)}</b><span>${fs.length} ${fs.length === 1 ? 'fragmento' : 'fragmentos'}${fs.some(esPendiente) ? ', ' + fs.filter(esPendiente).length + ' sin cerrar' : ''}${esPriv('tema', t.id) ? im('privado', 'p') : ''}</span></a>`; }).join('') || '<p class="vacio">Aún no hay temas. Crea uno aquí, o marca un trozo con el marcador al escribir o al releer.</p>'}</div>`, { atras: true });
  $('#nt').onclick = nuevoTema;
}
function vTema(id) {
  const t = S.entradas.get(id);
  if (!t || t.borrado) { poner('Tema', '<p class="vacio">No encuentro este tema.</p>', { atras: true }); return; }
  if (t.datos.creencia) { vCreencia(id); return; }
  let viejo = sessionStorage.getItem('tema_orden') === 'viejo';
  poner(t.datos.nombre, `<div class="fila"><button id="buscarA">Buscar más</button><button id="copiarT">Copiar todo</button></div>
    <div id="tl"></div><p class="mute peq" id="quedan" hidden></p>
    <div class="fila" style="margin:10px 0"><span class="mute peq" id="nf"></span><button class="chip" id="ord" style="flex:none"></button></div>
    <div id="fs"></div>
    <details class="card"><summary>Editar tema</summary><label for="ten">Nombre</label><input id="ten" value="${esc(t.datos.nombre)}">
      <div class="fila" style="margin-top:10px"><button id="teg">Guardar nombre</button><button id="teb" class="peligro">Borrar tema</button></div><p class="mute peq">Al borrar un tema se quitan sus marcas. Tus entradas no cambian.</p></details>`, { atras: true });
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
    for (const e of V.discreto ? [] : vivas()) for (const m of textoDe(e).matchAll(/[^\r\n]+/g)) if (cs.some(c => norm(m[0]).includes(c)) && !fs.some(f => { if (f.datos.entrada !== e.id) return false; const u = ubicar(f); return u && u.ini < m.index + m[0].length && u.fin > m.index; })) n++;
    if (n) { $('#quedan').hidden = false; $('#quedan').innerHTML = `<a href="#/tema/${esc(id)}/buscar">${n} ${n === 1 ? 'párrafo más tiene' : 'párrafos más tienen'} tus palabras y no ${n === 1 ? 'está' : 'están'} en el tema</a>`; }
  }, 60);
  const pintar = () => {
    const l = lista(); lineaTema(l); $('#nf').textContent = l.length + (l.length === 1 ? ' fragmento' : ' fragmentos'); $('#ord').textContent = viejo ? 'Más antiguos primero' : 'Más recientes primero';
    $('#fs').innerHTML = l.map(f => { const otros = destinos(f).filter(x => x !== id && !(esLista(x) && oculto('lista', x))).map(x => S.entradas.get(x)).filter(x => x && !x.borrado);
      return `<div class="card frag" style="--h:${+t.datos.h || 0}" data-f="${esc(f.id)}"><div class="t"><a href="#/entrada/${esc(f.datos.entrada)}?f=${esc(f.id)}"><b>${esc(tituloFecha(entradaDe(f).fecha))}</b></a><button type="button" class="chip" data-ed aria-label="Cambiar los temas de este fragmento">${IC.marca}</button></div><p class="texto"></p>${id === especialDe(f) ? extrasHTML(f.datos) + `<div class="resp" data-res>${Object.entries({ ...ESPECIALES[id].r, x: 'Ya no importa' }).map(([k, n]) => `<button type="button" class="chip" data-x="${k}" aria-pressed="${f.datos.resultado === k}">${n}</button>`).join('')}</div>` : ''}
        ${otros.length ? `<div class="chips">${otros.map(o => `<a class="chip tm" style="--h:${+o.datos.h || 0}" href="#/${o.tipo}/${esc(o.id)}">${esc(o.datos.nombre)}</a>`).join('')}</div>` : ''}${ubicar(f) ? '' : '<p class="mute peq">Este trozo ya no está igual en la entrada; se muestra como lo marcaste.</p>'}</div>`; }).join('') || '<p class="vacio">Sin fragmentos todavía.</p>';
    $$('[data-f]', $('#fs')).forEach((c, i) => { $('.texto', c).textContent = l[i].texto; });
  };
  pintar();
  $('#ord').onclick = () => { viejo = !viejo; sessionStorage.setItem('tema_orden', viejo ? 'viejo' : ''); pintar(); };
  $('#fs').onclick = async ev => { const x = ev.target.closest('[data-x]'); if (x) { const f = S.entradas.get(x.closest('[data-f]').dataset.f); await cerrarPendiente(f, f.datos.resultado === x.dataset.x ? '' : x.dataset.x); if ($('#fs')) pintar(); return; } if (!ev.target.closest('[data-ed]')) return; const f = S.entradas.get(ev.target.closest('[data-f]').dataset.f), ts = await elegirTemas(destinos(f), true); if (ts) { await ponerTemas(f, ts); if ($('#fs')) pintar(); } };
  $('#buscarA').onclick = () => location.hash = '#/tema/' + id + '/buscar';
  $('#copiarT').onclick = () => copiarTexto([t.datos.nombre, ...lista().map(f => tituloFecha(entradaDe(f).fecha) + '\n' + f.texto)].join('\n\n'));
  $('#teg').onclick = async () => { const v = $('#ten').value.trim(); if (!v) return; const x = S.entradas.get(id); await guardarFila(x, { datos: { ...x.datos, nombre: v } }); aviso('Guardado'); vTema(id); };
  seguro($('#teb'), async () => {
    for (const f of deTipo('fragmento').filter(f => f.datos.temas.includes(id))) await ponerTemas(f, destinos(f).filter(x => x !== id));
    await guardarFila(S.entradas.get(id), { borrado: true }); aviso('Tema borrado'); location.replace('#/temas');
  });
}
/** Busca párrafos por palabras. Las comas separan alternativas: vale con que aparezca una */
function vTemaBuscar(id) {
  const t = S.entradas.get(id); if (!t || t.borrado) { location.replace('#/temas'); return; }
  let limite = 40, res = [];
  poner(t.datos.nombre, `<label for="bp" style="margin-top:0">Palabras, separadas por comas</label><input type="search" id="bp" value="${esc(t.datos.palabras || '')}" autocomplete="off" autocapitalize="off">
    <p class="mute peq" id="bn">Salen los párrafos en los que aparece alguna. Tú decides cuáles van al tema.</p><div id="br"></div>`, { atras: true });
  const claves = () => norm($('#bp').value).split(',').map(x => x.trim()).filter(x => x.length > 1);
  const buscar = () => {
    const cs = claves(); res = [];
    if (cs.length && !V.discreto) for (const e of ordenadas()) for (const m of textoDe(e).matchAll(/[^\r\n]+/g)) { const h = norm(m[0]); if (cs.some(c => h.includes(c))) res.push({ e, ...recortar(e.texto, m.index, m.index + m[0].length) }); }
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
    if (s) await ponerTemas(s, destinos(s).filter(x => x !== id)); else await crearFragmento(r.e, r.ini, r.fin, [id]);
    const si = !!suyo(r); b.setAttribute('aria-pressed', si); b.textContent = si ? '✓ En el tema' : '＋ Añadir';
  });
  if ($('#bp').value) buscar(); else $('#bp').focus();
}

/* ---- Listas: ideas propias que cambian con el tiempo ----
   Cada idea guarda desde cuándo está, sus versiones anteriores y, si ya no vale, hasta cuándo valió. */
const listas = () => deTipo('lista').filter(l => !oculto('lista', l.id)).sort(porNombre);
/** Una idea que salió de una entrada no puede enseñar lo que allí está cerrado o es privado */
const deCarta = i => { const f = S.entradas.get(i.datos.frag), e = f && S.entradas.get(f.datos.entrada); return !!e && !e.borrado && cerrada(e); };
const ideaPriv = i => { const f = S.entradas.get(i.datos.frag), e = f && !f.borrado && S.entradas.get(f.datos.entrada); return !!e && (fragPriv(f) || entradaPriv(e)); };
const ideasDe = id => deTipo('idea').filter(i => i.datos.lista === id && !deCarta(i) && !(V.discreto && ideaPriv(i))).sort((a, b) => (b.datos.orden || 0) - (a.datos.orden || 0));
/** Texto que tenía la idea al final de un día, o null si no estaba en la lista */
function ideaEn(i, f) {
  const d = i.datos; if (d.desde > f || (d.fin && d.fin <= f)) return null;
  if (d.v <= f) return i.texto;
  return [...(d.antes || [])].reverse().find(a => a.desde <= f)?.texto ?? null;
}
const corta = f => tituloFecha(f).slice(2);
const ejemplosTxt = i => (i.datos.ejemplos || []).map(x => '\n  Ejemplo: ' + x.texto).join('');
/** Lo que apuntó en sus listas un día. No sale lo que ya está escrito en la propia entrada */
function deListas(f, entrada) {
  const l = [];
  for (const x of listas()) if (!x.datos.sinDiario) for (const i of ideasDe(x.id)) {
    const o = origenDe(i); if (i.datos.desde === f && !(o && (!entrada || o.datos.entrada === entrada))) l.push({ x, t: [...(i.datos.antes || [])][0]?.texto ?? i.texto });
    for (const e of i.datos.ejemplos || []) if (e.f === f) l.push({ x, t: e.texto, ej: true });
  }
  return l;
}
function deListasHTML(f, entrada) {
  const l = deListas(f, entrada); if (!l.length) return '';
  return `<details class="card dlis"${l.length < 5 ? ' open' : ''}><summary>${im('listas', 'p')}<b>En tus listas este día</b><span class="mute peq">${l.length}</span></summary>${l.map(({ x, t, ej }) => `<a href="#/lista/${esc(x.id)}"><small class="mute">${esc(x.datos.nombre)}${ej ? ', ejemplo' : ''}</small><span class="texto">${esc(t)}</span></a>`).join('')}</details>`;
}
function vListas() {
  poner('Listas', `<button class="nuevo" id="nl">＋ Nueva lista</button>
    <div style="margin-top:12px">${listas().map(l => { const is = ideasDe(l.id), v = is.filter(i => !i.datos.fin), u = is.map(i => [i.datos.v, i.datos.fin || ''].sort().pop()).sort().pop(); return `<a class="card ent" href="#/lista/${esc(l.id)}"><div class="t"><b>${esc(l.datos.nombre)}</b><span class="mute peq">${esPriv('lista', l.id) ? im('privado', 'p') : ''}${v.length}</span></div>${l.datos.desc ? `<p>${esc(l.datos.desc)}</p>` : ''}${u ? `<p>Último cambio: ${corta(u)}</p>` : ''}</a>`; }).join('') || '<p class="vacio">Aún no hay listas. Crea la primera con el nombre que quieras.</p>'}</div>`, { atras: true });
  $('#nl').onclick = nuevaLista;
}
function vLista(id) {
  const l = S.entradas.get(id);
  if (!l || l.borrado) { poner('Lista', '<p class="vacio">No encuentro esta lista.</p>', { atras: true }); return; }
  const hoy = diaDiario(), claveB = 'borrador:lista:' + id; let abierta = null, modo = '', dia = '', cual = '';
  poner(l.datos.nombre, `${l.datos.desc ? '<p class="mute" id="ld" style="margin-top:0;white-space:pre-wrap"></p>' : ''}
    <form class="card" id="ni"><textarea id="nit" rows="2" placeholder="Escribe algo nuevo" aria-label="Escribe algo nuevo"></textarea>
      <div class="fila" style="margin-top:8px"><input type="date" id="nif" value="${hoy}" max="${hoy}" aria-label="Desde cuándo"><button class="prim">Añadir</button></div></form>
    <div id="is"></div>
    <div class="card"><label for="ldia" style="margin-top:0">Ver cómo era esta lista el día</label><div class="fila"><input type="date" id="ldia" max="${hoy}"><button type="button" id="lhoy" hidden style="flex:none">Volver a hoy</button></div></div>
    <div class="fila"><button id="lcop">Copiar lista</button></div>
    <details class="card" style="margin-top:12px"><summary>Editar lista</summary><label for="len">Nombre</label><input id="len" value="${esc(l.datos.nombre)}"><label for="led">Para qué es (opcional)</label><textarea id="led" rows="2">${esc(l.datos.desc)}</textarea>
      <label class="op"><span>Enseñar en el diario lo que apunto aquí<small>Sale debajo de la entrada de ese día. No se añade a tu texto</small></span><input type="checkbox" id="ledi"${l.datos.sinDiario ? '' : ' checked'}></label>
      <div class="fila" style="margin-top:10px"><button id="leg">Guardar</button><button id="leb" class="peligro">Borrar lista</button></div></details>`, { atras: true });
  if ($('#ld')) $('#ld').textContent = l.datos.desc;
  $('#nit').value = localStorage.getItem(claveB) || '';
  $('#nit').addEventListener('input', () => localStorage.setItem(claveB, $('#nit').value));
  const tarjeta = i => {
    const d = i.datos, ab = abierta === i.id, n = (d.antes || []).length, ej = d.ejemplos || [], o = ab ? origenDe(i) : null;
    return `<div class="card idea${d.fin ? ' fin' : ''}" data-i="${esc(i.id)}">${ab && modo === 'ejemplo' ? `<p class="texto" data-de></p><textarea data-ed rows="3" aria-label="Ejemplo" placeholder="Un caso concreto"></textarea><div class="fila" style="margin-top:8px"><button type="button" data-a="no">Cancelar</button>${cual ? '<button type="button" class="peligro" data-a="quitaej">Quitar</button>' : ''}<button type="button" class="prim" data-a="guardar">Guardar</button></div>` : ab && modo ? `<textarea data-ed rows="3" aria-label="Texto"></textarea><div class="fila" style="margin-top:8px"><button type="button" data-a="no">Cancelar</button><button type="button" class="prim" data-a="guardar">Guardar</button></div>`
      : `<button type="button" class="abrir" aria-expanded="${ab}"><span class="texto"></span><small class="mute">${d.fin ? corta(d.desde) + ' – ' + corta(d.fin) : 'Desde el ' + corta(d.desde)}${n ? ` · ha cambiado ${n === 1 ? 'una vez' : n + ' veces'}` : ''}${ej.length ? ` · ${ej.length === 1 ? '1 ejemplo' : ej.length + ' ejemplos'}` : ''}</small></button>
        ${ab ? `${o ? `<p class="peq" style="margin:8px 0 0"><a href="#/entrada/${esc(o.datos.entrada)}?f=${esc(o.id)}">Ver en la entrada del ${corta(entradaDe(o).fecha)}</a></p>` : ''}${ej.length ? `<div class="ejs"><b class="peq">Ejemplos</b>${ej.map(x => `<button type="button" class="abrir" data-ej="${esc(x.id)}"><span class="texto"></span><small class="mute">${corta(x.f)}</small></button>`).join('')}</div>` : ''}${n ? `<div class="antes">${d.antes.map(a => `<div><small class="mute">${corta(a.desde)} – ${corta(a.hasta)}</small><p class="texto"></p></div>`).reverse().join('')}</div>` : ''}
        <div class="fila accs"><button type="button" data-a="ejemplo">＋ Ejemplo</button>${d.fin ? '<button type="button" data-a="vuelve">Vuelve a ser así</button>' : '<button type="button" data-a="cambio">Ha cambiado</button><button type="button" data-a="fin">Ya no es así</button><button type="button" data-a="sube">Subir</button><button type="button" data-a="baja">Bajar</button>'}<button type="button" data-a="corregir">Corregir</button><button type="button" class="peligro" data-a="borrar">Borrar</button></div>` : ''}`}</div>`;
  };
  const poneTextos = () => $$('[data-i]', $('#is')).forEach(c => {
    const i = S.entradas.get(c.dataset.i); if ($('[data-ed]', c)) { if (modo === 'ejemplo') $('[data-de]', c).textContent = i.texto; $('[data-ed]', c).value = modo === 'ejemplo' ? i.datos.ejemplos?.find(x => x.id === cual)?.texto || '' : i.texto; return; }
    $$('[data-ej] .texto', c).forEach((p, n) => { p.textContent = i.datos.ejemplos[n].texto; });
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
    const je = ev.target.closest('[data-ej]'); if (je) { modo = 'ejemplo'; cual = je.dataset.ej; pintar(); $('[data-ed]', $('#is')).focus(); return; }
    if (ev.target.closest('.abrir')) { abierta = abierta === i.id ? null : i.id; modo = ''; pintar(); return; }
    const b = ev.target.closest('[data-a]'), a = b?.dataset.a; if (!a) return;
    if (a === 'cambio' || a === 'corregir' || a === 'ejemplo') { modo = a; cual = ''; pintar(); $('[data-ed]', $('#is')).focus(); return; }
    if (a === 'guardar') {
      const t = $('[data-ed]', c).value; if (!t.trim()) { aviso('Está vacío'); return; }
      if (modo === 'ejemplo') await guardarFila(i, { datos: { ...d, ejemplos: cual ? d.ejemplos.map(x => x.id === cual ? { ...x, texto: t } : x) : [...(d.ejemplos || []), { id: rid(), texto: t, f: hoy }] } });
      else if (t !== i.texto) await guardarFila(i, modo === 'cambio' ? { texto: t, datos: { ...d, antes: [...(d.antes || []), { texto: i.texto, desde: d.v, hasta: hoy }], v: hoy } } : { texto: t });
      modo = '';
    } else if (a === 'no') modo = '';
    else if (a === 'quitaej') { if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro?'; return; } await guardarFila(i, { datos: { ...d, ejemplos: d.ejemplos.filter(x => x.id !== cual) } }); modo = ''; }
    else if (a === 'fin') await guardarFila(i, { datos: { ...d, fin: hoy } });
    else if (a === 'vuelve') await guardarFila(i, { datos: { ...d, fin: '', antes: d.fin < hoy ? [...(d.antes || []), { texto: i.texto, desde: d.v, hasta: d.fin }] : d.antes, v: d.fin < hoy ? hoy : d.v } });
    else if (a === 'sube' || a === 'baja') { const v = ideasDe(id).filter(x => !x.datos.fin), n = v.indexOf(i), o = v[n + (a === 'sube' ? -1 : 1)]; if (!o) return; await guardarFila(i, { datos: { ...d, orden: o.datos.orden } }); await guardarFila(o, { datos: { ...o.datos, orden: d.orden } }); }
    else if (a === 'borrar') { if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro?'; return; } await borrarIdea(i); }
    if ($('#is')) pintar();
  });
  $('#ldia').onchange = () => { dia = $('#ldia').value; if (dia >= hoy) dia = ''; pintar(); };
  $('#lhoy').onclick = () => { dia = ''; $('#ldia').value = ''; pintar(); };
  $('#lcop').onclick = () => { const is = ideasDe(id); copiarTexto([l.datos.nombre + (dia ? ' · ' + corta(dia) : ''), ...(dia ? is.map(i => ideaEn(i, dia)).filter(x => x !== null) : is.filter(i => !i.datos.fin).map(i => i.texto + ' (desde el ' + corta(i.datos.desde) + ')' + ejemplosTxt(i)))].join('\n\n')); };
  $('#leg').onclick = async () => { const n = $('#len').value.trim(); if (!n) return; const x = S.entradas.get(id); await guardarFila(x, { datos: { ...x.datos, nombre: n, desc: $('#led').value, sinDiario: !$('#ledi').checked } }); aviso('Guardado'); vLista(id); };
  seguro($('#leb'), async () => { for (const i of deTipo('idea').filter(i => i.datos.lista === id)) await borrarIdea(i); for (const f of deTipo('fragmento').filter(f => (f.datos.listas || []).includes(id))) await ponerTemas(f, destinos(f).filter(x => x !== id)); await guardarFila(S.entradas.get(id), { borrado: true }); aviso('Lista borrada'); location.replace('#/listas'); });
}

/* ---- Cuestionarios ----
   Las preguntas están en Items. Las del test original no llevan prefijo; las demás, "q:<cuestionario>:" */
const cuest = id => {
  const f = S.entradas.get('cuestionario-' + id); if (f?.borrado || (!f && id !== 'test')) return null;
  const d = f?.datos || { nombre: 'Test de interacciones', desc: 'Una interacción del día' };
  return { id, nombre: d.nombre || '', desc: d.desc || '', activo: d.activo !== false };
};
const cuests = () => [cuest('test'), ...deTipo('cuestionario').filter(f => f.id !== 'cuestionario-test').sort((a, b) => a.creado.localeCompare(b.creado)).map(f => cuest(f.id.slice(13)))].filter(c => c && !oculto('cuest', c.id));
const itemsDe = id => [...S.items.values()].filter(it => id === 'test' ? !it.id.startsWith('q:') : it.id.startsWith('q:' + id + ':')).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
const opcionesDe = it => it.type === 'yesno' ? ['Sí', 'No'] : String(it.options || '').split(String(it.options || '').includes('\n') ? '\n' : ',').map(s => s.trim()).filter(Boolean);
async function guardarCuest(id, d, borrado = false) {
  const f = S.entradas.get('cuestionario-' + id) || filaVacia('cuestionario-' + id, 'cuestionario', diaDiario());
  await guardarFila(f, { datos: { ...f.datos, ...d }, borrado });
}
function vTest() {
  const c = cuest('test'), rs = ordenadas().filter(e => e.tipo === 'test');
  poner(c.nombre, `<div class="fila"><button class="prim" id="tr">Responder</button><button id="te">Editar las preguntas</button></div>${rs.length ? `<h2>Respondidos</h2>${rs.slice(0, 60).map(e => filaEntrada(e)).join('')}` : '<p class="vacio">Respóndelo después de estar con alguien, cuando aún lo tengas fresco.</p>'}`, { atras: true });
  $('#tr').onclick = () => location.hash = '#/escribir?tipo=test&c=test'; $('#te').onclick = () => location.hash = '#/items/test';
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

/* ---- Guardado automático ----
   Mientras se escribe, cada pausa deja una copia en localStorage ("borrador:<id>"). Al salir de la pantalla o de la app
   (y cada 5 minutos) esa copia se convierte en la entrada. Si la app se cierra de golpe, se hace al volver a abrirla. */
let cadena = Promise.resolve();
const enFila = fn => (cadena = cadena.then(fn).catch(e => aviso('No se ha podido guardar: ' + (e?.message || e))));
const entradaVacia = c => !(c.texto || '').trim() && !c.fotos?.length && !c.etiquetas?.length && !Object.keys(c.datos?.aspectos || {}).length && !c.datos?.prediccion && !c.datos?.hechos && !Object.keys(c.datos?.respuestas || {}).length;
async function confirmar(b) {
  const prev = S.entradas.get(b.id), { _dia, _marcas, ...c } = b.campos, ahora = new Date().toISOString();
  if (prev?.borrado) return;
  if (!c.fecha) c.fecha = prev?.fecha || diaDiario();
  if (_dia && Object.keys(_dia).length) await guardarDia(c.fecha, _dia); // copias de versiones anteriores
  if (!prev && entradaVacia(c)) return;
  const o = { ...(prev ? structuredClone(prev) : { ...filaVacia(b.id, b.tipo, c.fecha), escrita_el: ahora }), ...c };
  if (c.texto === undefined) o.texto = prev?.texto || '';
  else if (prev && b.base !== undefined && c.texto === b.base) o.texto = prev.texto; // no lo ha tocado aquí
  // Si el usuario no ha tocado el texto, se conserva el original exacto (con sus saltos de línea)
  else if (prev && c.texto === String(prev.texto || '').replace(/\r\n?/g, '\n')) o.texto = prev.texto;
  else if (prev) {
    if (b.base !== undefined && n1(prev.texto) !== b.base) await guardarCopia(prev, prev.texto); // llegó otra versión mientras escribía
    o._textoNuevo = true; if (prev.sync) o._base = prev._base ?? prev.texto;
  }
  if (c.datos && prev) o.datos = { ...prev.datos, ...c.datos };
  await ponerFotosSubidas(o);
  if (!prev || Object.keys(c).some(k => JSON.stringify(k === 'lat' || k === 'lon' ? String(prev[k] ?? '') : prev[k]) !== JSON.stringify(k === 'lat' || k === 'lon' ? String(o[k] ?? '') : o[k]))) { o.editado = ahora; S.entradas.set(o.id, o); fragMemo = regMemo = null; await encolar('entradas', o); }
  if (_marcas) await guardarMarcas(o, _marcas);
}
async function confirmarNota(b) {
  const prev = S.notas.get(b.id), ahora = new Date().toISOString(); if (prev?.borrado || (!prev && !(b.texto || '').trim())) return;
  const igual = prev && b.texto === String(prev.texto || '').replace(/\r\n?/g, '\n'), et = b.etiquetas || prev?.etiquetas || [];
  if (igual && String(et) === String(prev.etiquetas || [])) return;
  const o = { ...(prev ? structuredClone(prev) : { id: b.id, origen: 'app', borrado: false, creado: ahora, escrita_el: ahora }), etiquetas: et, texto: igual ? prev.texto : b.texto, editado: ahora };
  if (prev && !igual) o._textoNuevo = true;
  S.notas.set(o.id, o); await encolar('notas', o);
}
const confirmaClave = (k, fn) => enFila(async () => { const t = localStorage.getItem(k); if (!t) return; await fn(JSON.parse(t)); if (localStorage.getItem(k) === t) localStorage.removeItem(k); refrescar(); });
/** Al abrir la app: lo que quedó a medias se guarda como entrada. Las copias viejas de entradas ya guardadas se preguntan al editarlas */
async function recuperar() {
  let n = 0;
  for (const k of Object.keys(localStorage)) {
    if (!/^borrador:(?!lista:|suceso:)/.test(k)) continue;
    try {
      const b = JSON.parse(localStorage.getItem(k));
      if (k.startsWith('borrador:nota:')) { if (k !== 'borrador:nota:' + b.id && k !== 'borrador:nota:nueva') continue; await confirmaClave(k, confirmarNota); continue; }
      if (!b?.id || !b.campos) { localStorage.removeItem(k); continue; }
      if (!b.tipo && S.entradas.has(b.id)) continue;
      b.tipo ||= (k.match(/^borrador:nueva:(\w+)/) || [])[1] || 'normal'; if (!entradaVacia(b.campos)) n++;
      await confirmaClave(k, x => confirmar({ ...x, tipo: b.tipo }));
    } catch {}
  }
  if (n) setTimeout(() => aviso('Lo que estabas escribiendo está guardado'), 400);
}

function montarHoja(form, txt) {
  montarHistorial(txt);
  const cont = $('#nPal'), contar = () => { cont.textContent = nPal(palabras(txt.value)); };
  txt.addEventListener('input', contar); contar();
  const panel = $('#panel');
  let suelta = () => {};
  $('#btnInfo').onclick = () => { panel.hidden = !panel.hidden; suelta(); suelta = panel.hidden ? () => {} : alAtras(() => { if (panel.isConnected && !panel.hidden) $('#btnInfo').click(); }); $('#btnInfo').setAttribute('aria-expanded', !panel.hidden); if (!panel.hidden) document.activeElement?.blur(); };
  $('#btnInfo').setAttribute('aria-expanded', 'false');
  $('#cerrarPanel').onclick = () => $('#btnInfo').click();
  const alto = () => {
    if (!txt.isConnected) { removeEventListener('resize', alto); return; }
    const y = scrollY, libre = innerHeight - $('#top').offsetHeight - $('#et').offsetHeight;
    txt.style.height = 'auto'; txt.style.height = Math.max(txt.scrollHeight, libre - ($('.antes-txt')?.offsetHeight || 0)) + 'px';
    if (scrollY !== y) scrollTo(0, y);
  };
  addEventListener('resize', alto); alto();
  txt.addEventListener('input', () => { alto(); seguirCursor(txt); });
  ligarSeguimiento(txt);
  return alto;
}

async function vEditor(tipo, id, fechaPedida, cid = 'test', sinGuardar = false) {
  const existente = id ? S.entradas.get(id) : null;
  if (id && ((!existente && !sinGuardar) || existente?.borrado)) { poner('Entrada', '<p class="vacio">No encuentro esta entrada.</p>', { atras: true }); return; }
  if (V.discreto && existente && trozosPriv(existente).l.length) { poner('Entrada', '<p class="vacio">Esta entrada tiene partes ocultas. Para editarla, sal del modo discreto en Privado.</p>', { atras: true }); return; }
  if (existente && cerrada(existente)) { location.replace('#/entrada/' + id); return; }
  if (existente) { tipo = existente.tipo; cid = existente.datos?.c || 'test'; }
  const base = existente ? structuredClone(existente) : { ...filaVacia(id || rid(), tipo, fechaPedida || diaDiario()), estado: tipo === 'experimento' ? 'abierto' : '', datos: tipo === 'test' ? { respuestas: {} } : {} };
  const claveBorrador = 'borrador:' + base.id;
  if (!id) history.replaceState(history.state, '', `#/escribir/${base.id}?nueva=1&tipo=${tipo}${tipo === 'test' ? '&c=' + encodeURIComponent(cid) : ''}${fechaPedida ? '&fecha=' + fechaPedida : ''}`);
  let copia = null; try { copia = JSON.parse(localStorage.getItem(claveBorrador) || 'null'); } catch {}
  const viejo = existente && copia && !copia.tipo && String(copia.campos?.texto ?? '') !== String(existente.texto || '').replace(/\r\n?/g, '\n') ? copia : null; // de la versión 1, sin guardar
  if (copia && !viejo && !copia.tipo) localStorage.removeItem(claveBorrador);
  const e = copia?.tipo ? { ...base, ...copia.campos } : base;
  const resp = e.tipo === 'test' ? structuredClone(e.datos?.respuestas || {}) : {};
  const valsTest = Object.fromEntries(Object.entries(resp).filter(([, a]) => a.type === 'scale').map(([k, a]) => [k, String(a.value)]));
  const itemsVisibles = itemsDe(cid).filter(it => it.active !== false || resp[it.id]);
  const et = campoEtiquetas(e.etiquetas);

  const bloqueTest = () => itemsVisibles.length ? itemsVisibles.map(it => {
    if (it.type === 'scale') return `<div class="card">${escalaHTML(it.id, it.name || 'Sin nombre', valsTest[it.id], { it, ayuda: it.hint })}</div>`;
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
  // Lo que quedó pendiente la última vez, con su texto tal cual
  const pend = hoja ? [...pendientes().filter(f => f.datos.entrada !== base.id), ...vivas().filter(x => x.tipo === 'experimento' && x.estado === 'abierto')] : [];
  // Ficha de la clase de entrada: carta, memoria, revisión del mes
  const ficha = hoja ? structuredClone({ forma: '', epoca: '', anio: '', abre: '', mes: '', aspectos: {}, ...(e.datos || {}) }) : null;
  if (ficha && formaPedida) { ficha.forma = formaPedida; formaPedida = null; }
  const pendHTML = pend.length ? `<details class="pend"${existente ? '' : ' open'}><summary>${im('pendiente', 'p')}<span>${pend.length === 1 ? 'Algo quedó pendiente' : pend.length + ' cosas quedaron pendientes'}</span></summary>${pend.map((f, i) => { const k = f.tipo === 'fragmento' && ESPECIALES[especialDe(f)]; return `<div class="pe" data-p="${i}"><small>${im(k ? k.ic : 'experimento', 'p')}${k ? k.nombre : 'Experimento'}, ${esc(tituloFecha(k ? entradaDe(f).fecha : f.fecha))}</small><p class="texto"></p>${k ? extrasHTML(f.datos) + `<div class="resp">${Object.entries({ ...k.r, x: 'Ya no importa' }).map(([v, n]) => `<button type="button" class="chip" data-x="${v}" aria-pressed="false">${n}</button>`).join('')}</div>` : `<a href="#/escribir/${esc(f.id)}">Rellenar qué pasó</a>`}</div>`; }).join('')}<p class="mute peq">Si no marcas nada, volverá a salir la próxima vez. Lo que pasó puedes contarlo en la entrada.</p></details>` : '';
  const viejoHTML = viejo ? '<div class="avisoDatos" id="viejo">Hay cambios en esta entrada que no llegaste a guardar. <div class="fila" style="margin-top:8px"><button type="button" data-v="no">Descartarlos</button><button type="button" data-v="si">Recuperarlos</button></div></div>' : '';
  poner(existente ? 'Editar' : (hoja ? 'Nueva entrada' : nombreTipo({ tipo, datos: { c: cid } })), hoja ? `<form data-editando class="fhoja" autocomplete="off">
    <div class="antes-txt">${viejoHTML}<div id="ficha"></div>${pendHTML}</div><div id="tiraguia" hidden></div>
    <div class="lienzo"><div id="capa" class="hoja" aria-hidden="true"></div><textarea id="txt" class="hoja" aria-label="Texto"></textarea></div>
    <div id="et"><div class="esp"><button type="button" class="chip" id="btnPlantilla">${im('plantillas', 'p')}Plantillas</button>${Object.entries(ESPECIALES).filter(([k]) => !oculto('tema', k)).map(([k, t]) => `<button type="button" class="chip" data-esp="${k}" aria-pressed="false">${im(t.ic, 'p')}${t.nombre}</button>`).join('')}${oculto('cuest', 'test') ? '' : `<button type="button" class="chip" id="btnTest">${im('test', 'p')}Test de interacciones</button>`}${temasPorUso().map(t => `<button type="button" class="chip sec" style="--h:${+t.datos.h || 0}" data-sec="${esc(t.id)}" aria-pressed="false"><i></i>${esc(t.datos.nombre)}</button>`).join('')}${listas().map(l => `<button type="button" class="chip" data-esp="${esc(l.id)}" aria-pressed="false">${im('listas', 'p')}${esc(l.datos.nombre)}</button>`).join('')}</div>${et.html}</div>
    <div id="panel" hidden>
      <p class="mute" id="nPal"></p>
      <label for="fecha">Fecha</label><div class="cabecera"><input type="date" id="fecha" value="${esc(e.fecha)}"><span class="mute peq" id="letra"></span></div>
      <label>Ubicación</label><div class="lugar" id="lugar"></div>
      ${extras}
      ${existente ? '<button type="button" id="comoestaba" style="width:100%;margin-top:18px">Dejar el texto como estaba al abrirla</button>' : ''}
      <button type="button" class="prim" id="cerrarPanel">Volver a escribir</button>
    </div>
  </form>` : `<form data-editando autocomplete="off">
    <div class="cabecera"><input type="date" id="fecha" value="${esc(e.fecha)}" required aria-label="Fecha"><span class="mute peq" id="letra"></span></div>
    ${tipo === 'experimento' ? `
      <label for="pred">Antes · predicción observable</label><textarea id="pred" rows="4" placeholder="Qué crees que va a pasar, de forma que se pueda comprobar">${esc(d.prediccion || '')}</textarea>
      ${escalaHTML('confianza', 'Confianza (0-100)', d.confianza ?? '')}
      <label for="hechos">Después · solo hechos ${existente ? '' : '(puedes rellenarlo más tarde)'}</label><textarea id="hechos" rows="4" placeholder="Qué pasó, sin interpretar">${esc(d.hechos || '')}</textarea>
      <label>La predicción (opcional)</label><div class="fila tres" id="resul">${Object.entries(RESULTADOS).map(([k, n]) => `<button type="button" data-res="${k}" aria-pressed="${d.resultado === k}">${n[0].toUpperCase() + n.slice(1)}</button>`).join('')}</div>`
    : tipo === 'test' ? `<div id="test">${bloqueTest()}</div><label for="txt">Texto (opcional)</label><textarea id="txt" style="min-height:20vh"></textarea>`
    : ''}
    <div class="lugar" id="lugar"></div>
    <div id="et">${et.html}</div>
    <details class="reg"${(e.fotos || []).length ? ' open' : ''}><summary>Foto y registro (opcional)</summary>${extras}</details>
    <button type="submit" class="prim" style="width:100%;margin-top:16px">Listo</button>
  </form>`, { atras: true, tab: 'inicio', hoja });

  fijarAltoCabecera();
  const form = $('form', vista());
  const txt = $('#txt');
  // El texto se pone con .value (nunca con innerHTML) para que no se pierda ni un carácter
  if (txt) txt.value = e.texto || '';
  const autoAlto = () => { if (!txt) return; txt.style.height = 'auto'; txt.style.height = Math.max(txt.scrollHeight + 2, innerHeight * .2) + 'px'; };
  if (!hoja) { autoAlto(); txt?.addEventListener('input', autoAlto); }
  et.montar($('#et input'));
  const marcas = hoja ? montarMarcas(txt, copia?.tipo && copia.campos._marcas ? copia.campos._marcas : existente ? marcasDe(existente) : [], () => { guardarBorrador(); pintarEsp(); }) : null;
  const textoAlAbrir = txt?.value;
  const pintarEsp = () => { $$('[data-esp]').forEach(b => b.setAttribute('aria-pressed', marcas.tiene(b.dataset.esp))); $$('[data-sec]').forEach(b => b.setAttribute('aria-pressed', marcas.abierta(b.dataset.sec))); };
  const reg = montarRegistro($('#registro'), e.fecha);
  if (hoja) {
    montarHoja(form, txt); pintarEsp();
    $$('[data-p]').forEach(c => { const f = pend[+c.dataset.p]; const t = $('.texto', c); t.textContent = f.tipo === 'fragmento' ? f.texto : f.datos.prediccion || ''; if (t.textContent.length > 170) { t.classList.add('corto'); t.onclick = () => t.classList.toggle('corto'); } });
    $('.pend') && $('.pend').addEventListener('click', async ev => { const b = ev.target.closest('[data-x]'); if (!b) return; const f = S.entradas.get(pend[+b.closest('[data-p]').dataset.p].id), v = b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.x; $$('[data-x]', b.parentElement).forEach(x => x.setAttribute('aria-pressed', !!v && x === b)); await cerrarPendiente(f, v, base.id); });
    $$('[data-esp]').forEach(b => { b.onpointerdown = b.onmousedown = ev => ev.preventDefault(); b.onclick = () => marcas.alternar(b.dataset.esp); });
    $$('[data-sec]').forEach(b => { b.onpointerdown = b.onmousedown = ev => ev.preventDefault(); b.onclick = () => marcas.seccion(b.dataset.sec); });
    $('#btnTest') && ($('#btnTest').onclick = () => { location.hash = '#/escribir?tipo=test&c=test&fecha=' + $('#fecha').value; }); // al salir se guarda solo; con «Listo» se vuelve aquí
    // Guía: una pregunta cada vez, fija encima del texto
    const tira = $('#tiraguia'); let g = null, gi = 0;
    const pintarGuia = () => { tira.hidden = !g; if (g) tira.innerHTML = `${im(g.propia ? 'propia' : g.id)}<p>${esc(g.p[gi])}</p><button type="button" data-g="-1" aria-label="Pregunta anterior"${gi ? '' : ' disabled'}>‹</button><button type="button" data-g="1" aria-label="Pregunta siguiente"${gi < g.p.length - 1 ? '' : ' disabled'}>›</button><button type="button" data-g="0" aria-label="Quitar la guía">×</button>`; dispatchEvent(new Event('resize')); };
    tira.onpointerdown = tira.onmousedown = ev => { if (ev.target.closest('button')) ev.preventDefault(); };
    tira.onclick = ev => { const b = ev.target.closest('[data-g]'); if (!b) return; ev.stopPropagation(); if (b.dataset.g === '0') g = null; else gi += +b.dataset.g; pintarGuia(); };
    
    const ponGuia = x => { g = x; gi = 0; pintarGuia(); };
    const pintarFicha = () => montarFicha($('#ficha'), ficha, { id: base.id, fecha: () => $('#fecha').value, cambia: () => guardarBorrador(), cerrar: async () => { if (!txt.value.trim()) { aviso('La carta está vacía'); return; } ficha.cerrada = new Date().toISOString(); sucio = true; aviso('Cerrada hasta el ' + corta(ficha.abre)); location.hash = '#/momentos'; } });
    const ponForma = f => { ficha.forma = f; if (f === 'mes' && !ficha.mes) { const h = fechaDe($('#fecha').value); ficha.mes = iso(new Date(h.getFullYear(), h.getMonth() - (h.getDate() <= 15 ? 1 : 0), 1)).slice(0, 7); } pintarFicha(); if (f && $('.pend')) $('.pend').open = false; if (f) ponGuia({ id: f, p: FORMAS[f].p }); else { g = null; pintarGuia(); } scrollTo(0, 0); };
    pintarFicha(); if (ficha.forma && !existente) setTimeout(() => form.isConnected && ponForma(ficha.forma));
    $('#btnPlantilla').onpointerdown = $('#btnPlantilla').onmousedown = ev => ev.preventDefault();
    $('#btnPlantilla').onclick = () => elegirPlantilla(ficha.forma, x => { if (x.guia) { ponGuia(x.guia); txt.focus(); } else { ponForma(x.forma); guardarBorrador(); } });
    if (guiaPedida) { g = guiaPedida; guiaPedida = null; pintarGuia(); }
    const empezar = () => { if ((!pend.length || !tira.hidden) && !ficha.forma) txt.focus(); }; // si hay algo pendiente, se ve antes que el teclado
    const falta = MEDIDAS.some(m => m.esc && medidaActiva(m) && !hay(regDia(e.fecha)[m.k]));
    if (!existente && !copia && V.preguntas && falta) comoEstas(form, reg, empezar); else if (!existente) empezar();
    $('#viejo') && ($('#viejo').onclick = ev => { const b = ev.target.closest('[data-v]'); if (!b) return; if (b.dataset.v === 'si') { txt.value = viejo.campos.texto; txt.dispatchEvent(new Event('input', { bubbles: true })); } else localStorage.removeItem(claveBorrador); $('#viejo').remove(); });
    $('#comoestaba') && ($('#comoestaba').onclick = () => { if (txt.value !== textoAlAbrir) { txt.value = textoAlAbrir; txt.dispatchEvent(new Event('input', { bubbles: true })); } aviso('El texto está como al abrirla'); });
  }
  const conf = { confianza: d.confianza ?? '', resultado: d.resultado || '' };
  $('#resul') && ($('#resul').onclick = ev => { const b = ev.target.closest('[data-res]'); if (!b) return; conf.resultado = conf.resultado === b.dataset.res ? '' : b.dataset.res; $$('#resul button').forEach(x => x.setAttribute('aria-pressed', x.dataset.res === conf.resultado)); guardarBorrador(); });
  if (tipo === 'experimento') {
    const box = $('[data-esc=confianza]');
    box.addEventListener('input', ev => { if (ev.target.type === 'range') { conf.confianza = ev.target.value; box.classList.remove('sin'); $('.cab b', box).textContent = ev.target.value; $('.borrar-v', box).hidden = false; } });
    box.addEventListener('pointerdown', ev => { if (ev.target.type === 'range' && conf.confianza === '') { conf.confianza = ev.target.value; box.classList.remove('sin'); $('.cab b', box).textContent = ev.target.value; $('.borrar-v', box).hidden = false; } });
    $('.borrar-v', box).onclick = () => { conf.confianza = ''; box.classList.add('sin'); $('.cab b', box).textContent = '–'; $('.borrar-v', box).hidden = true; };
  }
  if (tipo === 'test') {
    montarEscalas($('#test'), valsTest);
    $('#test').addEventListener('click', ev => {
      const b = ev.target.closest('[data-op]'); if (!b) return; const box = b.closest('[data-choice]'), k = box.dataset.choice;
      const cur = resp[k]?.value === b.dataset.op ? '' : b.dataset.op;
      if (cur) resp[k] = { ...(resp[k] || {}), value: cur }; else delete resp[k];
      $$('[data-op]', box).forEach(x => x.setAttribute('aria-pressed', x.dataset.op === cur));
    });
  }
  const pintarLetra = () => { const v = $('#fecha').value; $('#letra').textContent = v ? fechaLarga(v) : ''; $('#titulo').textContent = (existente && !hoja ? 'Editar · ' : '') + tituloFecha(v); };
  $('#fecha').addEventListener('input', () => { pintarLetra(); if ($('#fecha').value) reg.fecha($('#fecha').value, !existente); }); pintarLetra();

  // Lugar: solo se pide en entradas nuevas
  const lugar = { nombre: e.lugar, lat: e.lat, lon: e.lon };
  const pintarLugar = (estado) => {
    $('#lugar').innerHTML = lugar.lat
      ? `${im('lugar', 'p')}<span>${esc(lugar.nombre || `${lugar.lat}, ${lugar.lon}`)}</span> <button type="button" id="quitarLugar">Quitar</button>`
      : estado === 'buscando' ? im('lugar', 'p') + 'Buscando ubicación…' : `${im('lugar', 'p')}Sin ubicación <button type="button" id="ponerLugar">Añadir</button>`;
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
    if (ficha && (ficha.forma || forma(e))) { c.datos = { ...ficha, aspectos: ficha.forma === 'mes' ? ficha.aspectos : {} }; for (const k of ['epoca', 'anio', 'abre', 'mes', 'cerrada', 'abierta']) if (!c.datos[k]) c.datos[k] = ''; }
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
        r[it.id] = { name: it.name, type: it.type, left: it.type === 'scale' ? polosDe(it)[0] : '', right: it.type === 'scale' ? polosDe(it)[1] : '', value: it.type === 'scale' || it.type === 'number' ? +v : v, ...(it.type === 'number' && it.unit ? { unit: it.unit } : {}),
          ...(it.type === 'scale' ? { anchor: notaDe(it, +v) } : {}) };
      }
      c.datos = { respuestas: r, c: cid, nombre: nombreTipo({ tipo, datos: { c: cid } }) };
    }
    return c;
  };

  let bt = 0, sucio = !!copia?.tipo, ultimo = Date.now(), baseTxt = copia?.tipo ? copia.base : existente && txt ? String(existente.texto || '').replace(/\r\n?/g, '\n') : undefined;
  const borr = final => ({ id: base.id, tipo, base: baseTxt, campos: { ...recoger(final), ...(marcas ? { _marcas: marcas.lista() } : {}) } });
  const copiar1 = final => { clearTimeout(bt); bt = 0; localStorage.setItem(claveBorrador, JSON.stringify(borr(final))); };
  const fijar = final => { reg.graba(); if (!sucio || !form.isConnected) return; sucio = false; ultimo = Date.now(); try { copiar1(final); } catch { const b = borr(final); enFila(() => confirmar(b)); return; } confirmaClave(claveBorrador, confirmar); if (txt) baseTxt = txt.value; };
  const guardarBorrador = () => { sucio = true; clearTimeout(bt); bt = setTimeout(() => { if (!form.isConnected) return; try { copiar1(false); } catch {} if (Date.now() - ultimo > 3e5) fijar(false); }, 400); };
  alSalir = fijar;
  const deLaEntrada = ev => !ev.target.closest('#registro,#cheq,.pend,#tiraguia,#viejo,summary,#cerrarPanel,#btnPlantilla');
  form.addEventListener('input', ev => { if (deLaEntrada(ev)) guardarBorrador(); });
  form.addEventListener('click', ev => { if (deLaEntrada(ev) && ev.target.closest('button')) guardarBorrador(); });
  form.addEventListener('submit', ev => { ev.preventDefault(); history.back(); });
}
/** Al abrir una entrada nueva: las preguntas del día. Todo es opcional y se guarda solo */
function comoEstas(form, reg, fin) {
  const d = document.createElement('div'); d.id = 'cheq'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', '¿Cómo estás?');
  d.innerHTML = `<div class="chf">${Cielo.html()}</div><div class="chc"><h2>¿Cómo estás?</h2><label class="chd"><span id="chl"></span><input type="date" aria-label="Día" value="${esc($('#fecha').value)}" max="${diaDiario()}"></label><div class="card" id="chr"></div></div><div class="chb"><button type="button" class="prim" id="chok">Continuar</button></div>`;
  form.appendChild(d); Cielo.pinta($('.chf', d)); document.body.classList.add('cheq'); barraColor(Cielo.pinta());
  const letra = () => { $('#chl').textContent = fechaLarga($('#fecha').value); }; letra();
  const r = montarRegistro($('#chr'), $('#fecha').value);
  let hecho = false; const cerrar = () => { if (hecho) return; hecho = true; r.graba(); reg.fecha($('#fecha').value); suelta(); document.body.classList.remove('cheq'); barraColor(); quitarPanel(d); if (form.isConnected) fin(); }, suelta = alAtras(cerrar);
  $('input[type=date]', d).onchange = ev => { if (!ev.target.value) return; $('#fecha').value = ev.target.value; r.fecha(ev.target.value, true); $('#fecha').dispatchEvent(new Event('input', { bubbles: true })); letra(); };
  $('#chok').onclick = cerrar;
}

/* ---- Lectura de una entrada ---- */
function vEntrada(id, irA) {
  const e = S.entradas.get(id);
  if (!e || e.borrado) { poner('Entrada', '<p class="vacio">No encuentro esta entrada.</p>', {atras:true}); return; }
  const d = e.datos || {};
  if (cerrada(e)) {
    const dd = diasEntre(iso(new Date()), d.abre), falta = dd > 730 ? Math.round(dd / 365.25) + ' años' : dd > 60 ? Math.round(dd / 30.4) + ' meses' : diasTxt(dd);
    poner('Carta al futuro', `<div class="sobre">${im('carta')}<h2>Se abre el ${esc(fechaLarga(d.abre))}</h2><p class="mute">Faltan ${falta}. La escribiste el ${corta(e.fecha)}${palabrasDe(e) ? ' y tiene ' + nPal(palabrasDe(e)) : ''}.</p></div>
      <details class="card"><summary>Opciones</summary><label for="cab">Se abre el</label><input type="date" id="cab" value="${esc(d.abre)}" min="${masDias(iso(new Date()), 1)}"><div class="fila" style="margin-top:12px"><button id="cya">Abrirla antes de tiempo</button><button id="cbo" class="peligro">Borrar</button></div></details>`, { atras: true });
    $('#cab').onchange = ev => { if (ev.target.value > iso(new Date())) guardarFila(e, { datos: { ...d, abre: ev.target.value } }).then(() => vEntrada(id)); };
    seguro($('#cya'), async () => { await guardarFila(e, { datos: { ...d, cerrada: '' } }); vEntrada(id); }); seguro($('#cbo'), async () => { await guardarFila(e, { borrado: true }); aviso('Borrada (se conserva en la hoja)'); history.back(); });
    return;
  }
  if (forma(e) === 'carta' && d.cerrada && !d.abierta) setTimeout(() => guardarYa({ ...S.entradas.get(id), datos: { ...d, abierta: new Date().toISOString() } }));
  const orden = ordenadas().filter(x => palabrasDe(x) || x.id === e.id || x.tipo === 'test'), pos = orden.indexOf(e), vecinas = [orden[pos + 1], pos > 0 ? orden[pos - 1] : null];
  const ver = (e.etiquetas || []).filter(t => !oculto('etiqueta', t));
  const otra = e.tipo === 'normal' && !e.texto && (e.fotos || []).length ? vivas().find(x => x.id !== e.id && x.fecha === e.fecha && x.tipo === 'normal' && x.texto) : null;
  poner(tituloFecha(e.fecha), `
    <div class="meta"><span>${esc(fechaLarga(e.fecha))}</span>${e.tipo !== 'normal' || forma(e) ? `<span class="tipo">${forma(e) ? im(forma(e), 'p') : ''}${esc(nombreTipo(e))}${forma(e) === 'mes' && d.mes ? ': ' + mesTxt(d.mes) : ''}${d.epoca ? ': ' + esc(d.epoca) : ''}${e.estado === 'abierto' ? ', abierto' : ''}</span>` : ''}
      ${palabrasDe(e) ? `<span>${nPal(palabrasDe(e))}</span>` : ''}
      ${e.lugar || e.lat ? `<span class="lug">${im('lugar', 'p')}${esc(e.lugar || e.lat + ', ' + e.lon)}</span>` : ''}
      ${e.escrita_el ? `<span>Escrita el ${esc(fechaHora(e.escrita_el))}</span>` : ''}
      ${e.editado && e.editado !== e.creado && e.origen === 'app' ? `<span>Editada el ${esc(fechaHora(e.editado))}</span>` : ''}</div>
    ${e.tipo === 'experimento' ? `<div class="card"><label style="margin-top:0">Antes · predicción</label><p class="texto" id="pPred"></p>
        <label>Confianza</label>${hay(d.confianza) ? `<b>${esc(d.confianza)}</b>/100` : '–'}
        <label>Después · hechos</label>${d.hechos ? '<p class="texto" id="pHechos"></p>' : `<p class="abierto">Abierto. <a href="#/escribir/${esc(e.id)}">Rellenar el después</a></p>`}${d.resultado ? `<p class="sello ${esc(d.resultado)}">La predicción ${RESULTADOS[d.resultado] || ''}</p>` : ''}</div>` : ''}
    ${e.tipo === 'test' ? `<div class="card">${Object.values(d.respuestas || {}).map(a => a.type === 'scale'
        ? `<div class="resu"><b style="${cielo(a.value)}">${esc(a.value)}</b><span><strong>${esc(a.name)}</strong>${esc(a.anchor || '')}<small>De «${esc(a.left || 'Nada')}» a «${esc(a.right || 'Al máximo')}»</small></span></div>`
        : `<p class="peq"><span class="mute">${esc(a.name)}:</span> ${esc(a.value)}${a.unit ? ' ' + esc(a.unit) : ''}</p>`).join('') || '<p class="mute">Sin respuestas</p>'}</div>` : ''}
    ${Object.keys(d.aspectos || {}).length ? `<div class="card">${Object.values(d.aspectos).map(a => `<div class="resu"><b style="${cielo(a.v)}">${esc(a.v)}</b><span><strong>${esc(a.n)}</strong>${esc(a.nota)}</span></div>`).join('')}</div>` : ''}
    ${e.texto ? `<div class="card hojal">${V.discreto ? '' : `<div class="hbar"><button type="button" id="vermarcas" class="bmarcar" hidden></button><button type="button" id="marcar" class="bmarcar">${IC.marca}Marcar</button></div>`}<p class="texto" id="pTexto"></p></div>` : ''}
    ${e.tipo === 'normal' ? deListasHTML(e.fecha, e.id) : ''}
    ${(e.fotos || []).map((f, i) => `<img class="foto" data-foto="${esc(f)}" alt="Foto ${i + 1}">`).join('')}
    ${numerosHTML(regDia(e.fecha))}
    <p class="peq"><a href="#/dia/${esc(e.fecha)}">Registro del día</a></p>
    ${ver.length ? `<div class="chips" style="margin:12px 0">${ver.map(t => `<a class="chip" href="#/?etiqueta=${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}</div>` : ''}
    <div class="leer"><button id="leida">${im('leida')}<span>Marcar como leída</span></button><p class="mute peq" id="nleida"></p></div>
    <div class="fila" style="margin-top:16px"><button id="editar">Editar</button><button id="copiar">Copiar</button><button id="borrar" class="peligro">Borrar</button></div>
    ${vecinas.some(Boolean) ? `<div class="vecinas">${vecinas.map((v, i) => v ? `<a href="#/entrada/${esc(v.id)}"><small class="mute">${i ? 'Siguiente' : 'Anterior'}</small><b>${esc(tituloFecha(v.fecha))}</b></a>` : '<span></span>').join('')}</div>` : ''}
    ${otra ? `<button id="pasar" style="width:100%;margin-top:8px">Pasar ${e.fotos.length === 1 ? 'la foto' : 'las fotos'} a la otra entrada de este día</button>` : ''}
  `, { atras: true, tab: 'inicio' });
  $$('.vecinas a').forEach(a => a.onclick = ev => { ev.preventDefault(); location.replace(a.getAttribute('href')); });
  if (otra) $('#pasar').onclick = async () => {
    const o = structuredClone(otra), ahora = new Date().toISOString();
    o.fotos = [...(o.fotos || []), ...e.fotos]; o.etiquetas = [...new Set([...(o.etiquetas || []), ...(e.etiquetas || [])])]; o.editado = ahora;
    S.entradas.set(o.id, o); await encolar('entradas', o);
    const v = { ...e, borrado: true, editado: ahora }; S.entradas.set(v.id, v); await encolar('entradas', v);
    aviso('Hecho'); location.replace('#/entrada/' + o.id);
  };
  // textContent: se muestra exactamente lo guardado
  if ($('#pTexto')) { if (V.discreto) $('#pTexto').textContent = publico(e); else montarLectura(e, irA); }
  const pintarLeida = () => { const l = lecturas(e.id); $('#nleida').innerHTML = l.length ? `Leída ${vecesTxt(l.length)}. La última, el ${corta(diaDiario(new Date(l[l.length - 1])))}. <button type="button" id="noleida">Quitar esta</button>` : 'Aún no la has marcado como leída.'; $('#noleida') && ($('#noleida').onclick = () => leer(l.slice(0, -1))); };
  const leer = l => { const id = 'lectura-' + e.id; guardarYa({ ...(S.entradas.get(id) || filaVacia(id, 'lectura', e.fecha)), datos: { entrada: e.id, veces: l } }); pintarLeida(); };
  $('#leida').onclick = ev => { leer([...lecturas(e.id), new Date().toISOString()]); const i = $('.i3', ev.currentTarget); i.classList.remove('salta'); void i.offsetWidth; i.classList.add('salta'); };
  pintarLeida();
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
    <div data-editando class="card" id="registro"></div>
    <h2>Entradas de este día</h2>${suyas.map(e => filaEntrada(e)).join('') || '<p class="mute">Sin entradas.</p>'}
    ${deListasHTML(f)}
    <button id="esc" style="width:100%">＋ Escribir una entrada de este día</button>`, { atras: true, tab: 'calendario' });
  const reg = montarRegistro($('#registro'), f); alSalir = reg.graba;
  $('#ant').onclick = () => location.replace('#/dia/' + masDias(f, -1));
  $('#sig').onclick = () => location.replace('#/dia/' + masDias(f, 1));
  $('#esc').onclick = () => location.hash = '#/escribir?tipo=normal' + (f === hoy ? '' : '&fecha=' + f);
}

/* ---- Qué registro cada día ---- */
function vMedidas() {
  const abiertas = new Set();
  poner('Qué registro cada día', '<p class="mute peq">Activa lo que quieras apuntar. En las escalas puedes cambiar lo que significa cada número: cuanto más concreto, menos cambia tu criterio con el tiempo.</p><div id="ms"></div>', { atras: true });
  const pintar = () => { $('#ms').innerHTML = MEDIDAS.filter(m => !oculto('medida', m.k)).map(m => `<div class="card" data-m="${m.k}"><label class="op"><span>${esc(m.n)}${m.pal ? '' : uniP(m)}</span><input type="checkbox" data-on${medidaActiva(m) ? ' checked' : ''}></label>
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
    <p>${esc(String(n.texto || '').replace(/\s+/g, ' ').trim().slice(tituloNota(n).length, 200))}</p></a>`).join('') || '<p class="vacio">Sin notas.</p>'}</div>`, { atras: true });
  $('#nuevaNota').onclick = () => location.hash = '#/nota/nueva';
}
/** Una nota pasa al diario con su texto y su fecha exactos */
async function pasarNota(id, f, extra = {}) {
  const x = S.notas.get(id), nid = 'n-' + id, dia = x.escrita_el || x.creado, ahora = new Date().toISOString();
  const o = { ...filaVacia(nid, 'normal', diaDiario(new Date(dia))), texto: x.texto, etiquetas: x.etiquetas || [], creado: x.creado || dia, escrita_el: dia, editado: ahora, datos: f ? { forma: f, ...extra } : {} };
  S.entradas.set(nid, o); await encolar('entradas', o); const v = { ...x, borrado: true, editado: ahora }; S.notas.set(id, v); await encolar('notas', v);
}
function vNota(id, sinGuardar) {
  const existente = id !== 'nueva' ? S.notas.get(id) : null;
  if (id !== 'nueva' && !existente && !sinGuardar) { poner('Nota', '<p class="vacio">No encuentro esta nota.</p>', { atras: true }); return; }
  const n = existente ? structuredClone(existente) : { id: id === 'nueva' ? rid() : id, texto: '', etiquetas: [] }, claveB = 'borrador:nota:' + n.id;
  if (id === 'nueva') history.replaceState(history.state, '', '#/nota/' + n.id + '?nueva=1');
  const et = campoEtiquetas(n.etiquetas);
  poner(existente ? tituloNota(n) : 'Nueva nota', `<form data-editando class="fhoja">
    <textarea id="txt" class="hoja" aria-label="Nota"></textarea><div id="et">${et.html}</div>
    <div id="panel" hidden><p class="mute" id="nPal"></p>${existente?.escrita_el ? `<p class="mute peq">Creada el ${esc(fechaHora(existente.escrita_el))}</p>` : ''}
    ${existente ? '<div class="fila" style="margin-top:10px"><button type="button" id="copiar">Copiar</button><button type="button" id="borrar" class="peligro">Borrar</button></div><p class="gt">Pasarla al diario</p><p class="mute peq" style="margin:2px 0 8px">El texto va tal cual, con su fecha, y la nota desaparece de aquí.</p><div class="chips">' + [['', 'Entrada'], ...Object.entries(FORMAS).filter(([k]) => k !== 'mes').map(([k, f]) => [k, f.n])].map(([k, n]) => `<button type="button" class="chip" data-pasar="${k}">${n}</button>`).join('') + '</div><div id="pasafecha"></div>' : ''}
    <button type="button" class="prim" id="cerrarPanel">Volver a escribir</button></div>
  </form>`, { atras: true, hoja: true });
  const txt = $('#txt'), form = $('form', vista()); txt.value = n.texto || ''; let sucio = false;
  const copiar1 = () => { try { localStorage.setItem(claveB, JSON.stringify({ id: n.id, texto: txt.value, etiquetas: et.lista() })); } catch {} };
  form.addEventListener('input', () => { sucio = true; copiar1(); }); form.addEventListener('click', ev => { if (ev.target.closest('#et button')) { sucio = true; setTimeout(copiar1); } });
  alSalir = final => { if (!sucio || !form.isConnected) return; sucio = false; if (final) et.valor(); copiar1(); confirmaClave(claveB, confirmarNota); };
  et.montar($('#et input'));
  montarHoja($('form', vista()), txt); if (!existente) txt.focus();
  form.onsubmit = ev => ev.preventDefault();
  $('#copiar') && ($('#copiar').onclick = async () => { try { await navigator.clipboard.writeText(existente.texto); aviso('Copiada'); } catch { aviso('No se pudo copiar'); } });
  const pasar = async (f, extra) => { alSalir?.(true); await cadena; alSalir = null; await pasarNota(id, f, extra); aviso(f ? FORMAS[f].n + ' guardada' : 'Entrada guardada'); location.replace(f ? '#/momentos' : '#/entrada/n-' + id); };
  $$('[data-pasar]').forEach(b => b.onclick = ev => { ev.stopPropagation(); const f = b.dataset.pasar; if (f !== 'carta') { pasar(f, f === 'memoria' ? { epoca: '' } : {}); return; }
    const h = iso(new Date()), y = tags => +((tags || []).join(' ').match(/20\d\d/) || [])[0]; const esc1 = diaDiario(new Date(existente.escrita_el || existente.creado)), prop = y(existente.etiquetas) > +h.slice(0, 4) ? y(existente.etiquetas) + esc1.slice(4) : masDias(h, 365);
    $('#pasafecha').innerHTML = `<label for="pf">¿Qué día se abre?</label><div class="fila"><input type="date" id="pf" min="${masDias(h, 1)}" value="${prop}"><button type="button" class="prim" id="pfs" style="flex:none">Cerrar la carta</button></div>`;
    $('#pfs').onclick = () => { const a = $('#pf').value; if (!(a > h)) { aviso('Elige una fecha que aún no haya llegado'); return; } pasar('carta', { abre: a, cerrada: new Date().toISOString() }); }; });
  $('#borrar') && ($('#borrar').onclick = async ev => {
    const bt = ev.currentTarget; if (!bt.dataset.seguro) { bt.dataset.seguro = 1; bt.textContent = '¿Seguro? Toca otra vez'; return; }
    sucio = false; alSalir = null; localStorage.removeItem(claveB); const obj = { ...S.notas.get(id), borrado: true, editado: new Date().toISOString() }; S.notas.set(obj.id, obj); await encolar('notas', obj); aviso('Nota borrada'); location.replace('#/notas');
  });
}

/* ---- Gráficas ---- */
function series() {
  const rs = [...registros().values()];
  const out = NUMS.filter(m => medidaActiva(m) || rs.some(r => hay(r[m.k]))).map(m => ({ k: m.k, n: m.n + uniP(m), max: m.esc ? 10 : null, dia: true }));
  out.push({ k: 'confianza', n: 'Confianza (experimentos)', max: 100, u: '', get: e => e.tipo === 'experimento' ? e.datos?.confianza : '' });
  out.push({ k: 'palabras', n: 'Palabras escritas', max: null, suma: true, get: e => palabrasDe(e) || '' });
  const as = new Map(); for (const e of vivas()) for (const [id, a] of Object.entries(e.datos?.aspectos || {})) as.set(id, a.n);
  for (const [id, n] of as) out.push({ k: 'a:' + id, n: 'Revisión del mes: ' + n, max: 10, get: e => e.datos?.aspectos?.[id]?.v });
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
  const l = [...vivas().filter(e => e.tipo === 'experimento' && RESULTADOS[e.datos?.resultado]), ...deTipo('fragmento').filter(f => especialDe(f) === 'tema-experimento' && RESULTADOS[f.datos.resultado] && entradaDe(f))]; if (!l.length) return '';
  const n = k => l.filter(e => e.datos.resultado === k).length, c = l.filter(e => hay(e.datos.confianza) || hay(e.datos.conf)).map(e => ({ v: hay(e.datos.confianza) ? +e.datos.confianza : e.datos.conf * 10 }));
  return `<div class="card"><h3>Mis predicciones</h3><div class="tresn"><div><b>${n('si')}</b>se cumplieron</div><div><b>${n('parte')}</b>en parte</div><div><b>${n('no')}</b>no se cumplieron</div></div>${c.length ? `<p class="mute peq">Confianza media al predecir: ${Math.round(mediaDe(c))} de 100, en ${c.length} ${c.length === 1 ? 'experimento' : 'experimentos'}.</p>` : ''}</div>`;
}
function vGraficas() {
  const ss = series();
  const st = { k: sessionStorage.getItem('graf_k') || 'animo', r: sessionStorage.getItem('graf_r') || '90' };
  poner('Gráficas', `<a class="tesela ancha" href="#/comparar">${im('comparar')}<span><b>Comparar</b>¿Es siempre como ahora?</span></a><select id="serie" aria-label="Dato">${ss.map(s => `<option value="${esc(s.k)}"${s.k === st.k ? ' selected' : ''}>${esc(s.n)}</option>`).join('')}</select>
    <div class="chips" id="rango" style="margin:8px 0 12px">${[['30', '30 días'], ['90', '3 meses'], ['365', '1 año'], ['0', 'Todo']].map(([k, n]) => `<button class="chip" data-r="${k}" aria-pressed="${st.r === k}">${n}</button>`).join('')}</div>
    <div class="card" id="g"></div><div class="card" id="sem"></div>${resumenSiento()}${resumenExp()}`, { tab: 'graficas' });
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
  if (!ops.length) { poner('Comparar', '<p class="vacio">Aún no hay días registrados. Marca tu ánimo en Escribir para empezar.</p>', { atras: true }); return; }
  let k = ops.some(o => o.k === kPedida) ? kPedida : (ops.some(o => o.k === 'animo') ? 'animo' : ops[0].k), con = sessionStorage.getItem('comp_con') || '';
  poner('Comparar', `<select id="ck1" aria-label="Dato">${ops.map(o => `<option value="${o.k}"${o.k === k ? ' selected' : ''}>${esc(o.n)}${uniP(o)}</option>`).join('')}</select><div id="co"></div>`, { atras: true });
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
  const st = { desde: ult || masDias(hoy, -7), hasta: hoy, fuera: new Set(), temas: new Set(), priv: false }, ver = (t, id) => (st.priv && !V.discreto) || !esPriv(t, id);
  poner('Compartir', `<p class="mute" style="margin-top:0">Reúne lo que elijas para tu psicóloga, para Claude o para ti. Va escrito tal cual lo escribiste.</p>
    <div class="chips" id="cp">${[...(ult ? [[ult, 'Desde la última vez']] : []), [masDias(hoy, -7), '7 días'], [masDias(hoy, -14), '14 días'], [masDias(hoy, -30), '30 días']].map(([f, n]) => `<button class="chip" data-d="${f}">${n}</button>`).join('')}</div>
    <div class="fila" style="margin-top:10px"><div><label for="cd1" style="margin-top:0">Desde</label><input type="date" id="cd1" max="${hoy}"></div><div><label for="cd2" style="margin-top:0">Hasta</label><input type="date" id="cd2" max="${hoy}"></div></div>
    <div class="card" id="cq" style="margin-top:12px">${[['entradas', 'Entradas'], ['dias', 'Registro de cada día'], ['tests', 'Cuestionarios'], ['exps', 'Experimentos'], ['listas', 'Mis listas, con lo que ha cambiado'], ...(sucesos().length ? [['sucesos', 'Sucesos']] : [])].map(([q, n]) => `<label class="op"><span>${n}</span><input type="checkbox" data-q="${q}"${P[q] ? ' checked' : ''}></label>`).join('')}
      ${temas().length ? `<p class="mute peq" style="margin:10px 0 0">Fragmentos de estos temas, de cualquier fecha</p><div class="chips" id="ct">${temas().filter(t => !esPriv('tema', t.id)).map(t => `<button type="button" class="chip tm" style="--h:${+t.datos.h || 0}" aria-pressed="false" data-t="${esc(t.id)}">${esc(t.datos.nombre)}</button>`).join('')}</div>` : ''}</div>
    <h2>Qué va dentro</h2><p class="mute peq">Quita lo que no quieras enseñar.</p>
    ${(ajustes().privado || []).length && !V.discreto ? `<div class="card" id="cpv"><label class="op" style="margin:0"><span>${im('privado', 'p')} Incluir también lo privado</span><input type="checkbox" id="cpr"></label><div id="cpd"></div></div>` : ''}<div id="cl"></div>
    <details class="card"><summary>Ver el texto completo</summary><p class="texto" id="cv"></p></details>
    <div class="fijo"><p class="mute peq" id="cn"></p><div class="fila">${navigator.share ? '<button class="prim" id="c1">Compartir</button>' : ''}<button id="c2">Copiar</button><button id="c3">PDF</button></div></div>`, { atras: true });
  const en = f => f >= st.desde && f <= st.hasta;
  const elegibles = () => vivas().filter(e => en(e.fecha) && (st.priv || !entradaPriv(e)) && !cerrada(e) && (e.tipo === 'normal' ? P.entradas && e.texto : e.tipo === 'test' ? P.tests : P.exps)).sort((a, b) => (a.fecha + a.creado).localeCompare(b.fecha + b.creado));
  /** Un fragmento de otro tema que pisa algo privado no sale */
  const solapa = f => { const u = ubicar(f); return fragPriv(f) || (u && trozosPriv(entradaDe(f)).l.some(z => z.ini < u.fin && z.fin > u.ini)); };
  /** Párrafos con las palabras de un tema privado que no están marcados: se avisa, y decide él */
  let dudas = [];
  const buscarDudas = () => {
    dudas = []; if (st.priv || V.discreto) return;
    const ts = temas().filter(t => esPriv('tema', t.id)).map(t => ({ t, cs: norm([t.datos.nombre, t.datos.palabras].join(',')).split(',').map(x => x.trim()).filter(x => x.length > 2) }));
    if (ts.length) for (const e of elegibles()) { if (st.fuera.has(e.id)) continue; const z = trozosPriv(e); if (z.perdidos) dudas.push({ e, perdido: true }); for (const m of String(e.texto || '').matchAll(/[^\r\n]+/g)) { const h = norm(m[0]), x = ts.find(x => x.cs.some(c => h.includes(c))); if (x && !z.l.some(p => p.ini <= m.index + 1 && p.fin >= m.index + m[0].trimEnd().length - 1)) dudas.push({ e, t: x.t, ini: m.index, fin: m.index + m[0].length }); } }
  };
  const pintarDudas = () => {
    const c = $('#cpd'); if (!c) return; buscarDudas();
    c.innerHTML = st.priv ? '<p class="falta" style="margin-top:8px">Ahora mismo saldría todo, también lo privado.</p>' : dudas.length ? `<p class="falta" style="margin-top:10px">${dudas.length === 1 ? 'Este párrafo puede ser privado y saldría' : 'Estos ' + dudas.length + ' párrafos pueden ser privados y saldrían'}:</p>${dudas.slice(0, 30).map((x, i) => `<div class="duda"><small class="mute">${esc(tituloFecha(x.e.fecha))}</small><p></p>${x.perdido ? '' : `<button type="button" data-du="${i}">Quitarlo</button>`}</div>`).join('')}` : '<p class="mute peq" style="margin:8px 0 0">Lo que has marcado como privado no sale.</p>';
    $$('.duda p', c).forEach((p, i) => { const x = dudas[i]; p.textContent = x.perdido ? 'Aquí hay un trozo marcado como privado que ya no está igual en el texto. Revisa la entrada.' : x.e.texto.slice(x.ini, x.fin); });
  };
  const texto = () => {
    const l = [corta(st.desde) + ' – ' + corta(st.hasta)], rs = registros();
    if (P.dias) { const d = [...rs].filter(([f, r]) => en(f) && MEDIDAS.some(m => hay(r[m.k]) && ver('medida', m.k))).sort((a, b) => a[0].localeCompare(b[0])); if (d.length) l.push('REGISTRO DE CADA DÍA\n' + d.map(([f, r]) => tituloFecha(f) + ': ' + MEDIDAS.filter(m => hay(r[m.k]) && ver('medida', m.k)).map(m => m.pal ? 'He sentido ' + r[m.k] : nombreMed(m.k) + ' ' + r[m.k] + (m.esc ? '/10' : uni(m))).join('; ')).join('\n')); }
    for (const e of elegibles()) if (!st.fuera.has(e.id)) l.push(comoTexto(e, true, !st.priv));
    for (const t of temas()) if (st.temas.has(t.id)) { const fs = fragmentosTema(t.id).reverse().filter(f => st.priv || (!entradaPriv(entradaDe(f)) && !solapa(f))); if (fs.length) l.push('TEMA: ' + t.datos.nombre + '\n\n' + fs.map(f => tituloFecha(entradaDe(f).fecha) + '\n' + f.texto).join('\n\n')); }
    if (P.listas) for (const x of listas()) {
      if (!ver('lista', x.id)) continue;
      const is = ideasDe(x.id).filter(i => st.priv || !ideaPriv(i)); if (!is.length) continue;
      l.push('LISTA: ' + x.datos.nombre + '\n\n' + is.filter(i => !i.datos.fin || en(i.datos.fin)).map(i => '- ' + i.texto + (i.datos.fin ? `\n  (ya no es así desde el ${corta(i.datos.fin)})` : `\n  (desde el ${corta(i.datos.desde)})`) + ejemplosTxt(i) + (i.datos.antes || []).filter(a => en(a.hasta)).map(a => `\n  Antes, hasta el ${corta(a.hasta)}: ${a.texto}`).join('')).join('\n'));
    }
    if (P.sucesos) for (const x of sucesos()) { if (!ver('suceso', x.id)) continue; const vs = vecesDe(x.id).filter(v => en(v.fecha)).reverse(); if (vs.length) l.push('SUCESO: ' + x.datos.nombre + ' (' + vecesTxt(vs.length) + ')\n\n' + vs.map(v => tituloFecha(v.datos.cuando.slice(0, 10)) + ' ' + v.datos.cuando.slice(11) + (v.texto ? '\n' + v.texto : '')).join('\n\n')); }
    return l.join('\n\n———\n\n');
  };
  const pintar = () => {
    $('#cd1').value = st.desde; $('#cd2').value = st.hasta; $$('#cp .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === st.desde && st.hasta === hoy));
    const es = elegibles();
    $('#cl').innerHTML = es.map(e => `<label class="elige"><input type="checkbox" data-e="${esc(e.id)}"${st.fuera.has(e.id) ? '' : ' checked'}><span><b>${esc(tituloFecha(e.fecha))}</b>${e.tipo !== 'normal' ? ` <span class="tipo">${esc(nombreTipo(e))}</span>` : ''}<small></small></span></label>`).join('') || '<p class="vacio">No hay entradas en estas fechas.</p>';
    $$('#cl small').forEach((s, i) => { s.textContent = ((st.priv ? es[i].texto : publico(es[i])) || es[i].datos?.prediccion || Object.values(es[i].datos?.respuestas || {}).find(a => a.type === 'text')?.value || '').replace(/\s+/g, ' ').slice(0, 110); });
    resumen();
  };
  const resumen = () => { pintarDudas(); const t = texto(); $('#cv').textContent = t; $('#cn').textContent = nPal(palabras(t)); };
  const hecho = () => localStorage.setItem('compartido', hoy);
  $('#cpr') && ($('#cpr').onchange = ev => { st.priv = ev.target.checked; pintar(); });
  $('#cpd') && ($('#cpd').onclick = async ev => { const b = ev.target.closest('[data-du]'); if (!b) return; const x = dudas[+b.dataset.du]; await crearFragmento(x.e, x.ini, x.fin, [x.t.id]); if ($('#cl')) resumen(); });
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
const sucesos = () => deTipo('suceso').filter(x => !oculto('suceso', x.id)).sort(porNombre);
const vecesDe = id => deTipo('vez').filter(v => v.datos.suceso === id).sort((a, b) => b.datos.cuando.localeCompare(a.datos.cuando));
const horaLocal = (d = new Date()) => iso(d) + 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
const FRANJAS = [['Madrugada', 0, 7], ['Mañana', 7, 13], ['Tarde', 13, 20], ['Noche', 20, 24]];
const vecesTxt = n => n + (n === 1 ? ' vez' : ' veces');
function vSucesos() {
  const hoy = diaDiario();
  poner('Contar', `<p class="mute" style="margin-top:0">Apunta cada vez que pasa y qué pasaba justo antes. Verás cuántas veces y a qué horas. No hay rachas ni se vuelve a cero: una vez más es un dato, no un fracaso.</p><button class="nuevo" id="ns">＋ Contar algo nuevo</button>
    ${sucesos().map(s => { const vs = vecesDe(s.id), n = vs.filter(v => diasEntre(v.fecha, hoy) < 30).length; return `<a class="card ent" href="#/suceso/${esc(s.id)}"><div class="t"><b>${esc(s.datos.nombre)}</b><span class="mute">›</span></div><p>${vs.length ? `${vecesTxt(n)} en los últimos 30 días` : 'Sin apuntar todavía'}</p></a>`; }).join('')}`, { atras: true });
  $('#ns').onclick = async () => { const v = await pedirNombre('Contar algo nuevo', 'Qué quieres contar'); if (v) location.hash = '#/suceso/' + guardarYa(nuevaFila('suceso', hoy, { nombre: v })).id; };
}
function vSuceso(id) {
  const s = S.entradas.get(id);
  if (!s || s.borrado) { poner('Suceso', '<p class="vacio">No encuentro este suceso.</p>', { atras: true }); return; }
  let abierta = null; const claveB = 'borrador:suceso:' + id;
  poner(s.datos.nombre, `<form class="card" id="nv"><label for="vc" style="margin-top:0">Cuándo</label><input type="datetime-local" id="vc" max="${horaLocal()}" value="${horaLocal()}">
      <label for="vt">Qué pasaba antes (opcional)</label><textarea id="vt" rows="3"></textarea><button class="prim" style="width:100%;margin-top:10px">Apuntar</button></form>
    <div id="sr"></div><div id="sl"></div>
    <details class="card"><summary>Editar suceso</summary><label for="sn">Nombre</label><input id="sn" value="${esc(s.datos.nombre)}"><div class="fila" style="margin-top:10px"><button id="sg">Guardar nombre</button><button id="sb" class="peligro">Borrar suceso</button></div></details>`, { atras: true });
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
  const cu = cuest(cid); if (!cu) { location.replace('#/test'); return; }
  const abiertos = new Set();
  const lista = () => itemsDe(cid);
  const TT = { scale: 'Escala 0-10', text: 'Texto', choice: 'Opciones', yesno: 'Sí o no', number: 'Cantidad' };
  poner('Editar el test', `<div class="card" id="cu"><label for="cun" style="margin-top:0">Nombre</label><input id="cun" value="${esc(cu.nombre)}"><label for="cud">Descripción breve (opcional)</label><input id="cud" value="${esc(cu.desc)}">
</div>
    <h2>Preguntas</h2><div id="its"></div><button id="add" style="width:100%;border-style:dashed">＋ Añadir pregunta</button>`, { atras: true });
  $('#cu').addEventListener('change', () => guardarCuest(cid, { nombre: $('#cun').value, desc: $('#cud').value }));
  const timers = {};
  const guardarIt = (it, ya) => { clearTimeout(timers[it.id]); const f = () => { delete sinGuardar[it.id]; return encolar('items', it); }; revs.set('items:' + it.id, rid()); if (ya) f(); else { sinGuardar[it.id] = f; timers[it.id] = setTimeout(f, 600); } };
  const sinGuardar = {}; alSalir = () => { for (const [k, f] of Object.entries(sinGuardar)) { clearTimeout(timers[k]); f(); } };
  const pintar = () => {
    $('#its').innerHTML = lista().map((it, i) => {
      const a = it.anchors || {}, ab = abiertos.has(it.id);
      return `<div class="card item${it.active === false ? ' off' : ''}" data-id="${esc(it.id)}"><div class="ihead"><span class="num">${i + 1}</span><b style="flex:1">${esc(it.name || 'Sin nombre')}<br><small class="mute">${esc(TT[it.type] || '')}${it.active === false ? ' · desactivado' : ''}</small></b></div>
      ${ab ? `<label>Nombre</label><input data-f="name" value="${esc(it.name)}">
        <label>Tipo</label><select data-f="type">${Object.entries(TT).map(([k, v]) => `<option value="${k}"${it.type === k ? ' selected' : ''}>${v}</option>`).join('')}</select>
        ${it.type === 'scale' ? `<div class="fila"><div><label>Polo del 0</label><input data-f="left" value="${esc(it.left)}" placeholder="${esc(polosDe(it)[0])}"></div><div><label>Polo del 10</label><input data-f="right" value="${esc(it.right)}" placeholder="${esc(polosDe(it)[1])}"></div></div>
          <label>Qué significa cada número. En gris, lo que sale si no escribes nada</label>${[0,1,2,3,4,5,6,7,8,9,10].map(n => `<div class="anc"><b>${n}</b><textarea rows="2" data-a="${n}" placeholder="${esc(notaDe({ ...it, anchors: {} }, n))}">${esc(a[n])}</textarea></div>`).join('')}` : ''}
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

/* ---- Creencias a prueba ----
   Una creencia es un tema con datos.creencia. La escribe él. Cada fragmento marcado se coloca a favor o en contra (datos.lado);
   datos.medidas = [{f, v}] cuánto se la cree cada vez. No interpreta: solo pone sus propias frases frente a frente. */
const CREO = { left: 'No me la creo', right: 'Para mí es un hecho', anchors: 'Nada: ya no me la creo|Casi nada|Muy poco; me sorprendería que fuera verdad|Poco|Más bien no|No lo sé: ni sí ni no|Más bien sí|Bastante|Mucho: me cuesta verlo de otra manera|Casi del todo|Del todo: para mí es un hecho'.split('|') };
function vCreencias() {
  poner('Creencias a prueba', `<p class="mute" style="margin-top:0">Escribe algo que das por hecho sobre ti o sobre los demás. Después marca en tus entradas lo que lo apoya y lo que lo contradice.</p><button class="nuevo" id="nc">＋ Nueva creencia</button><div class="guias" style="margin-top:14px">${creencias().map(t => { const fs = fragmentosTema(t.id), n = l => fs.filter(f => f.datos.lado?.[t.id] === l).length, m = t.datos.medidas || []; return `<a class="mom" href="#/tema/${esc(t.id)}"><b>${esc(t.datos.nombre)}</b><small>${n('si')} a favor, ${n('no')} en contra${m.length > 1 ? `. Creída ${m[0].v} al principio, ${m[m.length - 1].v} la última vez` : ''}</small></a>`; }).join('')}</div>`, { atras: true });
  $('#nc').onclick = async () => { const v = await pedirNombre('Nueva creencia', 'Con tus palabras'); if (!v) return; const t = guardarYa(nuevaFila('tema', diaDiario(), { nombre: v, h: 205, palabras: '', creencia: true, medidas: [] })); location.hash = '#/tema/' + t.id; };
}
function vCreencia(id) {
  const T = () => S.entradas.get(id), t = T(), hoy = diaDiario();
  poner('Creencia a prueba', `<div class="card voc"><h2 id="cn"></h2><div class="med"><div class="cab"><span>¿Cuánto me la creo hoy?</span></div>${pasosHTML('', 'Cuánto me la creo', n => CREO.anchors[n])}${polosHTML(CREO.left, CREO.right)}<div class="def" aria-live="polite"></div><div id="ch"></div></div></div>
    <div class="fila"><button id="cbus">Buscar en mi diario</button><button class="prim" id="cpru">Ponerla a prueba</button></div><div id="cf"></div>
    <div class="card" style="margin-top:14px"><label for="c1" style="margin-top:0">¿Qué otra explicación cabe?</label><textarea id="c1" rows="2"></textarea><label for="c2">¿Qué tendría que pasar para que cambiaras de idea?</label><textarea id="c2" rows="2"></textarea></div>
    <details class="card"><summary>Editar</summary><label for="ce">La creencia</label><textarea id="ce" rows="2"></textarea><div class="fila" style="margin-top:10px"><button id="cg">Guardar</button><button id="cx" class="peligro">Borrar</button></div><p class="mute peq">Al borrarla se quitan sus marcas. Tus entradas no cambian.</p></details>`, { atras: true });
  $('#cn').textContent = $('#ce').value = t.datos.nombre; $('#c1').value = t.datos.otra || ''; $('#c2').value = t.datos.prueba || '';
  const pon = d => guardarYa({ ...T(), datos: { ...T().datos, ...d } });
  // Lo que marcó otros días solo sale después de contestar hoy, para que no influya
  const pinta = nuevo => { const m = T().datos.medidas || [], h = m.find(x => x.f === hoy); $$('.med [data-v]').forEach(b => b.setAttribute('aria-pressed', !!h && b.dataset.v === String(h.v))); ponDef($('.med .def'), h ? CREO.anchors[h.v] : '', h?.v, nuevo); $('#ch').innerHTML = h && m.length > 1 ? `<div class="datos" style="margin-top:4px">${m.slice(-12).map(x => `<span class="dato"><i style="${cielo(x.v)}">${x.v}</i>${corta(x.f)}</span>`).join('')}</div>` : ''; };
  const lados = () => {
    const fs = fragmentosTema(id), g = l => fs.filter(f => (f.datos.lado?.[id] || '') === l), sec = (l, n) => g(l).length ? `<h2>${n} <small class="mute">${g(l).length}</small></h2>${g(l).map(f => `<div class="card frag" style="--h:${l === 'no' ? 165 : l === 'si' ? 300 : 225}" data-f="${esc(f.id)}"><a href="#/entrada/${esc(f.datos.entrada)}?f=${esc(f.id)}"><b>${esc(tituloFecha(entradaDe(f).fecha))}</b></a><p class="texto"></p><div class="resp">${[['si', 'La apoya'], ['no', 'La contradice']].map(([k, x]) => `<button type="button" class="chip" data-l="${k}" aria-pressed="${l === k}">${x}</button>`).join('')}</div></div>`).join('')}` : '';
    $('#cf').innerHTML = sec('', 'Por colocar') + sec('no', 'La contradice') + sec('si', 'La apoya') || '<p class="mute peq" style="margin:14px 2px">Aún no hay nada marcado. Búscalo en tu diario, o usa el marcador al escribir o al releer.</p>';
    $$('#cf [data-f]').forEach(c => { $('.texto', c).textContent = S.entradas.get(c.dataset.f).texto; });
  };
  pinta(); lados();
  $('.med .pasos').onclick = ev => { const b = ev.target.closest('[data-v]'); if (!b) return; const m = (T().datos.medidas || []).filter(x => x.f !== hoy), h = (T().datos.medidas || []).find(x => x.f === hoy); pon({ medidas: h && String(h.v) === b.dataset.v ? m : [...m, { f: hoy, v: +b.dataset.v }] }); pinta(true); };
  $('#cf').onclick = async ev => { const b = ev.target.closest('[data-l]'); if (!b) return; const f = S.entradas.get(b.closest('[data-f]').dataset.f), l = { ...(f.datos.lado || {}) }; l[id] === b.dataset.l ? delete l[id] : l[id] = b.dataset.l; await guardarFila(f, { datos: { ...f.datos, lado: l } }); if ($('#cf')) lados(); };
  $('#cbus').onclick = () => location.hash = '#/tema/' + id + '/buscar';
  $('#cpru').onclick = () => { guiaPedida = guias().find(g => g.id === 'experimento'); location.hash = '#/escribir?tipo=normal'; };
  alSalir = () => { if ($('#c1') && ($('#c1').value !== (T().datos.otra || '') || $('#c2').value !== (T().datos.prueba || ''))) pon({ otra: $('#c1').value, prueba: $('#c2').value }); };
  $('#cg').onclick = () => { const v = $('#ce').value.trim(); if (!v) return; pon({ nombre: v }); $('#cn').textContent = v; aviso('Guardado'); };
  seguro($('#cx'), async () => { alSalir = null; for (const f of deTipo('fragmento').filter(f => f.datos.temas.includes(id))) await ponerTemas(f, destinos(f).filter(x => x !== id)); await guardarFila(T(), { borrado: true }); location.replace('#/creencias'); });
}

/* ---- Ficha de una entrada: carta al futuro, memoria o revisión del mes ---- */
/* Revisión del mes. Cada aspecto se puntúa de 0 a 10 y, como en toda escala, cada número dice qué significa */
const ASPECTOS = [
  ['fisica', 'Salud física', 'Enfermo o lesionado casi todo el mes', 'En plena forma', 'Enfermo o lesionado todo el mes; no pude hacer vida normal|Dolor o enfermedad la mayor parte del mes|Varias semanas mal|Una semana mala, o una molestia que no se iba|Me encontré flojo a menudo|Normal: ni bien ni mal|Bien, con alguna molestia pequeña|Bien, y me moví algo|Bien, y me moví casi todas las semanas|Muy bien: fuerte y descansado|En plena forma todo el mes; ni una molestia'],
  ['mental', 'Salud mental', 'Sin poder con el día a día', 'En paz conmigo', 'No podía con el día a día|Muy mal casi todos los días|Mal más de la mitad del mes|Muchos días bajos o con la cabeza dando vueltas|Más días malos que buenos|Mitad y mitad|Algo más de días buenos|Bien, con baches que se pasaron|Bien casi todo el mes; los baches duraron poco|Muy bien: tranquilo y con ganas|En paz conmigo todo el mes'],
  ['social', 'Vida social', 'Aislado', 'Rodeado de los míos', 'No vi a nadie por gusto|Una vez, y sin ganas|Muy poco; eché de menos a la gente|Poco: casi solo lo obligado|Algún plan, menos de los que quería|Normal: algún plan cada semana|Varios planes, y propuse alguno|Bien: me sentí a gusto con casi todos|Muy bien: planes, y conversaciones de verdad|Muy querido; estreché lazos|De los meses que más acompañado me he sentido'],
  ['estudios', 'Estudios', 'Abandonados', 'Al día y con ganas', 'Los dejé del todo|Casi no fui ni abrí un libro|Muy atrasado|Atrasado, y me pesaba|Fui tirando, sin ponerme al día|Lo justo|Casi al día|Al día en lo importante|Al día, y me interesó|Muy bien: por delante de lo previsto|De los meses que más he aprendido'],
  ['trabajo', 'Trabajo', 'Parado o quemado', 'Avanza y me llena', 'Parado, o quemado del todo|Casi nada, y a disgusto|Mucho esfuerzo sin ningún resultado, y desanimado|Poco avance; me costaba ponerme|Algún avance pequeño|Normal: cumplí|Avancé, aunque menos de lo que quería|Avancé en lo importante|Buen mes: se vieron resultados|Muy buen mes; disfruté haciéndolo|El mejor en mucho tiempo'],
  ['familia', 'Familia', 'Enfrentados', 'Muy cerca', 'Enfrentados o sin hablarnos|Discusiones casi a diario|Tensión la mayor parte del mes|Bastante distancia o malas contestaciones|Correcto, pero lejos|Normal|Bien, con algún roce|Bien: ratos buenos juntos|Cerca: hablamos de verdad alguna vez|Muy cerca; fui paciente y cariñoso|De los meses que mejor hemos estado'],
  ['libre', 'Tiempo libre', 'Ninguno', 'De sobra, y bien usado', 'Ni un rato para mí|Algún rato suelto, y se me fue en el móvil|Muy poco|Poco, y casi nada de lo que me gusta|Algo, menos de lo que necesitaba|Lo justo|Suficiente la mayoría de las semanas|Bien: hice cosas que me gustan cada semana|Muy bien: monte, deporte o aficiones a menudo|Mucho, y bien aprovechado|El mes en el que más he disfrutado mi tiempo'],
  ['dinero', 'Dinero', 'Angustiado', 'Tranquilo', 'No llegaba a lo necesario|Me quitaba el sueño|Muy preocupado casi todos los días|Preocupado a menudo; tuve que decir que no a cosas|Justo, contando cada gasto|Justo, pero sin agobio|Bien, si no surge nada|Tranquilo|Tranquilo, y ahorré algo|Muy tranquilo; ahorré lo que quería|No pensé en ello en todo el mes'],
  ['vivir', 'Aprovechar los días', 'Pasaron sin más', 'Exprimidos', 'No recuerdo casi nada del mes|Casi todos los días iguales y vacíos|Muchos días perdidos|Más días perdidos que vividos|Algún día para recordar|Mitad y mitad|Varios días para recordar|Bien: casi cada semana tuvo algo bueno|Muy bien: estuve presente casi siempre|Exprimí casi todos los días|No cambiaría ni un día'],
].map(([id, n, a, b, d]) => ({ id, n, left: a, right: b, anchors: d.split('|') }));
const aspectos = () => [...ASPECTOS, ...(ajustes().aspectos || [])].filter(a => !(ajustes().sinAspecto || []).includes(a.id));
/** Lo que dicen los datos de ese mes, al lado del anterior */
function resumenMes(m) {
  const ant = iso(new Date(+m.slice(0, 4), +m.slice(5) - 2, 1)).slice(0, 7), rs = [...registros()], de = (mm, k) => rs.filter(([f, r]) => f.startsWith(mm) && hay(r[k]) && !isNaN(+r[k])).map(([, r]) => ({ v: +r[k] }));
  const med = NUMS.filter(x => !oculto('medida', x.k) && de(m, x.k).length).map(x => { const a = de(m, x.k), b = de(ant, x.k); return `<div>${esc(nombreMed(x.k))}<b>${dec(mediaDe(a))}${uni(x)}</b><small>${diasTxt(a.length)}${b.length ? `; antes, ${dec(mediaDe(b))}` : ''}</small></div>`; }).join('');
  const c = new Map(); for (const [f, r] of rs) if (f.startsWith(m)) for (const w of lasPalabras(r.siento)) c.set(w, (c.get(w) || 0) + 1);
  const pal = [...c].sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]), res = deTipo('fragmento').filter(f => especialDe(f) && f.datos.resultado && String(f.datos.resuelto).startsWith(m) && entradaDe(f)), ab = pendientes().length;
  return `<p class="peq" style="margin:4px 0 8px">Escribiste ${diasTxt(diasEscritos(m).size)}${diasEscritos(ant).size ? `; el mes anterior, ${diasEscritos(ant).size}` : ''}.${res.length ? ` Cerraste ${res.length} ${res.length === 1 ? 'experimento o compromiso' : 'experimentos y compromisos'}.` : ''}${ab ? ` ${ab === 1 ? 'Queda uno pendiente' : 'Quedan ' + ab + ' pendientes'}.` : ''}</p>${pal.length ? chipsSiento(pal.join(',')) : ''}${med ? `<div class="nums">${med}</div>` : ''}`;
}
function montarFicha(c, fi, { id, fecha, cambia, cerrar }) {
  c.className = fi.forma ? 'ficha' : ''; c.onclick = c.oninput = c.onchange = null;
  if (!fi.forma || fi.forma === 'retrato') { const ant = fi.forma && vivas().find(e => forma(e) === 'retrato' && e.id !== id); c.innerHTML = fi.forma ? `<p class="ft">${im('retrato', 'p')}Fotografía</p>${ant ? '<p class="peq">Escríbela sin mirar la anterior. Luego podrás ponerlas juntas en «Cartas y memorias».</p>' : ''}` : ''; return; }
  if (fi.forma === 'memoria') {
    c.innerHTML = `<p class="ft">${im('memoria', 'p')}Memoria</p><div class="fila"><div style="flex:2"><label for="fe">¿De cuándo es?</label><input id="fe" placeholder="Verano de 4.º de la ESO" autocomplete="off" value="${esc(fi.epoca)}"></div><div><label for="fa">Año</label><input id="fa" type="number" inputmode="numeric" min="1900" max="${new Date().getFullYear()}" value="${esc(fi.anio)}"></div></div>`;
    c.oninput = () => { fi.epoca = $('#fe').value; fi.anio = $('#fa').value; }; return;
  }
  if (fi.forma === 'carta') {
    const h = iso(new Date()); if (!fi.abre) fi.abre = (+h.slice(0, 4) + 1) + h.slice(4).replace('-02-29', '-02-28');
    c.innerHTML = `<p class="ft">${im('carta', 'p')}Carta al futuro</p><label for="fb">Se abre el</label><div class="fila"><input type="date" id="fb" min="${masDias(h, 1)}" value="${esc(fi.abre)}"><button type="button" class="prim" id="fc" style="flex:none">Cerrar la carta</button></div><div class="chips">${[1, 5, 10].map(n => `<button type="button" class="chip" data-an="${n}">${n === 1 ? 'En un año' : 'En ' + n + ' años'}</button>`).join('')}</div><p class="peq">Cuando la cierres no podrás leerla hasta ese día. No saldrá al buscar ni al compartir.</p>`;
    c.oninput = () => { fi.abre = $('#fb').value; };
    c.onclick = ev => { const a = ev.target.closest('[data-an]'); if (a) { fi.abre = (+h.slice(0, 4) + +a.dataset.an) + h.slice(4).replace('-02-29', '-02-28'); $('#fb').value = fi.abre; } if (ev.target.closest('#fc')) { if (!(fi.abre > h)) { aviso('Elige una fecha que aún no haya llegado'); return; } const b = $('#fc'); if (!b.dataset.s) { b.dataset.s = 1; b.textContent = '¿Cerrarla ya?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.s; b.textContent = 'Cerrar la carta'; } }, 4000); return; } cerrar(); } };
    return;
  }
  const n = () => Object.keys(fi.aspectos).length;
  c.innerHTML = `<div class="fila"><p class="ft" style="flex:2">${im('mes', 'p')}Revisión del mes</p><input type="month" id="fm" aria-label="Mes" value="${esc(fi.mes)}" max="${iso(new Date()).slice(0, 7)}"></div><div id="fr">${resumenMes(fi.mes)}</div>
    <details class="asp"${n() < aspectos().length ? ' open' : ''}><summary>Cómo está cada cosa <span id="fn"></span></summary><p class="peq">Contesta lo que quieras. Al marcar un número verás lo que pusiste el mes anterior.</p>${aspectos().map(a => `<div class="med" data-as="${esc(a.id)}"><div class="cab"><span>${esc(a.n)}</span></div>${pasosHTML(fi.aspectos[a.id]?.v ?? '', a.n, x => notaDe(a, x))}${polosHTML(...polosDe(a))}<div class="def" aria-live="polite"></div><p class="peq prev"></p></div>`).join('')}<button type="button" id="fas" class="peq">Cambiar los aspectos</button></details>`;
  const pinta = (box, nuevo) => {
    const a = aspectos().find(x => x.id === box.dataset.as), v = fi.aspectos[a.id]?.v, pre = vivas().filter(e => forma(e) === 'mes' && e.id !== id && e.datos.mes < fi.mes && e.datos.aspectos?.[a.id]).sort((x, y) => y.datos.mes.localeCompare(x.datos.mes))[0];
    $$('[data-v]', box).forEach(b => b.setAttribute('aria-pressed', hay(v) && b.dataset.v === String(v))); ponDef($('.def', box), hay(v) ? notaDe(a, +v) : '', v, nuevo);
    $('.prev', box).textContent = hay(v) && pre ? `En ${mesTxt(pre.datos.mes)}: ${pre.datos.aspectos[a.id].v}. ${pre.datos.aspectos[a.id].nota}` : ''; $('#fn').textContent = n() ? `${n()} de ${aspectos().length}` : '';
  };
  $$('[data-as]', c).forEach(b => pinta(b));
  c.onclick = ev => { const b = ev.target.closest('[data-as] [data-v]'); if (b) { const box = b.closest('[data-as]'), a = aspectos().find(x => x.id === box.dataset.as), v = b.dataset.v; if (String(fi.aspectos[a.id]?.v) === v) delete fi.aspectos[a.id]; else fi.aspectos[a.id] = { n: a.n, v: +v, nota: notaDe(a, +v) }; pinta(box, true); } if (ev.target.closest('#fas')) editarAspectos(() => montarFicha(c, fi, { id, fecha, cambia, cerrar })); };
  c.onchange = ev => { if (ev.target.id === 'fm' && ev.target.value) { fi.mes = ev.target.value; $('#fr').innerHTML = resumenMes(fi.mes); $$('[data-as]', c).forEach(b => pinta(b)); cambia(); } };
}
function editarAspectos(fin) {
  const fuera = new Set(ajustes().sinAspecto || []), mios = [...(ajustes().aspectos || [])];
  panel('Aspectos de tu vida', `<div class="chips" id="asl"></div><label for="asn">Añadir otro</label><div class="fila"><input id="asn" autocomplete="off" placeholder="Fe, pareja, scouts…"><button type="button" id="asa" style="flex:none">Añadir</button></div><button type="button" class="prim" id="aso">Listo</button>`, (d, cerrar) => {
    const pin = () => { $('#asl', d).innerHTML = [...ASPECTOS, ...mios].map(a => `<button type="button" class="chip" data-k="${esc(a.id)}" aria-pressed="${!fuera.has(a.id)}">${esc(a.n)}</button>`).join(''); }; pin();
    const mas = () => { const n = $('#asn', d).value.trim(); if (!n) return; mios.push({ id: rid(), n, left: 'Muy mal', right: 'Muy bien', anchors: ['Muy mal todo el mes', 'Muy mal casi siempre', 'Mal la mayor parte del mes', 'Más bien mal', 'Un poco peor de lo normal', 'Normal', 'Un poco mejor de lo normal', 'Bien', 'Bien casi siempre', 'Muy bien', 'De los mejores meses que recuerdo'] }); $('#asn', d).value = ''; pin(); };
    $('#asa', d).onclick = mas; $('#asl', d).onclick = ev => { const b = ev.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; fuera.has(k) ? fuera.delete(k) : fuera.add(k); pin(); };
    $('#aso', d).onclick = async () => { mas(); cerrar(); await guardarAjustes({ sinAspecto: [...fuera], aspectos: mios }); fin(); };
  });
}

/* ---- Cartas, memorias y fotografías ---- */
function vMomentos() {
  const l = ordenadas().filter(e => forma(e)), de = f => l.filter(e => forma(e) === f), fila = (e, t, st) => `<a class="mom" href="#/entrada/${esc(e.id)}"><b>${esc(t)}</b><small>${esc(st)}</small></a>`;
  const anio = e => +e.datos.anio || +(String(e.datos.epoca || '').match(/(19|20)\d\d/) || [])[0] || 0, re = de('retrato');
  const sec = (f, vacio, h, extra = '') => `<section class="card"><div class="mc">${im(f)}<h3>${{ carta: 'Cartas al futuro', memoria: 'Memorias', retrato: 'Fotografías', mes: 'Revisiones del mes' }[f]}</h3><button data-nf="${f}">Escribir</button></div>${h || `<p class="mute peq">${vacio}</p>`}${extra}</section>`;
  poner('Cartas y memorias', sec('carta', 'Escríbele a quien serás. Se cierra hasta el día que elijas.', de('carta').sort((a, b) => String(a.datos.abre).localeCompare(String(b.datos.abre))).map(e => fila(e, cerrada(e) ? 'Se abre el ' + corta(e.datos.abre) : e.datos.cerrada ? 'Abierta' : 'Sin cerrar', 'Escrita el ' + corta(e.fecha))).join(''))
    + sec('memoria', 'Lo que viviste antes de tener este diario. Se ordenan por el año en que pasó.', de('memoria').sort((a, b) => anio(a) - anio(b)).map(e => fila(e, e.datos.epoca || (anio(e) ? String(anio(e)) : 'Sin fecha'), nPal(palabrasDe(e)) + ', escrita el ' + corta(e.fecha))).join(''))
    + sec('retrato', 'Cómo es tu vida ahora mismo. Con una o dos al año verás cuánto cambia.', re.map(e => fila(e, corta(e.fecha), nPal(palabrasDe(e)))).join(''), re.length > 1 ? '<button id="junt" style="width:100%;margin-top:10px">Leer dos juntas</button>' : '')
    + sec('mes', 'Un repaso de cada aspecto de tu vida al empezar el mes.', de('mes').sort((a, b) => b.datos.mes.localeCompare(a.datos.mes)).map(e => fila(e, mesTxt(e.datos.mes), Object.values(e.datos.aspectos || {}).map(a => a.n + ' ' + a.v).join(', '))).join('')), { atras: true });
  $$('[data-nf]').forEach(b => b.onclick = () => { formaPedida = b.dataset.nf; location.hash = '#/escribir?tipo=normal'; });
  $('#junt') && ($('#junt').onclick = () => { const o = x => re.map((e, i) => `<option value="${esc(e.id)}"${i === x ? ' selected' : ''}>${corta(e.fecha)}</option>`).join(''); panel('Dos fotografías', `<div class="dosf"><div><select id="f1" aria-label="Antigua">${o(re.length - 1)}</select><p class="texto"></p></div><div><select id="f2" aria-label="Reciente">${o(0)}</select><p class="texto"></p></div></div>`, d => { const p = () => $$('.dosf>div', d).forEach(c => { $('.texto', c).textContent = textoDe(S.entradas.get($('select', c).value)); }); p(); d.onchange = p; }); });
}

/* ---- Vocabulario ----
   Fila "palabra": datos.c (concepto de conceptos.js) o datos.t/d/no (propia); texto = lo que ha escrito él; fase, prox y repasos para el repaso espaciado */
const PASOS_R = [3, 7, 14, 28, 60];
const palabrasMias = () => deTipo('palabra');
const concepto = p => { const c = CONCEPTOS.find(x => x[0] === p.datos.c); return c ? { t: c[2], g: c[1], d: c[3], no: c[4], ej: c[5], s: c[6] } : { t: p.datos.t, g: 'Mías', d: p.datos.d, no: p.datos.no, ej: '', s: '' }; };
const repasos = () => { const h = diaDiario(); return palabrasMias().filter(p => p.datos.prox && p.datos.prox <= h).sort((a, b) => a.datos.prox.localeCompare(b.datos.prox)); };
const SOLIDEZ = { i: 'Tiene investigación detrás', t: 'Viene de la clínica; se ha investigado menos', p: 'Es de uso popular' };
const fichaHTML = k => `<p>${esc(k.d)}</p>${k.no ? `<p><b>No es lo mismo.</b> ${esc(k.no)}</p>` : ''}${k.ej ? `<p><b>Por ejemplo.</b> ${esc(k.ej)}</p>` : ''}${k.s ? `<p class="mute peq">${SOLIDEZ[k.s]}.</p>` : ''}`;
function vVocabulario() {
  const mias = palabrasMias(), rep = repasos(), hoy = diaDiario(), usadas = new Set(mias.map(p => p.datos.c)), semana = mias.filter(p => diasEntre(p.fecha, hoy) < 7).length, libres = CONCEPTOS.filter(c => !usadas.has(c[0]));
  // La palabra del día no cambia al volver a entrar
  const n = [...hoy].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7), sig = (ajustes().cola || []).map(id => libres.find(c => c[0] === id)).find(Boolean), nueva = sig || (libres.length ? libres[n % libres.length] : null);
  poner('Vocabulario', `<div id="vt"></div><button class="guia" id="vp">${im('aprendi')}<span><b>Encontrar la palabra</b><small>De «mal» o «raro» a algo más preciso</small></span></button>
    ${mias.length ? `<h2>Mis palabras</h2><div class="guias">${mias.slice().sort((a, b) => concepto(a).t.localeCompare(concepto(b).t, 'es')).map(p => `<a class="mom" href="#/vocabulario/${esc(p.id)}"><b>${esc(concepto(p).t)}</b><small>${p.datos.aprendida ? 'Aprendida' : p.datos.prox <= hoy ? 'Toca repasarla' : 'Repaso el ' + corta(p.datos.prox)}</small></a>`).join('')}</div>` : ''}
    <h2>Todas</h2><input type="search" id="vb" placeholder="Buscar un concepto" aria-label="Buscar un concepto"><div id="vl"></div><button class="nuevo" id="vm" style="margin-top:14px">＋ Añadir una palabra mía</button>`, { atras: true });
  const caja = $('#vt');
  if (rep.length) repasar(caja, rep[0], rep.length);
  else if (semana >= 4) caja.innerHTML = `<div class="card"><h3>Por esta semana, suficiente</h3><p class="mute">Llevas ${semana} palabras nuevas en siete días. Con más se mezclan. Puedes mirar las que quieras aquí debajo.</p></div>`;
  else if (nueva) { const k = { t: nueva[2], d: nueva[3], no: nueva[4], ej: nueva[5], s: nueva[6] }; caja.innerHTML = `<div class="card voc"><p class="mute peq">Palabra de hoy</p><h2>${esc(k.t)}</h2>${fichaHTML(k)}<a class="boton" href="#/vocabulario/${nueva[0]}">Hacerla mía</a></div>`; }
  $('#vp').onclick = encontrarPalabra;
  const lista = q => { const G = new Map(); for (const c of CONCEPTOS) if (!q || norm(c[2] + ' ' + c[3]).includes(q)) (G.get(c[1]) || G.set(c[1], []).get(c[1])).push(c); $('#vl').innerHTML = [...G].map(([g, l]) => `<p class="gt">${g}</p><div class="chips">${l.map(c => { const m = mias.find(p => p.datos.c === c[0]); return `<a class="chip${m ? ' on' : ''}" href="#/vocabulario/${m ? esc(m.id) : c[0]}">${esc(c[2])}</a>`; }).join('')}</div>`).join('') || '<p class="vacio">Ninguno con esa palabra. Puedes añadirla tú.</p>'; };
  lista(''); $('#vb').oninput = ev => lista(norm(ev.target.value.trim()));
  $('#vm').onclick = () => panel('Una palabra mía', `<label for="wt">Palabra</label><input id="wt" autocomplete="off"><label for="wd">Qué es, con tus palabras</label><textarea id="wd" rows="3"></textarea><label for="wn">Con qué no confundirla (opcional)</label><textarea id="wn" rows="2"></textarea><button type="button" class="prim" id="ws">Guardar</button>`, (d, cerrar) => { $('#ws', d).onclick = () => { const t = $('#wt', d).value.trim(), de = $('#wd', d).value.trim(); if (!t || !de) { aviso(t ? 'Escribe qué es' : 'Escribe la palabra'); return; } cerrar(); guardarYa(nuevaFila('palabra', hoy, { t, d: de, no: $('#wn', d).value.trim(), fase: 0, prox: masDias(hoy, PASOS_R[0]), repasos: [] })); vVocabulario(); }; });
}
/** Repaso: primero lo explica él sin mirar, después lo compara */
function repasar(caja, p, quedan) {
  const k = concepto(p), hoy = diaDiario();
  caja.innerHTML = `<div class="card voc"><p class="mute peq">Repaso${quedan > 1 ? `, quedan ${quedan}` : ''}</p><h2>${esc(k.t)}</h2><label for="rx">Explícala sin mirar, como se la contarías a un amigo</label><textarea id="rx" rows="4"></textarea><button class="prim" id="rv" style="width:100%;margin-top:10px">Comprobar</button><div id="rr"></div></div>`;
  $('#rv').onclick = () => {
    $('#rv').hidden = true; $('#rr').innerHTML = `<div class="sol">${fichaHTML(k)}${p.texto ? '<p><b>Lo que escribiste.</b> <span class="texto" id="rm"></span></p>' : ''}</div><p class="gt">¿La sabías?</p><div class="fila tres">${[['si', 'Sí: la expliqué bien'], ['parte', 'A medias: me faltó algo'], ['no', 'No me acordaba']].map(([v, n]) => `<button data-r="${v}">${n}</button>`).join('')}</div>`;
    if ($('#rm')) $('#rm').textContent = p.texto;
    $('#rr').onclick = ev => { const b = ev.target.closest('[data-r]'); if (!b) return; const r = b.dataset.r, d = p.datos, rs = [...(d.repasos || []), { f: hoy, r, x: $('#rx').value }];
      const fase = r === 'si' ? Math.min((d.fase || 0) + 1, PASOS_R.length - 1) : r === 'parte' ? d.fase || 0 : 0, si = rs.filter(x => x.r === 'si'), ap = si.length > 1 && r === 'si' && diasEntre(si[0].f, hoy) >= 14;
      guardarYa({ ...p, datos: { ...d, fase, prox: ap && fase === PASOS_R.length - 1 ? '' : masDias(hoy, r === 'no' ? 2 : PASOS_R[fase]), repasos: rs, aprendida: d.aprendida || (ap ? hoy : '') } }); aviso(ap && !d.aprendida ? 'Aprendida' : 'Hecho'); if ($('#vt')) vVocabulario(); };
  };
}
function vConcepto(id) {
  const p = S.entradas.get(id), mia = p && p.tipo === 'palabra' && !p.borrado ? p : palabrasMias().find(x => x.datos.c === id), c = CONCEPTOS.find(x => x[0] === (mia ? mia.datos.c : id));
  if (!mia && !c) { location.replace('#/vocabulario'); return; }
  const k = mia ? concepto(mia) : concepto({ datos: { c: id } }), hoy = diaDiario(), rs = mia?.datos.repasos || [];
  poner(k.t, `<div class="card voc"><h2>${esc(k.t)}</h2>${fichaHTML(k)}</div><div class="card"><label for="cx" style="margin-top:0">Un ejemplo tuyo, o cómo lo dirías tú</label><textarea id="cx" rows="4"></textarea>${mia ? '' : `<button class="prim" id="cg" style="width:100%;margin-top:10px">Hacerla mía y repasarla en ${PASOS_R[0]} días</button>`}</div>
    ${rs.length ? `<div class="card"><h3>Repasos</h3>${rs.slice().reverse().map(() => '<div class="linea"><small class="mute"></small><p class="texto"></p></div>').join('')}</div>` : ''}${mia ? `<p class="mute peq">${mia.datos.aprendida ? 'Aprendida el ' + corta(mia.datos.aprendida) + '.' : ''} ${mia.datos.prox ? 'Próximo repaso: ' + corta(mia.datos.prox) + '.' : ''}</p><button id="cq" class="peligro">Quitar de mis palabras</button>` : ''}`, { atras: true });
  $('#cx').value = mia?.texto || '';
  rs.slice().reverse().forEach((r, i) => { const l = $$('.linea')[i]; $('small', l).textContent = corta(r.f) + ': ' + { si: 'la sabía', parte: 'a medias', no: 'no me acordaba' }[r.r]; $('p', l).textContent = r.x || ''; });
  if (mia) { alSalir = () => { const t = $('#cx')?.value; if (t !== undefined && t !== mia.texto) guardarYa({ ...S.entradas.get(mia.id), texto: t, ...(mia.sync ? { _textoNuevo: true } : {}) }); }; seguro($('#cq'), async () => { alSalir = null; await guardarFila(S.entradas.get(mia.id), { borrado: true }); location.replace('#/vocabulario'); }); }
  else $('#cg').onclick = () => { guardarYa({ ...nuevaFila('palabra', hoy, { c: id, fase: 0, prox: masDias(hoy, PASOS_R[0]), repasos: [] }, $('#cx').value), id: 'palabra-' + id }); aviso('Guardada. Repaso el ' + corta(masDias(hoy, PASOS_R[0]))); history.back(); };
}
/** De una palabra vaga a varias precisas. Al elegir una, va al registro de hoy */
function encontrarPalabra() {
  panel('Encontrar la palabra', `<p class="mute peq" style="margin:0">¿Cómo dirías que estás, sin pensarlo mucho?</p><div class="chips" id="ev">${Object.keys(VAGAS).map(v => `<button type="button" class="chip" data-v="${v}" aria-pressed="false">${v}</button>`).join('')}</div><div class="guias" id="el"></div>`, (d, cerrar) => {
    d.addEventListener('click', async ev => {
      const v = ev.target.closest('[data-v]'), w = ev.target.closest('[data-w]');
      if (v) { $$('#ev [data-v]', d).forEach(b => b.setAttribute('aria-pressed', b === v)); $('#el', d).innerHTML = VAGAS[v.dataset.v].map(x => `<button type="button" class="guia pal" data-w="${x}"><span><b>${x[0].toUpperCase() + x.slice(1)}</b><small>${esc(SENTIR[x])}</small></span></button>`).join('') + '<p class="mute peq">Toca la que encaje. Se apunta en lo que has sentido hoy; tu texto no cambia.</p>'; }
      if (w) { const h = diaDiario(), l = lasPalabras(regDia(h).siento), x = w.dataset.w; if (!l.includes(x)) { if (!grupoDe(x) && !(ajustes().palabras || []).includes(x)) await guardarAjustes({ palabras: [...(ajustes().palabras || []), x] }); await guardarDia(h, { siento: [...l, x].join(', ') }); } cerrar(); aviso('Apuntado: ' + x); }
    });
  });
}

/* ---- Privado ---- */
function vPrivado() {
  if (V.discreto) { poner('Privado', '<div class="card"><b>El modo discreto está puesto</b><p class="mute">Lo privado no se ve en ninguna pantalla.</p><button class="prim" id="pd" style="width:100%">Volver a verlo todo</button></div>', { atras: true }); $('#pd').onclick = () => { guardarV({ discreto: false }); regMemo = fragMemo = null; vPrivado(); }; return; }
  const G = [['tema', 'Temas', 'Los trozos marcados se quitan de tus entradas al compartir', temas().map(t => [t.id, t.datos.nombre])], ['lista', 'Listas', 'Los párrafos marcados en ellas también se quitan de tus entradas al compartir', listas().map(t => [t.id, t.datos.nombre])], ['suceso', 'Sucesos', '', sucesos().map(t => [t.id, t.datos.nombre])], ['etiqueta', 'Etiquetas', 'La entrada entera deja de salir', etiquetasUsadas().map(t => [t, t])], ['medida', 'Datos del día', '', MEDIDAS.filter(m => medidaActiva(m) || [...registros().values()].some(r => hay(r[m.k]))).map(m => [m.k, m.n.replace(/ \(.*/, '')])], ['cuest', 'Cuestionarios', '', cuests().map(c => [c.id, c.nombre])]].filter(g => g[3].length);
  poner('Privado', `<p class="mute" style="margin-top:0">Toca lo que no quieras que vea nadie más. No saldrá en Compartir. Tus entradas no cambian y el proyecto Diario de Claude sigue leyéndolo todo.</p>
    ${G.map(([k, t, d, l]) => `<div class="card"><h3>${t}</h3>${d ? `<p class="mute peq" style="margin:0 0 4px">${d}</p>` : ''}<div class="chips">${l.map(([id, n]) => `<button class="chip" data-k="${esc(k + ':' + id)}" aria-pressed="${esPriv(k, id)}">${esc(n)}</button>`).join('')}</div></div>`).join('')}
    <div class="card"><label class="op" style="margin-top:0"><span>Señalar con […] dónde falta algo al compartir</span><input type="checkbox" id="pm"${ajustes().sinMarca ? '' : ' checked'}></label></div>
    <div class="card"><b>Modo discreto</b><p class="mute peq">Para dejarle el móvil a alguien: lo privado desaparece también de la app hasta que lo quites. No es una contraseña.</p><button id="pd" style="width:100%">Poner el modo discreto</button></div>`, { atras: true });
  vista().onclick = async ev => { const b = ev.target.closest('#vista [data-k]'); if (!b || !$('#pm')) return; const k = b.dataset.k, l = ajustes().privado || [], si = !l.includes(k); b.setAttribute('aria-pressed', si); await guardarAjustes({ privado: si ? [...l, k] : l.filter(x => x !== k) }); };
  $('#pm').onchange = ev => guardarAjustes({ sinMarca: !ev.target.checked });
  $('#pd').onclick = () => { if (!(ajustes().privado || []).length) { aviso('Marca antes algo como privado'); return; } guardarV({ discreto: true }); regMemo = fragMemo = null; vPrivado(); };
}

/* ---- Unir etiquetas ----
   Propone juntar las que solo se distinguen por la fecha. Solo cambia la columna de etiquetas, nunca el texto ni la fecha de edición.
   Lo que había queda en datos.etqAntes {nombre: [las de antes]} (en las notas, en ajustes().etqNotas) para poder deshacerlo. */
const RE_MES = new RegExp('(?<!\\p{L})(' + [...MESES, 'verano', 'otoño', 'invierno', 'primavera'].join('|') + ')(?!\\p{L})', 'giu');
function sinFecha(t) {
  let s = String(t).replace(/(?<!\d)\d{1,2}[\/.-]\d{1,2}([\/.-]\d{2,4})?(?!\d)/g, ' ').replace(/(?<!\d)(19|20)\d\d([\/–-]\d{2,4})?(?!\d)/g, ' ').replace(/(?<=[\p{L}\s])['’]?\d\d$/u, ' ');
  if (s.search(RE_MES) >= 0) s = s.replace(RE_MES, ' ').replace(/(?<![\p{L}\d])\d{1,2}(?![\p{L}\d])/gu, ' ');
  if (s === String(t)) return s.trim();
  s = s.replace(/[\s_()#,;:\/–-]+/g, ' ').trim();
  for (let a; a !== s;) { a = s; s = s.replace(/(^|\s)(de|del|en|y|a|al)$/i, '').trim(); }
  return s || String(t).trim();
}
function propuestasEtq(cuantas) {
  const g = new Map();
  for (const t of cuantas.keys()) { const b = sinFecha(t), k = norm(b); (g.get(k) || g.set(k, []).get(k)).push([t, b]); }
  return [...g.values()].filter(l => l.length > 1 || l[0][0] !== l[0][1]).map(l => { l.sort((a, b) => cuantas.get(b[0]) - cuantas.get(a[0])); return { nombre: (l.find(([t, b]) => t === b) || l[0])[1], de: l.map(x => x[0]), si: l.length > 1 }; }).sort((a, b) => b.de.length - a.de.length || a.nombre.localeCompare(b.nombre, 'es'));
}
const filasEtq = () => [...[...S.entradas.values()].filter(e => !e.borrado).map(o => ['entradas', o]), ...[...S.notas.values()].filter(n => !n.borrado).map(o => ['notas', o])].filter(([, o]) => (o.etiquetas || []).length);
async function cambiarEtq(cambios) { // [[tabla, fila nueva]]
  for (const [t, o] of cambios) { S[t].set(o.id, o); await idbPut(t, o); await aCola(t, o.id); }
  S.cola = (await idbAll('cola')).length; pintarEstado(); sincronizar();
}
async function unirEtiquetas(uniones) {
  const m = new Map(), notas = structuredClone(ajustes().etqNotas || {}), priv = new Set(ajustes().privado || []); let hayN = false;
  for (const u of uniones) for (const t of u.de) m.set(t, u.nombre);
  const cambios = [];
  for (const [t, o] of filasEtq()) {
    if (!o.etiquetas.some(x => m.has(x) && m.get(x) !== x)) continue;
    const n = structuredClone(o), antes = t === 'notas' ? (notas[o.id] ||= {}) : { ...(o.datos?.etqAntes || {}) };
    for (const nom of new Set(o.etiquetas.filter(x => m.has(x)).map(x => m.get(x)))) { const l = o.etiquetas.filter(x => m.get(x) === nom); antes[nom] = antes[nom] ? [...new Set([...antes[nom], ...l.filter(x => x !== nom)])] : l; }
    n.etiquetas = [...new Set(o.etiquetas.map(x => m.get(x) ?? x))];
    if (t === 'notas') hayN = true; else n.datos = { ...n.datos, etqAntes: antes };
    cambios.push([t, n]);
  }
  // Si alguna de las que se unen era privada, la nueva también
  const np = uniones.filter(u => u.de.some(t => priv.has('etiqueta:' + t)) && !priv.has('etiqueta:' + u.nombre)).map(u => 'etiqueta:' + u.nombre);
  if (hayN || np.length) await guardarAjustes({ ...(hayN ? { etqNotas: notas } : {}), ...(np.length ? { privado: [...priv, ...np] } : {}) });
  await cambiarEtq(cambios); return cambios.length;
}
const antesDe = (t, o) => (t === 'notas' ? ajustes().etqNotas?.[o.id] : o.datos?.etqAntes) || {};
async function separarEtiqueta(nombre) {
  const cambios = [], notas = structuredClone(ajustes().etqNotas || {}); let hayN = false;
  for (const [t, o] of filasEtq()) {
    const l = antesDe(t, o)[nombre]; if (!l || !o.etiquetas.includes(nombre)) continue;
    const n = structuredClone(o); n.etiquetas = [...new Set(o.etiquetas.flatMap(x => x === nombre ? l : [x]))];
    if (t === 'notas') { hayN = true; delete notas[o.id][nombre]; } else { n.datos.etqAntes = { ...n.datos.etqAntes }; delete n.datos.etqAntes[nombre]; }
    cambios.push([t, n]);
  }
  if (hayN) await guardarAjustes({ etqNotas: notas });
  await cambiarEtq(cambios); return cambios.length;
}
function vEtiquetas() {
  if (V.discreto) { poner('Unir etiquetas', '<p class="vacio">Sal antes del modo discreto, en Privado.</p>', { atras: true }); return; }
  const cuantas = new Map(), hechas = new Map(); for (const [t, o] of filasEtq()) { for (const x of o.etiquetas) cuantas.set(x, (cuantas.get(x) || 0) + 1); for (const [n, l] of Object.entries(antesDe(t, o))) if (o.etiquetas.includes(n)) for (const x of l) (hechas.get(n) || hechas.set(n, new Set()).get(n)).add(x); }
  const P = propuestasEtq(cuantas).map(p => ({ ...p, fuera: new Set() })), mano = new Set(), una = n => n + (n === 1 ? ' entrada' : ' entradas');
  const chip = (t, on) => `<button type="button" class="chip" data-e="${esc(t)}" aria-pressed="${on}">${esc(t)} <small>${cuantas.get(t)}</small></button>`;
  poner('Unir etiquetas', `<p class="mute" style="margin-top:0">La fecha ya está en cada entrada. Revisa las propuestas: puedes cambiar el nombre, y tocar una etiqueta para dejarla fuera. Tus textos no cambian y se puede deshacer.</p>
    ${P.map((p, i) => `<div class="card" data-p="${i}"><label class="op" style="margin-top:0"><span>Unir como</span><input type="checkbox" data-si${p.si ? ' checked' : ''}></label><input data-n value="${esc(p.nombre)}" autocomplete="off" aria-label="Nombre de la etiqueta"><div class="chips">${p.de.map(t => chip(t, true)).join('')}</div></div>`).join('') || '<p class="vacio">No veo etiquetas repetidas con fechas distintas.</p>'}
    ${P.length ? '<button class="prim" id="eu" style="width:100%"></button>' : ''}
    ${cuantas.size > 1 ? `<details class="card" style="margin-top:14px"><summary>Unir otras a mano</summary><div class="chips" id="em">${[...cuantas.keys()].sort((a, b) => a.localeCompare(b, 'es')).map(t => chip(t, false)).join('')}</div><label for="en">Nombre que se queda</label><input id="en" autocomplete="off"><button id="ej" style="width:100%;margin-top:10px">Unir estas</button></details>` : ''}
    ${hechas.size ? `<h2>Ya unidas</h2>${[...hechas].map(([n, l]) => `<div class="card"><b>${esc(n)}</b><p class="mute peq">Antes: ${[...l].map(esc).join(', ')}</p><button data-sep="${esc(n)}">Deshacer</button></div>`).join('')}` : ''}`, { atras: true });
  const boton = () => { if ($('#eu')) { const n = $$('[data-p] [data-si]:checked').length; $('#eu').textContent = n ? 'Unir lo marcado' : 'Marca alguna'; $('#eu').disabled = !n; } }; boton();
  const hacer = async (us, b) => { b.disabled = true; b.textContent = 'Uniendo…'; try { const n = await unirEtiquetas(us); aviso(n ? 'Hecho: ' + una(n) : 'No había nada que cambiar'); } catch (e) { aviso('No se ha terminado: ' + (e.message || e)); } if ($('#em') || $('#eu')) vEtiquetas(); };
  $$('[data-p]').forEach(c => { const p = P[+c.dataset.p]; $('[data-si]', c).onchange = boton; $('.chips', c).onclick = ev => { const b = ev.target.closest('[data-e]'); if (!b) return; const t = b.dataset.e; p.fuera.has(t) ? p.fuera.delete(t) : p.fuera.add(t); b.setAttribute('aria-pressed', !p.fuera.has(t)); }; });
  $('#eu') && ($('#eu').onclick = () => { const us = $$('[data-p]').filter(c => $('[data-si]', c).checked).map(c => { const p = P[+c.dataset.p]; return { nombre: $('[data-n]', c).value.trim(), de: p.de.filter(t => !p.fuera.has(t)) }; }).filter(u => u.de.length); if (us.some(u => !u.nombre)) { aviso('Falta un nombre'); return; } hacer(us, $('#eu')); });
  $('#em') && ($('#em').onclick = ev => { const b = ev.target.closest('[data-e]'); if (!b) return; const t = b.dataset.e; mano.has(t) ? mano.delete(t) : mano.add(t); b.setAttribute('aria-pressed', mano.has(t)); if (mano.size === 1 && !$('#en').value) $('#en').value = t; });
  $('#ej') && ($('#ej').onclick = () => { const n = $('#en').value.trim(); if (!mano.size || !n) { aviso(n ? 'Elige las etiquetas' : 'Falta el nombre'); return; } hacer([{ nombre: n, de: [...mano] }], $('#ej')); });
  $$('[data-sep]').forEach(b => seguro(b, async () => { const n = await separarEtiqueta(b.dataset.sep); aviso('Deshecho: ' + una(n)); if ($('[data-sep]')) vEtiquetas(); }));
}

/* ---- Ajustes ---- */
async function vAjustes() {
  const n = vivas().length, nn = [...S.notas.values()].filter(x => !x.borrado).length;
  poner('Ajustes', `
    <div class="card"><b>Estado</b><p class="peq" id="est"></p>
      <div class="fila"><button id="sync">Sincronizar ahora</button></div>
      <p class="mute peq">${n} entradas · ${nn} notas en este dispositivo · versión ${VERSION}</p></div>
    <div class="card"><b>Listas y temas</b><p class="mute peq">Salen en el menú y como botones al escribir.</p>
      <div class="fila"><button id="nl">＋ Nueva lista</button><button id="nt">＋ Nuevo tema</button></div>
      <p class="peq" style="margin-bottom:0"><a href="#/listas">Ver todas las listas</a> · <a href="#/temas">Ver todos los temas</a></p></div>
    <div class="card"><b>Etiquetas</b><p class="mute peq">Une las que son lo mismo con fechas distintas.</p><button id="ue" style="width:100%">Unir etiquetas</button></div>
    <div class="card"><b>Aspecto</b>
      ${[['orden', 'Orden de las entradas', Object.entries(ORDENES)], ['tema', 'Tema', [['auto', 'Como el móvil'], ['claro', 'Claro'], ['oscuro', 'Oscuro']]], ['letra', 'Tamaño de letra', [['14', '14 · Pequeña'], ['15', '15'], ['16', '16 · Normal'], ['17', '17'], ['18', '18 · Grande'], ['20', '20'], ['22', '22 · Muy grande']]], ['tipo', 'Tipografía', Object.entries(TIPOGRAFIAS).map(([k, t]) => [k, t[0]])], ['aire', 'Interlineado', [['1.25', 'Compacto'], ['1.4375', 'Normal'], ['1.65', 'Amplio'], ['1.9', 'Muy amplio']]]].map(([k, n, os]) => `<label class="op"><span>${n}</span><select data-vista="${k}">${os.map(([v, t]) => `<option value="${v}"${V[k] === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`).join('')}
      <p class="texto muestra" aria-label="Muestra de la letra">Así se verá el texto de tus entradas al escribir y al leer. 0123456789</p>
      <label class="op"><span>El día termina a las</span><select data-vista="corte">${[0,1,2,3,4,5,6,7,8,9,10].map(h => `<option value="${h}"${+V.corte === h ? ' selected' : ''}>${h}:00</option>`).join('')}</select></label>
      <label class="op"><span>Preguntar cómo estoy al empezar una entrada</span><input type="checkbox" data-vista="preguntas"${V.preguntas ? ' checked' : ''}></label>
      <label class="op"><span>Ver en la portada el tiempo que hace<small>Datos de <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a>. Se le envía tu zona aproximada, nada más</small></span><input type="checkbox" data-vista="tiempo"${V.tiempo ? ' checked' : ''}></label>
      <label class="op"><span>Añadir la ubicación automáticamente</span><input type="checkbox" data-vista="ubic"${V.ubic ? ' checked' : ''}></label></div>
    <div class="card" id="otro"><b>Escribir desde otro aparato</b><p class="mute peq">Vale para el iPad, el iPhone y el ordenador. Quien tenga este enlace puede leer y cambiar tu diario: envíatelo solo a ti y borra el mensaje después.</p>
      <div class="fila">${navigator.share ? '<button id="oe">Enviarme el enlace</button>' : ''}<button id="oc">Copiar el enlace</button></div>
      <details><summary class="peq">Cómo se instala</summary><ol class="preg peq" style="margin-top:8px"><li>iPad o iPhone: abre asierporras.github.io/diario en Safari, toca Compartir y «Añadir a pantalla de inicio».</li><li>Abre la app desde el icono nuevo y pega el enlace donde te lo pide.</li><li>Ordenador: abre el enlace en Chrome o Edge. Se puede instalar desde el icono de la barra de direcciones.</li></ol></details></div>
    <div class="card"><b>Copia de seguridad</b><p class="mute peq">Un archivo con todo: entradas, notas, listas, datos y fotos. ${ajustes().copia ? 'La última es del ' + corta(ajustes().copia) + '.' : 'Todavía no has hecho ninguna.'} Guárdalo fuera del móvil y de tu cuenta de Google. Quien lo tenga puede leer tu diario.</p>
      <div class="fila"><button id="exportar">Descargar copia</button><button id="restaurar">Restaurar</button></div></div>
    <details class="card"><summary><b>Conexión con Google</b></summary>
      <p class="mute peq">Normalmente se configura sola al abrir el enlace de emparejamiento.</p>
      <label for="cu">URL del servidor (Apps Script)</label><input id="cu" value="${esc(cfg.u || '')}">
      <label for="ck">Clave</label><input id="ck" type="password" value="${esc(cfg.k || '')}">
      <div class="fila" style="margin-top:10px"><button id="gcfg">Guardar conexión</button><button id="todo">Volver a descargar todo</button></div></details>`, { atras: true });
  const est = async () => { const c = (await idbAll('cola')).length; $('#est') && ($('#est').textContent = !cfg.u ? 'Sin emparejar con Google.' : (navigator.onLine ? 'Con conexión. ' : 'Sin conexión. ') + (c ? c + ' cambios pendientes de subir.' : 'Todo subido.') + (S.error ? ' Último error: ' + S.error : '') + ''); };
  est();
  $$('[data-vista]').forEach(i => i.onchange = () => { guardarV({ [i.dataset.vista]: i.type === 'checkbox' ? i.checked : i.value }); aplicarVista(); });
  $('#sync').onclick = async () => { await sincronizar(); est(); aviso(S.error ? 'Error: ' + S.error : 'Sincronizado'); };
  const enlace = () => location.origin + location.pathname + '#emparejar=' + btoa(JSON.stringify({ u: cfg.u, k: cfg.k })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  $('#otro').hidden = !cfg.u || V.discreto; $('#oc').onclick = () => copiarTexto(enlace()); $('#oe') && ($('#oe').onclick = () => navigator.share({ text: enlace() }).catch(() => {}));
  $('#gcfg').onclick = () => { cfg.u = $('#cu').value.trim(); cfg.k = $('#ck').value.trim(); guardarCfg(); aviso('Guardado'); sincronizar(); };
  $('#todo').onclick = async () => { await meta('ultimaSync', ''); await sincronizar(); aviso('Descargado'); };
  $('#nl').onclick = nuevaLista; $('#nt').onclick = nuevoTema; $('#ue').onclick = () => location.hash = '#/etiquetas';
  $('#exportar').onclick = ev => descargarCopia(ev.target);
  $('#restaurar').onclick = elegirCopia;
}

/* ---- Copia de seguridad ----
   { diario: 2, exportado, entradas, notas, items, fotos: { id: dataURL } }. Las copias anteriores a la 2.3 no llevan `fotos` y también sirven. */
async function descargarCopia(b) {
  const antes = b.textContent; b.disabled = true;
  try {
    const m = await meta('fotosSubidas') || {}, ent = (await idbAll('entradas')).map(e => ({ ...e, fotos: (e.fotos || []).map(f => m[f] || f) }));
    const ids = [...new Set(ent.filter(e => !e.borrado).flatMap(e => e.fotos))], sin = [], partes = [`{"diario":2,"exportado":${JSON.stringify(new Date().toISOString())},"version":"${VERSION}",\n"entradas":${JSON.stringify(ent)},\n"notas":${JSON.stringify(await idbAll('notas'))},\n"items":${JSON.stringify(await idbAll('items'))},\n"fotos":{`];
    let n = 0;
    for (const [i, id] of ids.entries()) {
      b.textContent = `Foto ${i + 1} de ${ids.length}`; const d = await fotoSrc(id); if (!d) { sin.push(id); continue; }
      partes.push(new Blob([(n++ ? ',' : '') + '\n' + JSON.stringify(id) + ':' + JSON.stringify(d)])); // cada foto sale de la memoria antes de leer la siguiente
    }
    partes.push('}}');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(partes, { type: 'application/json' }));
    a.download = 'diario-copia-' + iso(new Date()) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    if (sin.length) { aviso(`Copia descargada, pero ${sin.length === 1 ? 'falta 1 foto' : 'faltan ' + sin.length + ' fotos'}. Repítela con conexión`); return false; }
    await guardarAjustes({ copia: iso(new Date()) }); aviso('Copia descargada'); return true;
  } catch (e) { aviso('No se pudo hacer la copia: ' + (e.message || e)); return false; }
  finally { b.disabled = false; b.textContent = antes; }
}
const tocaCopia = () => vivas().length > 5 && !(V.copiaLuego > iso(new Date())) && (!ajustes().copia || (new Date() - fechaDe(ajustes().copia)) / 864e5 >= 30);
function pedirCopia() {
  panel('Copia de seguridad', `<p class="mute">Descarga un archivo con todo tu diario, fotos incluidas. Guárdalo fuera del móvil y de tu cuenta de Google, por ejemplo en el ordenador.</p>
    <button class="prim" data-si style="width:100%">Descargar copia</button><button data-no style="width:100%;margin-top:8px">Recordármelo en una semana</button>`, (d, cerrar) => {
    $('[data-si]', d).onclick = async ev => { if (await descargarCopia(ev.target)) { cerrar(); $('#copiames')?.remove(); } };
    $('[data-no]', d).onclick = () => { guardarV({ copiaLuego: iso(new Date(Date.now() + 7 * 864e5)) }); cerrar(); $('#copiames')?.remove(); };
  });
}
function elegirCopia() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.id = 'archivoCopia'; i.hidden = true; document.body.appendChild(i);
  i.oncancel = () => i.remove();
  i.onchange = async () => {
    const f = i.files[0]; i.remove(); if (!f) return; let j;
    try { j = JSON.parse(await f.text()); if (!['entradas', 'notas', 'items'].every(t => Array.isArray(j[t]) && j[t].every(x => x && typeof x.id === 'string' && x.id))) throw 0; } catch { aviso('Ese archivo no es una copia del diario'); return; }
    if (cfg.u && navigator.onLine) { aviso('Comparando…'); await sincronizar(); }
    verCopia(j, new Map((await idbAll('items')).filter(x => x.borrado).map(x => [x.id, x])));
  };
  i.click();
}
/** Restaurar solo añade. Lo que ya está aquí no se cambia ni se borra nunca */
function verCopia(j, itBorr) {
  const actual = (t, id) => S[t].get(id) || (t === 'items' ? itBorr.get(id) : undefined);
  const faltan = [], borradas = [], otras = [], T = ['entradas', 'notas', 'items'];
  for (const t of T) for (const f of j[t]) {
    if (f.borrado) continue; const o = actual(t, f.id);
    if (!o) faltan.push([t, f]); else if (o.borrado) borradas.push([t, f]);
    else if (t !== 'items' && f.texto && n1(f.texto) !== n1(o.texto) && (t === 'notas' || TIPOS[f.tipo]) && ![...S[t].values()].some(x => x.id !== f.id && !x.borrado && n1(x.texto) === n1(f.texto) && x.fecha === f.fecha)) otras.push([t, f]);
  }
  const nE = l => l.filter(([t, f]) => t === 'entradas' && TIPOS[f.tipo]).length, nN = l => l.filter(([t]) => t === 'notas').length;
  const di = l => { const e = nE(l), n = nN(l), r = l.length - e - n; return [e && `${e} ${e === 1 ? 'entrada' : 'entradas'}`, n && `${n} ${n === 1 ? 'nota' : 'notas'}`, r && `${r} ${r === 1 ? 'dato más' : 'temas, listas y otros datos'}`].filter(Boolean).join(', '); };
  $('#aviso').classList.remove('si');
  const nf = Object.keys(j.fotos || {}).length, todo = T.flatMap(t => j[t].filter(f => !f.borrado).map(f => [t, f]));
  panel('Restaurar una copia', `<p class="mute">${j.exportado ? 'Copia del ' + corta(iso(new Date(j.exportado))) + '. ' : ''}Lleva ${di(todo) || 'cero entradas'}${nf ? ` y ${nf} ${nf === 1 ? 'foto' : 'fotos'}` : ', sin fotos'}.</p>
    <p><b>${faltan.length ? 'Aquí faltan ' + di(faltan) + '.' : 'Aquí no falta nada de la copia.'}</b> Lo que ya tienes se queda como está.</p>
    ${borradas.length ? `<label class="op"><span>Recuperar también lo que borraste<small>${di(borradas)}</small></span><input type="checkbox" id="rb"></label>` : ''}
    ${otras.length ? `<label class="op"><span>Guardar aparte los textos que en la copia son distintos<small>${di(otras)}. Tendrás las dos versiones</small></span><input type="checkbox" id="ro"></label>` : ''}
    <button class="prim" data-si style="width:100%;margin-top:14px">Restaurar</button><button data-no style="width:100%;margin-top:8px">Cancelar</button>`, (d, cerrar) => {
    $('[data-no]', d).onclick = cerrar;
    $('[data-si]', d).onclick = async ev => {
      const b = ev.target, rb = $('#rb', d)?.checked, ro = $('#ro', d)?.checked; b.disabled = true; b.textContent = 'Restaurando…';
      try {
        const nuevas = await restaurarFotos(j.fotos || {}, b);
        for (const [t, f] of [...faltan, ...(rb ? borradas : [])]) {
          const o = structuredClone(f), ya = actual(t, f.id); for (const k of ['sync', '_textoNuevo', '_base', '_rest', '_sync', 'partes']) delete o[k];
          o.borrado = false; if (ya) { if (ya.sync) o.sync = ya.sync; o._textoNuevo = true; } else o._rest = true;
          if (o.fotos) o.fotos = o.fotos.map(x => nuevas[x] || x);
          S[t].set(o.id, o); await idbPut(t, o); await aCola(t, o.id);
        }
        if (ro) for (const [t, f] of otras) await copiaAparte(t, f.fotos ? { ...f, fotos: f.fotos.map(x => nuevas[x] || x) } : f);
        for (const e of S.entradas.values()) if (!e.borrado && (e.fotos || []).some(x => nuevas[x])) { e.fotos = e.fotos.map(x => nuevas[x] || x); await idbPut('entradas', e); await aCola('entradas', e.id); }
        S.cola = (await idbAll('cola')).length; regMemo = fragMemo = null; cerrar(); aviso('Restaurado'); sincronizar(); if (location.hash === '#/' || !location.hash) navegar(); else location.hash = '#/';
      } catch (e) { b.disabled = false; b.textContent = 'Reintentar'; aviso('No se ha terminado: ' + (e.message || e)); }
    };
  });
}
/** Trae las fotos al aparato. Si Drive ya no tiene alguna, se vuelve a subir con otro nombre: devuelve { nombre viejo: nombre nuevo } */
async function restaurarFotos(fotos, b) {
  const L = Object.entries(fotos).filter(([, d]) => /^data:image\//.test(d)), m = {};
  for (const [i, [id, dataUrl]] of L.entries()) {
    b.textContent = `Foto ${i + 1} de ${L.length}`; const local = id.startsWith('local:');
    if (local) { if (!(await meta('fotosSubidas'))?.[id] && !await idbGet('fotos', id)) await idbPut('fotos', { id, dataUrl, pendiente: true, nombre: 'diario-restaurada.jpg' }); continue; }
    if (!await idbGet('fotos', id)) await idbPut('fotos', { id, dataUrl });
    if (!cfg.u || !navigator.onLine) continue;
    try { await api('foto', { fileId: id }); } catch (e) { if (!e.servidor) continue; const n = 'local:' + rid(); await idbPut('fotos', { id: n, dataUrl, pendiente: true, nombre: 'diario-restaurada.jpg' }); m[id] = n; }
  }
  return m;
}

// Un fallo inesperado se ve en pantalla, en vez de parecer que un botón no hace nada
addEventListener('error', e => { if (e.message && !/ResizeObserver/.test(e.message)) aviso('Error: ' + e.message); });
addEventListener('unhandledrejection', e => aviso('Error: ' + (e.reason?.message || e.reason)));

/** Enlace de una vez preparado fuera de la app: { fotos, carta: {n, abre}, palabras: [[concepto, introducida, repaso]], cola: [conceptos] }. Repetirlo no duplica nada */
async function traer(b64) {
  if (!cfg.u || !S.entradas.size) return 'Abre este enlace en el móvil donde tienes el diario';
  const j = JSON.parse(atob(b64.replace(/-/g, '+').replace(/_/g, '/'))), hechos = [];
  if (j.fotos) { await meta('fotosSubidas', { ...(await meta('fotosSubidas') || {}), ...j.fotos }); hechos.push('fotos'); }
  if (j.carta && S.notas.get(j.carta.n) && !S.notas.get(j.carta.n).borrado) { await pasarNota(j.carta.n, 'carta', { abre: j.carta.abre, cerrada: new Date().toISOString() }); hechos.push('carta'); }
  for (const [c, f, p] of j.palabras || []) if (CONCEPTOS.some(x => x[0] === c) && !S.entradas.has('palabra-' + c)) { await guardarFila({ ...nuevaFila('palabra', f, { c, fase: 0, prox: p, repasos: [] }), id: 'palabra-' + c }); if (!hechos.includes('vocabulario')) hechos.push('vocabulario'); }
  if (j.cola) await guardarAjustes({ cola: j.cola });
  let n = 0; for (const id of j.hechas || []) { const i = S.entradas.get(id); if (i?.tipo === 'idea' && !i.borrado && !i.datos.fin) { await guardarFila(i, { datos: { ...i.datos, fin: diaDiario() } }); n++; } }
  if (n) hechos.push(n === 1 ? '1 idea fuera de la lista' : n + ' ideas fuera de la lista');
  return hechos.length ? 'Hecho: ' + hechos.join(', ') : 'Ya estaba hecho';
}
function emparejar(b64) { const j = JSON.parse(decodeURIComponent(escape(atob(b64.replace(/-/g, '+').replace(/_/g, '/'))))); if (!/^https:\/\/script\.google\.com\//.test(j.u) || !j.k) throw new Error('enlace'); cfg.u = urlBuena(j.u); cfg.k = j.k; guardarCfg(); }
/** Aparato nuevo: pide el enlace. En iPad la app instalada no comparte datos con Safari, por eso se pega aquí */
function vConectar() {
  poner('Diario', `<div class="sobre">${im('escribir')}<h2>Conecta este aparato</h2><p class="mute">En tu móvil, abre Diario, entra en Ajustes y copia el enlace de «Escribir desde otro aparato». Pégalo aquí.</p></div><textarea id="pe" rows="3" placeholder="Pega el enlace" aria-label="Enlace"></textarea><button class="prim" id="pes" style="width:100%;margin-top:10px">Conectar</button><button id="rcop" style="width:100%;margin-top:8px">Restaurar una copia de seguridad</button>`, {});
  $('#rcop').onclick = elegirCopia;
  $('#pes').onclick = async () => { const m = $('#pe').value.match(/emparejar=([A-Za-z0-9_\-=]+)/); try { emparejar(m[1]); } catch { aviso('Ese enlace no es válido. Cópialo entero'); return; } $('#pes').disabled = true; $('#pes').textContent = 'Descargando tu diario…'; document.activeElement?.blur(); await sincronizar(); if (S.error) { aviso('No se ha podido conectar: ' + S.error); $('#pes').disabled = false; $('#pes').textContent = 'Conectar'; return; } navegar(); };
}

/* ---------- arranque ---------- */
/** Quita la pantalla de carga. Dura lo justo para que se vea salir el sol, y nunca retiene la app si ya hay algo que hacer */
function finCarga() {
  const d = $('#carga'); if (!d) return; try { sessionStorage.abierto = 1; } catch {}
  setTimeout(() => { d.classList.add('fin'); setTimeout(() => d.remove(), 420); }, Math.max(0, 900 - (performance.now() - (window.__carga || 0))));
}
async function iniciar() {
  // Emparejamiento: #emparejar=<base64url {u,k}>
  const m = location.hash.match(/^#emparejar=([A-Za-z0-9_\-=]+)/);
  if (m) {
    try { emparejar(m[1]); setTimeout(() => aviso('Conectado con Google'), 300); }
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
  const mt = location.hash.match(/^#traer=([A-Za-z0-9_\-=]+)/); let traido = '';
  if (mt) { traido = await traer(mt[1]).catch(() => 'Enlace no válido'); history.replaceState(null, '', location.pathname + '#/'); }
  const cola = await idbAll('cola'); S.cola = cola.length; for (const c of cola) revs.set(c.clave, c.rev);
  await recuperar();
  history.scrollRestoration = 'manual';
  $('#atras').onclick = () => paso > 1 || history.length > 1 ? history.back() : (location.hash = '#/');
  $('#menu').onclick = abrirCajon;
  $$('#tabs a').forEach(a => a.addEventListener('click', () => { if (a.classList.contains('on')) scrollTo({ top: 0, behavior: 'smooth' }); }));
  addEventListener('hashchange', ev => { if (location.hash.startsWith('#traer=')) location.reload(); else navegar(ev); }); // con la app ya abierta, el enlace también vale
  navegar(); pintarEstado(); setInterval(() => { if (document.body.classList.contains('portada')) { const x = $('.cielo'); if (x) { Cielo.pinta(x); if (scrollY < 150) barraColor(Cielo.pinta()); } } }, 6e4);
  sincronizar();
  addEventListener('online', sincronizar);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { sincronizar(); if ($('.cielo')) { Cielo.pinta($('.cielo')); if (V.tiempo) Cielo.mirar().then(si => si && $('.cielo') && Cielo.pinta($('.cielo'))); } } else if (alSalir) alSalir(false); });
  addEventListener('pagehide', () => alSalir && alSalir(false));
  setInterval(() => { if (document.visibilityState === 'visible') sincronizar(); }, 120000);
  if ('serviceWorker' in navigator) {
    const habia = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !ocupado()) location.reload(); });
    navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); })).catch(() => {});
  }
  finCarga();
  if (traido) setTimeout(() => aviso(traido), 500);
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
}
setTimeout(finCarga, 6000); // si algo fallara al abrir, que no tape el aviso
window.__diario = { S, api, sincronizar, idbAll, meta, cfg: () => ({ emparejado: !!cfg.u }) };
iniciar();
})();
