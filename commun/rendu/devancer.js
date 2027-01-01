// Prendre de l'avance : la carte graphique traduit les programmes du jeu pendant que le reste se télécharge, au lieu d'attendre que tout soit là et la scène construite. À la première visite, c'est ce qui faisait le plus attendre.
//   La liste vient de games/<jeu>/programmes.json, enregistrée par outils/programmes.mjs : d'abord ceux de la première image, puis les autres (objets cachés, vus plus tard), qui ne prennent plus leur place. Un programme changé depuis est simplement traduit au moment où le jeu le demande : rien ne peut manquer ni changer à l'image.
//   Chargé à part, en tête de page (outils/chargement.mjs) ; moteur.js s'en sert aussi, pour que le moteur reçoive la carte déjà ouverte.
const D = globalThis.GPUDevice?.prototype, noms = new WeakMap(), codes = new Map(), prets = new Map(), dit = o => noms.get(o) ?? null, N = globalThis.ENREGISTRE, ouvrir = globalThis.GPUAdapter?.prototype.requestDevice; // celle du navigateur : moteur.js détourne la sienne vers ici
let carte = null; const etage = e => e && { ...e, module: dit(e.module) }, cle = d => JSON.stringify({ ...d, label: undefined, layout: dit(d.layout), vertex: etage(d.vertex), fragment: etage(d.fragment) });
// chaque morceau garde de quoi se reconnaître : deux descriptions pareilles donnent le même programme
const demander = D?.createRenderPipelineAsync; if (demander) {
  const noter = (n, f) => { const g = D[n]; D[n] = function (d) { const o = g.call(this, d); noms.set(o, f(d)); return o; }; };
  noter('createShaderModule', d => { let i = codes.get(d.code); if (i === undefined) codes.set(d.code, i = codes.size); if (N) N.codes[i] = d.code; return i; });
  noter('createBindGroupLayout', d => JSON.stringify(d.entries)); noter('createPipelineLayout', d => JSON.stringify([...d.bindGroupLayouts].map(l => l && dit(l))));
  D.createRenderPipelineAsync = function (d) { if (!d.layout || d.layout === 'auto') return demander.call(this, d); const c = cle(d), x = prets.get(c), p = x ? x.p.catch(() => demander.call(this, d)) : demander.call(this, d); if (N) { N.programmes.push(c); p.then(t => N.tuyaux.set(t, c), () => { }); } return p; };
  if (N) { const un = D.createRenderPipeline; N.presses = new Set(); D.createRenderPipeline = function (d) { const t = un.call(this, d); if (d.layout && d.layout !== 'auto') { const c = cle(d); N.programmes.push(c); N.vus.add(c); N.presses.add(c); } return t; }; } // demandés sur-le-champ : la page s'arrête s'ils ne sont pas prêts
  if (N) { N.tuyaux = new Map(); N.vus = new Set(); const R = GPURenderPassEncoder.prototype, f = R.setPipeline; R.setPipeline = function (t) { const c = N.tuyaux.get(t); if (c) N.vus.add(c); return f.call(this, t); }; }
}
/** le jeu veut dessiner avec ce programme : s'il attendait son tour, il passe devant */
/** faut-il l'avoir pour la première image ? Oui aussi pour un programme absent de la liste */
export const urgent = d => prets.get(cle(d))?.devant ?? true;
export const presser = d => { if (d.layout && d.layout !== 'auto') prets.get(cle(d))?.lancer(); };

let inscrire, traduits = Promise.resolve(); /** un jeu qui dessine dès sa construction (cadeaux de Pfiou, vignettes de Froufrou : `attendre` dans sa liste) attend ici ses programmes, 6 s au plus : chacun de ceux qui manquent arrêterait la page */
export const devances = async () => { await inscrits; await Promise.race([traduits, new Promise(r => setTimeout(r, 6000))]); };
 /** la liste est connue : le jeu peut demander ses programmes sans les faire traduire deux fois */
export const inscrits = new Promise(r => { inscrire = r; });
async function devancer(u) {
  const A = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); if (!A) { inscrire(); return null; } const liste = u ? fetch(u).then(r => r.ok ? r.json() : null).catch(() => null) : null, a = await ouvrir.call(A); Promise.resolve(liste).then(L => L && traduire(a, L)).catch(e => console.warn('Programmes graphiques non devancés.', e)).finally(inscrire); return a;
}
const doigts = () => matchMedia('(pointer: coarse)').matches || /[?&]tactile\b/.test(location.search) ? 2 : 1;
// la liste d'un jeu, relue pour une carte : `lire(texte)` remet les vrais morceaux dans une description
function atelier(a, L) {
  const G = new Map(), M = [], T = L.codes.map(c => c.map(k => L.lignes[k]).join('\n')), I = T.map(t => { let i = codes.get(t); if (i === undefined) codes.set(t, i = codes.size); return i; });
  const plan = t => { let p = G.get(t); if (!p) G.set(t, p = a.createPipelineLayout({ bindGroupLayouts: JSON.parse(t).map(e => { if (!e) return null; let b = G.get(e); if (!b) G.set(e, b = a.createBindGroupLayout({ entries: JSON.parse(e) })); return b; }) })); return p; }, etages = (d, f) => { for (const e of ['vertex', 'fragment']) if (d[e]) d[e].module = f(d[e].module); return d; };
  return { cle: t => JSON.stringify(etages(JSON.parse(t), i => I[i])), lire(t) { const d = etages(JSON.parse(t), i => M[i] ??= a.createShaderModule({ code: T[i] })); d.layout = plan(d.layout); return d; } };
}
// ceux de la première image, puis les autres ; à chaque fois, les ombres portées en dernier : l'image peut arriver sans elles (theatre.js)
const ranger = (L, tac) => [false, true].map(plus => { const l = L.programmes.filter(([q]) => q & tac && !(q & 4) === !plus).map(([, t]) => t), o = t => /"vsOmbre"/.test(t); return [...l.filter(t => !o(t)), ...l.filter(o)]; });
async function traduire(a, L) {
  const A = atelier(a, L), tour = () => new Promise(r => setTimeout(r));
  // tous inscrits d'un coup : le jeu peut les demander très tôt. Chacun n'est préparé qu'au moment de se traduire
  const ajouter = t => { const c = A.cle(t); if (prets.has(c)) return null; let dire; const x = { p: new Promise(r => { dire = r; }), lancer() { x.lancer = () => { }; try { dire(demander.call(a, A.lire(t))); } catch (e) { dire(Promise.reject(e)); } } }; x.p.catch(() => { }); prets.set(c, x); return x; };
  const [devant, derriere] = ranger(L, doigts()).map(l => l.map(ajouter).filter(Boolean)); for (const x of derriere) x.devant = false; const prets1 = Promise.allSettled(devant.map(x => x.p)); if (L.attendre) traduits = prets1; inscrire();
  // par petits lots : la page, elle, continue de vivre. Un refus ne se voit pas : le jeu redemandera le sien
  const lot = l => { a.pushErrorScope('validation'); for (const x of l) x.lancer(); a.popErrorScope().catch(() => { }); };
  for (let i = 0; i < devant.length; i += 12) { lot(devant.slice(i, i + 12)); await tour(); }
  await prets1; for (let i = 0; i < derriere.length; i += 6) { const l = derriere.slice(i, i + 6); lot(l); await Promise.allSettled(l.map(x => x.p)); }
}
/** Depuis la liste des jeux (portail/avance.js) : traduit les programmes d'un jeu qu'on n'a pas encore ouvert, quatre à la fois, sur une carte à part. L'appareil garde les traductions, le jeu les retrouve. Faux si `continuer()` a dit non en route */
export async function preparerJeu(u, continuer = () => true) {
  const L = await fetch(u).then(r => r.ok ? r.json() : null), a = L && await (await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }))?.requestDevice(); if (!a) return true; a.addEventListener('uncapturederror', e => e.preventDefault());
  try { const A = atelier(a, L), F = ranger(L, doigts()).flat(); await Promise.all([0, 1, 2, 3].map(async () => { while (F.length && continuer()) await demander.call(a, A.lire(F.shift())).catch(() => { }); })); return !F.length; } finally { a.destroy(); }
}
/** la carte ouverte d'avance, une seule fois ; null si elle n'a pas été demandée */
export const prendre = () => { const c = carte; carte = null; return c; };
{ const u = document.getElementById('avance')?.dataset.programmes; if (u !== undefined && navigator.gpu && demander) carte = devancer(u && new URL(u, location.href)).catch(() => null); else inscrire(); }
