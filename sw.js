// Diario · service worker: la app abre al instante y funciona sin conexión.
const CACHE = 'diario-v2.0.0';
const ARCHIVOS = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'fonts/bricolage.woff2', 'icons/icon-192.png', 'icons/icon-512.png',
  ...'ajustes azar c0 c1 c10 c2 c3 c4 c5 c6 c7 c8 c9 calendario carta comparar compartir compromiso cuaderno cuestionarios dia esc-alba esc-dia esc-noche esc-tarde escribir evito experimento foto gracias graficas guias hondo leida listas lugar medidas notas objetivos oracion pendiente personas privado propia sucesos suenos temas'.split(' ').map(n => 'i/' + n + '.webp')];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // Google y OpenStreetMap van directos
  // Primero la caché (rápido); en segundo plano se actualiza para la próxima vez
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const red = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || red;
  }));
});
