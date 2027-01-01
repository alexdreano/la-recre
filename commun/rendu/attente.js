// L'écran de chargement, posé dans la page elle-même par outils/chargement.mjs (style : commun/attente.css). Ici, ce qui le fait avancer, puis partir.
//   etape(0 à 1)   une étape vraiment franchie ; huit petits objets s'allument à mesure. Ne recule jamais
//   tirer(url)     télécharge un fichier et compte ce qui est arrivé
//   chercher(url)  comme fetch, mais réessaie deux fois si le réseau a lâché ; octets(url) : le fichier entier, ou une erreur
//   partir()       le jeu est prêt : l'écran s'en va dès que l'image est entière et bouge
//   panne(texte)   le jeu ne peut pas s'ouvrir : le héros s'arrête, la raison reste lisible
import { peintre } from './branche.js';
const e = document.getElementById('attente'), pas = e ? [...e.querySelectorAll('.at-pas>*')] : [], dors = ms => new Promise(r => setTimeout(r, ms)), image = () => new Promise(r => { requestAnimationFrame(r); setTimeout(r, 500); }); // un onglet caché ne dessine pas : on n'attend pas pour rien
let part = 0, etat = e ? 'attend' : 'fini'; // attend, sort, fini ou panne
export function etape(p) { if (etat === 'fini' || etat === 'panne' || p <= part) return; part = Math.min(1, p); const n = Math.floor(part * pas.length + .001); pas.forEach((x, i) => { if (i < n) x.classList.add('on'); }); e.setAttribute('aria-valuenow', Math.round(part * 100)); }
// les gros fichiers : de `tranche[0]` à `tranche[1]` à mesure que les octets arrivent
const L = []; let tranche = [.125, .6];
export const entre = (a, b) => { tranche = [a, b]; };
export async function chercher(u, n = 2) { for (; ; n--) { try { const r = await fetch(u); if (r.status < 500 || !n) return r; } catch (e) { if (!n) throw e; } await dors(n > 1 ? 300 : 1200); } }
export async function octets(u) { for (let n = 1; ; n--) { const r = await chercher(u); if (!r.ok) throw new Error(`${String(u).split('/').pop()} : ${r.status}`); try { return await r.arrayBuffer(); } catch (e) { if (!n) throw e; } } }
export async function tirer(u) {
  const f = { recu: 0, tous: 0 }; L.push(f); const r = await chercher(u); if (!r.ok) throw new Error(`${String(u).split('/').pop()} : ${r.status}`); f.tous = +r.headers.get('content-length') || 0; if (!e || !f.tous || !r.body) { const b = await r.arrayBuffer(); f.recu = f.tous = b.byteLength; return b; }
  const B = [], l = r.body.getReader(); for (;;) { const { done, value } = await l.read(); if (done) break; B.push(value); f.recu += value.length; const t = L.reduce((a, x) => a + (x.tous || 1e6), 0); etape(tranche[0] + (tranche[1] - tranche[0]) * Math.min(.99, L.reduce((a, x) => a + Math.min(x.recu, x.tous), 0) / t)); }
  const b = new Uint8Array(f.recu); let o = 0; for (const x of B) { b.set(x, o); o += x.length; } f.tous = f.recu; return b.buffer;
}
// vite : la partie est déjà lancée (Espace), on ne la cache pas
const finir = () => { etape(1); etat = 'fini'; e.classList.add('fini'); setTimeout(() => e.remove(), 620); };
export async function partir(vite) {
  if (vite && /attend|sort/.test(etat)) return finir(); if (etat !== 'attend') return; etape(.75); etat = 'sort'; const debut = performance.now(), R = peintre.rust, suivi = R && setInterval(() => etape(.75 + .24 * R.avance()), 120);
  if (R) await Promise.race([R.ecran.prete, dors(25000)]); clearInterval(suivi); etape(.99); // un appareil très occupé peut mettre plus de dix secondes
  // l'image doit bouger : certains jeux préparent encore leurs matières juste après la première
  for (let n = 0, t = performance.now(); n < 2 && t - debut < 30000;) { await image(); const m = performance.now(); n = m - t < 120 || document.hidden ? n + 1 : 0; t = m; }
  if (etat === 'sort') finir();
}
export function panne(t) { if (!e || !e.isConnected || etat === 'fini') return; etat = 'panne'; e.classList.add('panne'); e.querySelector('.at-mot').textContent = t; e.removeAttribute('aria-valuenow'); e.setAttribute('role', 'alert'); }
