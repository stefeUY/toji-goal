const V = 'toji-93402802', FILES = ["./", "app.webmanifest", "img/accueil.png", "img/bilan.png", "img/cardio.png", "img/corps-dos.png", "img/corps.png", "img/epee-claire.png", "img/epee-noire.png", "img/icone-192.png", "img/icone-512.png", "img/icone-masque.png", "img/icone.png", "img/notes.png", "img/regles.png", "local.js", "polices/dela-400.woff2", "polices/zen-500.woff2", "polices/zen-700.woff2", "polices/zen-900.woff2"];
const open = () => new Promise((ok, ko) => { const r = indexedDB.open('toji-goal', 1); r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('blobs'); }; r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const blob = async id => { const d = await open(); try { return await new Promise((ok, ko) => { const q = d.transaction('blobs').objectStore('blobs').get(id); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); }); } finally { d.close(); } };
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('toji-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const photo = /\/_blob\/([\w-]+)$/.exec(u.pathname), img = /\/(img\/[a-z-]+\.png)$/.exec(u.pathname);
  if (photo) return e.respondWith(blob(photo[1]).then(b => b ? new Response(b) : new Response('', {status: 404})));
  const cached = () => caches.open(V).then(c => c.match(e.request, {ignoreSearch: true}));
  if (img) return e.respondWith(blob(img[1]).catch(() => null).then(async b => b ? new Response(b, {headers: {'Cache-Control': 'no-store'}}) : await cached() || fetch(e.request)));
  if (e.request.mode === 'navigate') return e.respondWith(caches.open(V).then(c => c.match('./')).then(r => r || fetch(e.request)));
  e.respondWith(cached().then(r => r || fetch(e.request)));
});
