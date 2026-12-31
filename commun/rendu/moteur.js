// Ouvre un jeu du moteur Rust sur une toile, dans un navigateur. Commun à tous les jeux ; tiré de games/paf/rust/charger.js, que Paf et la galerie gardent encore : une correction se recopie dans les deux.
//   charger(toile, { moteur, fichier }) : `moteur` importe le moteur.js du jeu, `fichier` est l'adresse de ses données. Exemple : outils/scene-test/temoin/web/index.html
//   avecSecours(rust, js) : `rust` importe la version Rust du jeu, `js` son jeu.js ; le JavaScript prend le relais si Rust ne démarre pas
// wgpu réclame à l'appareil la liste complète des limites, noms récents compris ; un navigateur qui n'en connaît pas un, ou offre 15 au lieu de 16, refuse tout. les jeux tiennent dans les limites d'origine : ne rien réclamer
// Où en est le démarrage : de quoi savoir, sur un appareil qu'on n'a pas, à quelle étape il s'arrête
import { tirer, etape } from './attente.js';
import { prendre, inscrits, urgent, presser as hater } from './devancer.js';
import { presser, traduits } from './webgl.js';
let debut = 0, etapes = [], programmes = [], alerte = null, guet = null; export const guetter = f => { guet = f; }, jalon = n => etapes.push(`${n} ${((performance.now() - debut) / 1000).toFixed(1)}`);
export const avance = () => ({ faits: programmes.filter(p => p.fin).length, tous: programmes.length });
export function journal() { const m = programmes.filter(p => !p.fin).map(p => p.nom), { faits, tous } = avance(), lents = programmes.filter(p => p.fin).sort((a, b) => b.fin - a.fin).slice(0, 3).map(p => `${p.nom} ${(p.fin / 1000).toFixed(1)}`); return `v2 ; ${etapes.join(', ')} ; programmes ${faits}/${tous}${m.length ? ', manquent ' + [...new Set(m)].join(' ') : ''}${lents.length ? ', plus longs ' + lents.join(' ') : ''}`; }
function sansReclamer() { const A = globalThis.GPUAdapter?.prototype, f = A?.requestDevice; if (!f || f.simple) return; A.requestDevice = function (d) { const { requiredLimits, ...reste } = d || {}; const tot = prendre(), p = tot ? tot.then(a => a || f.call(this, reste)) : f.call(this, reste); p.then(a => { jalon('carte'); a.lost.then(i => { const e = new Error(`carte graphique perdue : ${i.reason} ${i.message}`); alerte?.(e); guet?.(e); }); a.addEventListener('uncapturederror', e => { if (alerte || guet) etapes.push('erreur ' + String(e.error?.message).slice(0, 200)); }); }, () => { }); return p; }; A.requestDevice.simple = true; }
// Au premier démarrage, chaque programme graphique doit être traduit pour la carte. wgpu les demande un par un, à la suite : dix secondes et plus. Ici on les demande tous ensemble ; le moteur reçoit un jeton, échangé contre le vrai programme au moment de dessiner
// Un jeu du socle s'ouvre dès que ceux de sa première image sont prêts. Les autres suivent pendant qu'on lit l'accueil : un objet dont le programme manque encore ne se dessine pas, plutôt que d'arrêter l'image
let attendus = null, plusTard = null, souple = false; const jetons = new WeakMap(), voulus = new Set();
function ensemble() {
  const A = globalThis.GPUDevice?.prototype, P = globalThis.GPURenderPassEncoder?.prototype, un = A?.createRenderPipeline, prendre = P?.setPipeline; if (!un || !A.createRenderPipelineAsync || !prendre || un.simple) return;
  A.createRenderPipeline = function (d) { if (!attendus || d.layout === 'auto') return un.call(this, d); /* « auto » : interrogé aussitôt créé */ const v = { vrai: null, faire: () => un.call(this, d), hater() { v.hater = null; hater(d); } }, jeton = {}; jetons.set(jeton, v); const note = { nom: d.label || 'sans nom', fin: 0 }, depart = performance.now(); programmes.push(note); const p = this.createRenderPipelineAsync(d).then(t => { v.vrai = t; note.fin = performance.now() - depart; }); p.catch(() => { }); v.p = p; (plusTard && !urgent(d) ? plusTard : attendus).push(p); return jeton; }; A.createRenderPipeline.simple = true;
  P.setPipeline = function (t) { const v = jetons.get(t); this.muet = false; if (v && !v.vrai && souple) { v.hater?.(); voulus.add(v.p); this.muet = true; return; } return prendre.call(this, v ? v.vrai ||= v.faire() : t); };
  for (const n of ['draw', 'drawIndexed']) { const f = P[n]; P[n] = function (...a) { if (!this.muet) f.apply(this, a); }; }
}
/** Une fois le jeu ouvert : ce que `f` demande de nouveau à la carte est traduit tout ensemble, sans geler la page. À attendre avant de dessiner */
export async function traduire(f) { const l = attendus = []; try { await f(); } finally { attendus = null; } await Promise.all(l); await traduits(); }
/** WebGL 2 à la place de WebGPU : là où il manque, ou sur demande (?moteur=webgl). Le même jeu, dans un second module, `secours.js`, qu'on ne télécharge que là */
const force = /[?&]moteur=webgl(&|$)/.test(location.search); let trouve; export const sansWebGPU = () => trouve ||= (async () => { if (force) return true; try { return !await navigator.gpu?.requestAdapter(); } catch { return true; } })();
/** `secours` : ce qui importe ce second module. `moteur` : fonction qui importe le module écrit par wasm-bindgen ; `fichier` : adresse des données du jeu, ou plusieurs, mises bout à bout ; `classe` : ce que le module exporte */
export async function charger(toile, { moteur, fichier, classe = 'Jeu', plus = [], secours = null, webgl, presse = false }) {
  webgl ??= !!secours && await sansWebGPU(); if (webgl) { moteur = secours; document.documentElement.dataset.dessin = 'webgl'; }
  if (!webgl && !navigator.gpu) throw new Error('pas de WebGPU'); etape(.125); debut = performance.now(); etapes = []; programmes = [];
  const donnees = Promise.all([fichier].flat().map(tirer)).then(l => { jalon('données'); return l.length > 1 ? new Blob(l).arrayBuffer() : l[0]; });
  const [b, M] = await Promise.all([donnees, moteur().then(async M => { if (webgl) presser(); else { sansReclamer(); ensemble(); } await M.default(); jalon('moteur'); return M; })]);
  // une panne dans le moteur ne revient pas à celui qui l'appelle : sans cette écoute, on attendrait pour rien
  let entendre; const panne = new Promise((_, non) => { alerte = non; entendre = e => { const x = e.reason ?? e.error; if (/moteur|wasm/.test((e.filename || '') + x?.stack)) non(new Error('panne du moteur : ' + (x?.message || e.message))); }; }); panne.catch(() => { }); for (const n of ['error', 'unhandledrejection']) addEventListener(n, entendre);
  const miens = attendus = [], reste = plusTard = presse && !webgl ? [] : null, ouvrir = async () => { if (!webgl) await Promise.race([inscrits, new Promise(r => setTimeout(r, 1500))]); const j = await M[classe].ouvrir(toile, new Uint8Array(b), ...plus); attendus = plusTard = null; jalon('ouvert'); etape(.62); let k = 0; for (const p of miens) p.then(() => etape(.62 + .3 * ++k / miens.length), () => { }); await Promise.all(miens); if (webgl) await traduits((faits, tous) => etape(.62 + .3 * faits / tous)); jalon('programmes');
    // l'accueil change d'un jour à l'autre (animal, lieu) : une première image pour rien dit ce qui lui manque encore
    if (reste?.length) { souple = true; voulus.clear(); j.avancer(0, 0); j.dessiner(); await Promise.all(voulus); jalon('accueil'); Promise.allSettled(reste).then(() => { souple = false; jalon('tout'); j.refaire_ombres?.(); }); }
    return j; };
  try { return await Promise.race([ouvrir(), panne]); } finally { attendus = plusTard = alerte = null; for (const n of ['error', 'unhandledrejection']) removeEventListener(n, entendre); }
}
/** Essaie Rust, puis JavaScript. `rust()` donne un module avec `preparer()`, qui rend la fonction `start` du jeu une fois sa première image dessinée ; `js()` un module avec `start`. `patience` : en millisecondes. La raison d'un refus est gardée dans `data-panne`, sur la page */
export async function avecSecours(rust, js, { patience = 90000, racine } = {}) {
  let minuteur; try { const trop = new Promise((_, non) => { minuteur = setTimeout(non, patience, new Error('trop long')); }), start = await Promise.race([rust().then(m => m.preparer(racine)), trop]); document.documentElement.dataset.moteur = 'rust'; return { start, rust: true }; }
  catch (e) { document.documentElement.dataset.panne = `${e?.message || e} ${journal()}`.slice(0, 600); console.warn('Moteur Rust indisponible, jeu en JavaScript.', e); return { start: (await js()).start, rust: false }; } finally { clearTimeout(minuteur); }
}
