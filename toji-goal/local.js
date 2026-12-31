// Version autonome : tout reste sur ce téléphone (IndexedDB), rien n'est envoyé
self.TOJI_LOCAL = true;
try { self.TOJI_PACK = localStorage.getItem('toji-pack') === '1'; } catch {}
{
  const open = () => new Promise((ok, ko) => { const r = indexedDB.open('toji-goal', 1); r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('blobs'); }; r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  let base; const db = () => base ||= open();
  const run = async (s, mode, f) => { const t = (await db()).transaction(s, mode), q = f(t.objectStore(s)); return new Promise((ok, ko) => { t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => ko(t.error); }); };
  const all = async s => { const [k, v] = await Promise.all([run(s, 'readonly', o => o.getAllKeys()), run(s, 'readonly', o => o.getAll())]); return k.map((x, i) => [x, v[i]]); };
  const url = b => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(b); });
  const toBlob = u => { const [h, d] = u.split(','), s = atob(d), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], {type: /data:([^;]+)/.exec(h)[1]}); };
  const GOOD = /^(img\/[a-z-]+\.png|photo-[\w-]+)$/, IMG = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
  const api = {
    user: {id: async () => 'local'},
    db: {collection: () => ({
      doc: id => ({set: d => run('docs', 'readwrite', o => o.put(d, id)), delete: () => run('docs', 'readwrite', o => o.delete(id))}),
      limit: () => ({onSnapshot: (f, ko) => { all('docs').then(l => f({metadata: {fromCache: false}, docs: l.map(([id, d]) => ({id, data: () => d}))}), ko); }})
    })},
    assets: {
      upload: async b => { const id = 'photo-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await run('blobs', 'readwrite', o => o.put(b, id)); return {id}; },
      delete: id => run('blobs', 'readwrite', o => o.delete(id))
    },
    downloads: {save: async ({filename, data}) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], {type: 'application/json'})); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }}
  };
  self.claude = {use: async n => api[n] || null};
  self.TOJI = {
    blobs: async () => Object.fromEntries(await Promise.all((await all('blobs')).map(async ([k, b]) => [k, await url(b)]))),
    restore: async list => {
      const e = Object.entries(list || {}).filter(([k, u]) => GOOD.test(k) && typeof u === 'string' && IMG.test(u)).map(([k, u]) => [k, toBlob(u)]);
      if (!e.length) return;
      await run('blobs', 'readwrite', o => { e.forEach(([k, b]) => o.put(b, k)); });
      if (e.some(([k]) => k === 'img/corps.png')) localStorage.setItem('toji-pack', '1');
    }
  };
  navigator.storage?.persist?.().catch(() => {});
  navigator.serviceWorker?.register('sw.js').catch(() => {});
}
// Mannequin original, utilisé tant que vos images ne sont pas importées
{
  const mir = z => z.split(' ').map(p => { const [x, y] = p.split(','); return 470 - x + ',' + y; }).join(' '), two = z => [z, mir(z)];
  const ep = two('197,116 172,125 159,150 163,176 184,161 201,132'), av = two('147,224 176,230 169,270 157,296 144,292 141,250'), mo = two('199,410 223,410 223,450 215,490 204,490 195,444');
  self.TOJI_VUES = {
    face: {src: 'corps.png', box: [0, 0, 470, 550], alt: 'Silhouette d\'athlète de face, dessinée à l\'encre', z: {
      epaules: [0, 70, 166, 150, ep], pecs: [0, 145, 200, 158, two('232,126 204,132 189,161 203,182 232,178')], biceps: [0, 220, 168, 200, two('165,180 185,166 187,200 177,224 160,221')], abdos: [0, 295, 212, 240, two('232,184 204,188 206,230 213,262 232,270')],
      triceps: [1, 105, 316, 200, two('161,180 156,221 147,216 149,190')], avant: [1, 190, 312, 262, av], cuisses: [1, 280, 272, 330, two('203,274 232,286 230,350 223,394 202,394 189,330 193,292')], mollets: [1, 390, 266, 450, mo]}},
    dos: {src: 'corps-dos.png', box: [0, 0, 470, 550], alt: 'Silhouette d\'athlète de dos, dessinée à l\'encre', z: {
      epaules: [1, 70, 304, 150, ep], traps: [1, 145, 246, 150, two('232,104 222,107 201,122 215,152 232,202')], dos: [1, 220, 270, 200, two('196,140 212,156 230,208 230,234 210,240 197,208 188,167')], lombaires: [1, 295, 250, 258, two('230,240 212,245 207,268 230,276')],
      triceps: [0, 105, 162, 200, two('163,180 185,166 187,200 177,224 149,219 151,192')], avant: [0, 190, 154, 262, av], ischios: [0, 280, 200, 330, two('205,274 232,282 231,392 203,394 189,330 193,292')], mollets: [0, 390, 204, 450, mo]}}
  };
}
