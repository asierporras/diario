/* Cielo de la portada: el sol y la luna están donde están de verdad a esta hora, en el lugar de la última entrada.
   Las nubes y la lluvia vienen de Open-Meteo.com (sin clave; se le envía el lugar redondeado a unos 10 km). Sin conexión, cielo casi despejado.
   Fórmulas de posición: aproximación astronómica habitual, error de menos de un grado. */
'use strict';
(() => {
const R = Math.PI / 180, OB = R * 23.4397, { sin, cos, tan, asin, acos, atan2, PI } = Math;
const dias = d => d.valueOf() / 864e5 - .5 + 2440588 - 2451545;
const ar = (l, b) => atan2(sin(l) * cos(OB) - tan(b) * sin(OB), cos(l)), dec = (l, b) => asin(sin(b) * cos(OB) + cos(b) * sin(OB) * sin(l));
const giro = a => { a %= 2 * PI; return a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; };
function sol(d) { const M = R * (357.5291 + .98560028 * d), L = M + R * (1.9148 * sin(M) + .02 * sin(2 * M) + .0003 * sin(3 * M)) + R * 102.9372 + PI; return { ra: ar(L, 0), de: dec(L, 0) }; }
function luna(d) { const L = R * (218.316 + 13.176396 * d), M = R * (134.963 + 13.064993 * d), F = R * (93.272 + 13.22935 * d), l = L + R * 6.289 * sin(M), b = R * 5.128 * sin(F); return { ra: ar(l, b), de: dec(l, b), dist: 385001 - 20905 * cos(M) }; }
/** Altura en grados y recorrido: -1 al salir, 0 en lo más alto, 1 al ponerse */
function sitio(c, d, lat, lon) {
  const f = R * lat, H = giro(R * (280.16 + 360.9856235 * d) + R * lon - c.ra), H0 = acos(Math.max(-1, Math.min(1, -tan(f) * tan(c.de))));
  return { alt: asin(sin(f) * sin(c.de) + cos(f) * cos(c.de) * cos(H)) / R, x: H / (H0 || 1) };
}
function fase(d) {
  const s = sol(d), m = luna(d), phi = acos(sin(s.de) * sin(m.de) + cos(s.de) * cos(m.de) * cos(s.ra - m.ra)), i = atan2(149598000 * sin(phi), m.dist - 149598000 * cos(phi));
  return { luz: (1 + cos(i)) / 2, crece: atan2(cos(s.de) * sin(s.ra - m.ra), sin(s.de) * cos(m.de) - cos(s.de) * sin(m.de) * cos(s.ra - m.ra)) < 0 };
}
// Colores del cielo según la altura del sol: arriba, medio, bajo, horizonte. A = mañana, T = tarde
const A = [[-18, '070b22 0f1640 1a2560 2a3a7c'], [-9, '141a44 2a2f6e 4a4a92 7a6aa6'], [-4, '3a4690 7a74b6 c795b8 f3b79c'], [0, '5b6fc0 a09ad8 efb9c4 ffdca8'], [6, '4f80cf 8fb2e6 cfd6ec ffe9c8'], [14, '4683d3 79ade7 b5d8f4 f1efdf'], [45, '2f74cc 64a4e4 a4d2f4 e6f3f6']];
const T = A.map(([a, c]) => [a, { '-4': '2f3478 6d4f9c c9678f f59a6a', 0: '3b3f88 8a5aa8 e8788a ffc06a', 6: '456bbb 8f93d0 eab4b4 ffd79a' }[a] || c]);
const rgb = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)), mez = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), css = c => 'rgb(' + c.map(Math.round) + ')';
const sua = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
function colores(alt, tarde, nub) {
  const L = tarde ? T : A; let i = 0; while (i < L.length - 2 && alt > L[i + 1][0]) i++;
  const t = Math.max(0, Math.min(1, (alt - L[i][0]) / (L[i + 1][0] - L[i][0]))), p = L[i][1].split(' ').map(rgb), q = L[i + 1][1].split(' ').map(rgb), dia = sua(-10, 8, alt), g = sua(.35, 1, nub) * .82;
  const gris = ['8f9bb0', 'a9b4c6', 'c2cbd8', 'd6dce4'].map(rgb), oscuro = ['0d1122', '161b30', '22283e', '2f364e'].map(rgb);
  return p.map((c, k) => mez(mez(c, q[k], t), mez(oscuro[k], gris[k], dia), g));
}
let lugar = { lat: 40.4, lon: -3.7 }, tiempo = null;
try { lugar = JSON.parse(localStorage.getItem('diario_lugar')) || lugar; } catch {}
try { tiempo = JSON.parse(localStorage.getItem('diario_tiempo') || 'null'); } catch {}
const vale = () => tiempo && Date.now() - tiempo.t < 3 * 36e5;
async function mirar() {
  if (!navigator.onLine || (tiempo && Date.now() - tiempo.t < 18e5)) return false;
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lugar.lat.toFixed(1)}&longitude=${lugar.lon.toFixed(1)}&current=cloud_cover,precipitation,weather_code`); if (!r.ok) return false;
    const c = (await r.json()).current; tiempo = { t: Date.now(), n: c.cloud_cover / 100, c: c.weather_code, p: c.precipitation }; localStorage.setItem('diario_tiempo', JSON.stringify(tiempo)); return true;
  } catch { return false; }
}
function dibujaLuna(cv, f) {
  const g = cv.getContext('2d'), n = cv.width, r = n / 2 - 3, c = n / 2; g.clearRect(0, 0, n, n);
  g.fillStyle = 'rgba(190,200,235,.10)'; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill();
  const k = f.luz * 2 - 1, s = f.crece ? 1 : -1; g.beginPath(); // medio disco iluminado, más o menos el terminador
  for (let a = -90; a <= 90; a += 3) g.lineTo(c + s * r * cos(a * R), c + r * sin(a * R));
  for (let a = 90; a >= -90; a -= 3) g.lineTo(c - s * k * r * cos(a * R), c + r * sin(a * R));
  g.closePath(); const l = g.createRadialGradient(c - r * .3, c - r * .35, r * .1, c, c, r * 1.1); l.addColorStop(0, '#fffdf0'); l.addColorStop(.7, '#efeedd'); l.addColorStop(1, '#cfd2dc'); g.fillStyle = l; g.fill();
  g.save(); g.clip(); g.globalAlpha = .13; g.fillStyle = '#6f7690'; for (const [x, y, q] of [[-.3, -.25, .26], [.12, -.38, .17], [.3, .02, .22], [-.12, .22, .3], [.34, .42, .13], [-.5, .1, .13]]) { g.beginPath(); g.arc(c + x * r, c + y * r, q * r, 0, 7); g.fill(); } g.restore();
}
const SIERRAS = ['alba', 'dia', 'tarde', 'noche'];
const html = () => `<div class="ci" aria-hidden="true"><i class="es"></i><canvas class="lu" width="120" height="120"></canvas><i class="ha"></i><i class="so"></i><i class="nu a"></i><i class="nu b"></i>${SIERRAS.map(n => `<i class="si ${n}"></i>`).join('')}<i class="ll"></i></div>`;
/** Coloca todo. Devuelve el color de arriba, para la barra del móvil */
function pinta(el, ahora = new Date()) {
  const d = dias(ahora), s = sitio(sol(d), d, lugar.lat, lugar.lon), m = sitio(luna(d), d, lugar.lat, lugar.lon), tarde = s.x > 0, nub = vale() ? tiempo.n : .22, llueve = vale() && ((tiempo.c >= 51 && tiempo.c < 70) || (tiempo.c >= 80 && tiempo.c < 83) || tiempo.c >= 95), nieva = vale() && ((tiempo.c >= 71 && tiempo.c < 78) || tiempo.c === 85 || tiempo.c === 86), niebla = vale() && (tiempo.c === 45 || tiempo.c === 48);
  const c = colores(s.alt, tarde, Math.max(nub, llueve || nieva ? .85 : 0)); if (!el) return css(c[0]);
  const ci = el.classList.contains('ci') ? el : el.querySelector('.ci'), q = x => ci.querySelector(x), al = ci.clientHeight || 318, si = Math.min(230, al * .58), hor = si * .70, noche = 1 - sua(-12, -3, s.alt), claro = 1 - sua(.3, .95, nub);
  ci.style.background = `linear-gradient(${css(c[0])},${css(c[1])} 34%,${css(c[2])} 60%,${css(c[3])} 82%)`; ci.style.setProperty('--si', si + 'px');
  const pon = (e, p, tam) => { const y = hor + Math.sign(p.alt) * (Math.abs(p.alt) / 62) ** .8 * (al - hor - 46); e.style.transform = `translate(${(50 + 40 * p.x) / 100 * ci.clientWidth - tam / 2}px,${al - y - tam / 2}px)`; };
  const bajo = 1 - sua(0, 16, s.alt), ver = s.alt > -9;
  pon(q('.so'), s, 46); q('.so').style.opacity = ver ? .06 + .94 * claro : 0; q('.so').style.setProperty('--c', css(mez([255, 253, 240], [255, 222, 160], bajo)));
  pon(q('.ha'), s, 420); q('.ha').style.opacity = ver ? (.35 + .5 * bajo) * (.3 + .7 * claro) : 0; q('.ha').style.setProperty('--c', css(mez([255, 250, 225], tarde ? [255, 176, 110] : [255, 214, 170], bajo)));
  const l = q('.lu'); if (m.alt > -6) { dibujaLuna(l, fase(d)); pon(l, m, 40); l.style.opacity = (.35 + .65 * noche) * (.12 + .88 * claro); } else l.style.opacity = 0;
  q('.es').style.opacity = noche * claro * .95;
  const cn = css(mez(mez(c[3], [255, 255, 255], .45 * sua(-6, 12, s.alt)), c[1], noche * .5 + .25 * sua(.6, 1, nub))); for (const x of ['.a', '.b']) q('.nu' + x).style.setProperty('--c', cn);
  q('.nu.a').style.opacity = Math.min(1, nub * 2.2) * (noche ? 1 - .45 * noche : 1); q('.nu.b').style.opacity = sua(.4, 1, nub) * .9;
  const p = { noche, dia: sua(4, 14, s.alt) }, r = Math.max(0, 1 - p.noche - p.dia); p[tarde ? 'tarde' : 'alba'] = r; p[tarde ? 'alba' : 'tarde'] = 0;
  // La de más peso va entera debajo; así no se transparenta el cielo al mezclarlas
  const orden = SIERRAS.slice().sort((a, b) => p[b] - p[a]); orden.forEach((n, i) => { const e = q('.si.' + n); e.style.opacity = i ? p[n] / (p[n] + p[orden[0]] || 1) * (p[n] > .02) : 1; e.style.zIndex = i ? 1 : 0; e.style.display = i && p[n] <= .02 ? 'none' : ''; });
  ci.classList.toggle('gris', nub > .85 || llueve || nieva); const ll = q('.ll'); ll.className = 'll' + (llueve ? ' agua' : nieva ? ' nieve' : niebla ? ' niebla' : '');
  return css(c[0]);
}
window.Cielo = { html, pinta, mirar, lugar: (lat, lon) => { if (isFinite(lat) && isFinite(lon)) { lugar = { lat: +lat, lon: +lon }; try { localStorage.setItem('diario_lugar', JSON.stringify({ lat: +lugar.lat.toFixed(1), lon: +lugar.lon.toFixed(1) })); } catch {} } }, _: { sol, luna, sitio, fase, dias, pon: x => { tiempo = x; } } };
})();
