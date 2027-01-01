// Sans WebGPU, le moteur Rust dessine par WebGL 2. À l'ouverture il traduit ses programmes un par un et attend chaque réponse : quinze secondes dans Safari. Ici on les demande tous, sans rien attendre, et on ne pose les questions qu'à la fin.
//   presser()                     avant d'ouvrir le moteur : ses questions reçoivent une réponse provisoire, ses réglages sont notés
//   devancer(toile, liste)        dès l'arrivée sur la page : les programmes de la première image, relevés d'avance (games/<jeu>/programmes-gl.json, écrit par outils/programmes.mjs), se traduisent pendant les téléchargements ; le moteur retrouve les siens
//   await traduits((faits, tous) => …)      quand tous les programmes sont prêts
//   await premiers(dessiner, dire)          quand ceux de la première image le sont ; rend dans `suite` la promesse des autres, traduits pendant l'accueil. D'ici là, un objet dont le programme manque ne se dessine pas
// Un programme n'est donné à la carte qu'à l'un de ces moments, ou quand le jeu dessine avec : sinon les inutiles passent devant les premiers. Deux programmes au même texte n'en font qu'un : la carte met autant de temps à traduire le second
let avance = null, fait = false, attente = [], voulu = null, souple = false, muet = false, lancer = null, lier = null, cadre = [1, 1];
// `notes` : ce qui attend la traduction d'un programme ; `vrai_` : le programme qui dessine à la place de celui du moteur ; `qui_` : combien s'en servent ; `places_` : ses réglages
const notes = new WeakMap(), voulus = new Set(), faits = new WeakMap(), N = globalThis.ENREGISTRE_GL;
export function presser() {
  const P = globalThis.WebGL2RenderingContext?.prototype; if (!P || fait) return; fait = true; const o = {}; for (const n of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, n); if (typeof d.value === 'function') o[n] = d.value; }
  lancer = (g, p) => { const n = notes.get(p); if (!n || n.parti) return; n.parti = true; for (const s of n.nuances) { s.parti_ = true; o.compileShader.call(g, s); } o.linkProgram.call(g, p); for (const s of n.nuances) if (s.jeter_) o.deleteShader.call(g, s); };
  const noter = (g, p) => { const nuances = p.nuances_ || []; notes.set(p, { suite: [], nuances, pret: false, parti: false, ombre: nuances.every(s => s.ombre_) }); p.vrai_ = p; p.qui_ = 1; p.places_ = new Map(); attente.push([g, p]); return p; };
  const texte = p => JSON.stringify([...(p.nuances_ || []).map(s => s.texte_), p.attributs_ || []]), freres = g => { let m = faits.get(g); if (!m) faits.set(g, m = new Map()); return m; };
  // un programme de la liste : ni le moteur ni son texte ne l'ont encore demandé
  lier = (g, t) => { if (freres(g).has(t)) return null; const [v, f, attributs] = JSON.parse(t), p = g.createProgram(); for (const [sorte, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(sorte); g.shaderSource(h, s); g.attachShader(p, h); g.deleteShader(h); } for (const [i, n] of attributs) g.bindAttribLocation(p, i, n); noter(g, p); p.qui_ = 0; p.cle_ = t; freres(g).set(t, p); return p; };
  // deux jumeaux que le moteur règle autrement : chacun le sien
  const separer = (g, p) => { const q = p.vrai_, l = [...p.dits_]; q.qui_--; noter(g, p); for (const [nom, place, bloc] of l) regler(g, p, nom, place, bloc); };
  const regler = (g, p, nom, place, bloc) => { (p.dits_ ||= []).push([nom, place, bloc]); const q = p.vrai_, deja = q.places_.get(nom); if (deja === place) return; if (deja !== undefined) { p.dits_.pop(); separer(g, p); return regler(g, p, nom, place, bloc); } q.places_.set(nom, place); const f = () => { if (bloc) o.uniformBlockBinding.call(g, q, o.getUniformBlockIndex.call(g, q, nom), place); else o.uniform1i.call(g, o.getUniformLocation.call(g, q, nom), place); }, n = notes.get(q); if (n) n.suite.push(f); else { o.useProgram.call(g, q); f(); } };
  // un objet peut attendre son programme, pas une photo ou une texture peinte une seule fois : elles n'ont pas la forme de l'écran
  const patient = (g, n) => souple && (n.ombre || Math.abs(cadre[0] * g.canvas.height / (cadre[1] * g.canvas.width) - 1) < .04);
  // pose pour de bon les réglages notés d'un programme
  const finir = (g, p) => { const n = notes.get(p); if (!n) return; if (N && !n.pret) N.push([p.cle_, N.ouvert ? 0 : 8]); lancer(g, p); notes.delete(p); if (!o.getProgramParameter.call(g, p, g.LINK_STATUS)) { const e = [o.getProgramInfoLog.call(g, p), ...n.nuances.map(s => o.getShaderInfoLog.call(g, s))].filter(Boolean).join(' '); console.error('Programme refusé :', e); throw new Error('programme refusé : ' + e.slice(0, 200)); } o.useProgram.call(g, p); for (const f of n.suite) f(); };
  const poser = g => { if (!voulu) return; const p = voulu; voulu = null; finir(g, p); o.useProgram.call(g, p); }, vrai = (g, l) => { const q = l.p.vrai_; return l.de === q ? l.vrai : (l.de = q, l.vrai = o.getUniformLocation.call(g, q, l.nom)); };
  P.attachShader = function (p, s) { (p.nuances_ ||= []).push(s); return o.attachShader.call(this, p, s); };
  P.bindAttribLocation = function (p, i, n) { (p.attributs_ ||= []).push([i, n]); return o.bindAttribLocation.call(this, p, i, n); };
  P.shaderSource = function (s, t) { s.texte_ = t; s.ombre_ = /gl_Position/.test(t) || !/\bout\s+(\w+\s+)?vec4/.test(t); return o.shaderSource.call(this, s, t); };
  P.compileShader = function () { }; P.deleteShader = function (s) { if (!s || s.parti_) o.deleteShader.call(this, s); else s.jeter_ = true; };
  P.viewport = function (x, y, l, h) { cadre = [l, h]; return o.viewport.call(this, x, y, l, h); };
  P.linkProgram = function (p) { const t = texte(p), m = freres(this), q = m.get(t); if (q) { p.vrai_ = q; q.qui_++; for (const s of p.nuances_ || []) { s.parti_ = true; if (s.jeter_) o.deleteShader.call(this, s); } } else { noter(this, p); p.cle_ = t; m.set(t, p); } };
  // le moteur rend un programme : le vrai ne part qu'avec le dernier qui s'en sert
  P.deleteProgram = function (p) { const q = p?.vrai_; if (!q) return o.deleteProgram.call(this, p); p.vrai_ = null; if (q !== p) o.deleteProgram.call(this, p); if (--q.qui_ > 0) return; const m = freres(this); if (m.get(q.cle_) === q) m.delete(q.cle_); notes.delete(q); o.deleteProgram.call(this, q); };
  P.getShaderParameter = function (s, q) { return q === this.COMPILE_STATUS ? true : o.getShaderParameter.call(this, s, q); }; P.getShaderInfoLog = function () { return ''; };
  P.getProgramParameter = function (p, q) { const v = p.vrai_ || p; return q === this.LINK_STATUS && notes.has(v) ? true : o.getProgramParameter.call(this, v, q); }; P.getProgramInfoLog = function (p) { const v = p.vrai_ || p; return notes.has(v) ? '' : o.getProgramInfoLog.call(this, v); };
  P.useProgram = function (p) { voulu = null; muet = false; const q = p && (p.vrai_ || p), n = q && notes.get(q); if (n && !n.pret && patient(this, n)) { muet = true; voulus.add(q); } else if (n) voulu = q; else o.useProgram.call(this, q); };
  P.getUniformBlockIndex = function (p, nom) { if (!p.vrai_) return o.getUniformBlockIndex.call(this, p, nom); (p.blocs_ ||= []).push(nom); return p.blocs_.length - 1; };
  P.uniformBlockBinding = function (p, i, place) { if (!p.vrai_) return o.uniformBlockBinding.call(this, p, i, place); regler(this, p, p.blocs_[i], place, true); };
  P.getUniformLocation = function (p, nom) { const q = p.vrai_; if (!q) return o.getUniformLocation.call(this, p, nom); return { p, nom, de: null, vrai: null }; };
  for (const n of Object.keys(o)) if (/^uniform(\d|Matrix)/.test(n)) P[n] = function (l, ...a) { if (n === 'uniform1i' && l?.nom?.startsWith('_group_')) { regler(this, l.p, l.nom, a[0], false); return; } if (muet) return; if (l && l.nom !== undefined) { poser(this); l = vrai(this, l); } else if (voulu) poser(this); return o[n].call(this, l, ...a); };
  for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) P[n] = function (...a) { if (muet) return; if (voulu) poser(this); return o[n].apply(this, a); };
}
const pause = ms => new Promise(r => setTimeout(r, ms));
/** ceux qui ne sont pas encore traduits ; les autres peuvent dessiner */
const restent = L => L.filter(([g, p]) => { const n = g.isProgram(p) && notes.get(p); if (!n || n.pret) return false; if (!g.getProgramParameter(p, g.getExtension('KHR_parallel_shader_compile').COMPLETION_STATUS_KHR)) return true; n.pret = true; return false; });
/** donne ces programmes à la carte et attend ses réponses, sans geler la page */
async function attendre(L, dire) {
  for (const [g, p] of L) if (g.isProgram(p)) lancer(g, p); if (!L[0]?.[0].getExtension('KHR_parallel_shader_compile')) return;
  for (let l = L; l.length;) { l = restent(l); dire?.(L.length - l.length, L.length); if (l.length) await pause(20); }
}
export async function devancer(toile, liste) {
  // les mêmes réglages que le moteur (wgpu) : il recevra ce contexte-ci
  const g = toile.getContext('webgl2', { antialias: false }); if (!g?.getExtension('KHR_parallel_shader_compile')) return; const L = await (await fetch(liste)).json(), t = l => l.map(i => L.lignes[i]).join('\n'), qui = matchMedia('(pointer: coarse)').matches || /[?&]tactile\b/.test(location.search) ? 2 : 1;
  // d'abord ceux que le jeu exige sur-le-champ (8) : une feuille, une texture qu'il peint avant sa première image. Les attendre ici ne fige rien ; là-bas, chacun arrêterait la page
  const faire = l => l.map(([, v, f, a]) => lier(g, JSON.stringify([t(v), t(f), a]))).filter(Boolean).map(p => { lancer(g, p); return [g, p]; }), miens = L.programmes.filter(([q]) => q & qui); avance = attendre(faire(miens.filter(([q]) => q & 8))); faire(miens.filter(([q]) => !(q & 8)));
}
export async function traduits(dire) { const L = attente; attente = []; await attendre(L, dire); }
export async function premiers(dessiner, dire) {
  if (!attente[0]?.[0].getExtension('KHR_parallel_shader_compile')) { await traduits(dire); return {}; }
  await avance; const prendre = () => { const L = attente.filter(([, p]) => voulus.has(p)); attente = attente.filter(([, p]) => !voulus.has(p)); voulus.clear(); if (N && !N.ouvert) for (const [, p] of L) N.push([p.cle_, 0]); return L; };
  // des images pour rien, derrière l'écran d'attente : la première dit quels programmes il faut, les suivantes dessinent avec ceux qui arrivent. La carte finit de préparer un programme au premier dessin : autant que ce soit pendant qu'elle traduit les autres
  let tous = [], muette; try { souple = true; do { dessiner(); muette = voulus.size > 0; const L = prendre(); for (const [g, p] of L) lancer(g, p); tous = [...new Set([...tous, ...L])]; const avant = restent(tous).length; for (let k = 0, n = avant; n && n > avant * .7 && k < 12; k++) { await pause(20); n = restent(tous).length; } dire?.(tous.length - restent(tous).length, tous.length); } while (muette); } catch (e) { souple = false; throw e; }
  if (N) N.ouvert = true; return { suite: (async () => { try { while (attente.length) { const L = prendre(); await attendre(L.length ? L : attente.splice(0, 4)); } } finally { souple = false; } })() }; // dans un objet : rendue nue, elle serait attendue
}
