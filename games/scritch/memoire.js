// Le dernier dessin de chaque support reste dans le navigateur (IndexedDB). Le moteur rend ses images du bas vers le haut ; ici on les retourne.
const ouvrir = () => new Promise((ok, non) => { const r = indexedDB.open('scritch', 1); r.onupgradeneeded = () => r.result.createObjectStore('dessins'); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
const retourner = (o, l, h) => { const r = new Uint8ClampedArray(o.length), n = l * 4; for (let y = 0; y < h; y++) r.set(o.subarray((h - 1 - y) * n, (h - y) * n), y * n); return r; };
// une image du moteur devient une image de la page
export function enImage(octets, l, h) { const c = document.createElement('canvas'); c.width = l; c.height = h; c.getContext('2d').putImageData(new ImageData(retourner(octets, l, h), l, h), 0, 0); return c; }
export const blob = (c, t = 'image/png') => new Promise((ok, non) => c.toBlob(b => b ? ok(b) : non(new Error('image')), t));
async function enOctets(b) { const i = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); i.close(); const o = new Uint8Array(retourner(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height).buffer); return { o, l: c.width, h: c.height }; }
export function creerMemoire() {
  let base = null, fil = Promise.resolve(); // l'un après l'autre : on ne relit pas un dessin avant qu'il soit écrit
  const faire = async (mode, f) => { const b = await (base ||= ouvrir()); return new Promise((ok, non) => { const t = b.transaction('dessins', mode), q = f(t.objectStore('dessins')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => non(t.error); }); }, suite = f => fil = fil.then(f, f), rate = e => console.warn('Dessin non gardé :', e);
  return {
    garder: (id, info, rgb, mat) => suite(async () => { const [a, b] = await Promise.all([blob(rgb), blob(mat)]); await faire('readwrite', s => s.put({ ...info, t: Date.now(), rgb: a, mat: b }, id)); }).catch(rate),
    oublier: id => suite(() => faire('readwrite', s => s.delete(id))).catch(rate),
    lire: id => suite(async () => { const d = await faire('readonly', s => s.get(id)); if (!d) return null; const [a, b] = await Promise.all([enOctets(d.rgb), enOctets(d.mat)]); return a.l === b.l && a.h === b.h ? { L: d.L, h: d.h, l: a.l, n: a.h, rgb: a.o, mat: b.o } : null; }).catch(e => { console.warn('Dessin illisible :', e); return null; }),
    fini: () => fil.catch(() => { }),
  };
}
