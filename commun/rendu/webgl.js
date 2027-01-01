// Sans WebGPU, le moteur Rust dessine par WebGL 2. À l'ouverture il traduit ses programmes un par un et attend chaque réponse : quinze secondes dans Safari. Ici on les demande tous, sans rien attendre, et on ne pose les questions qu'à la fin.
//   presser()                     avant d'ouvrir le moteur : ses questions reçoivent une réponse provisoire, ses réglages sont notés
//   await traduits((faits, tous) => …)      quand tous les programmes sont prêts
//   await premiers(dessiner, dire)          quand ceux de la première image le sont ; rend dans `suite` la promesse des autres, traduits pendant l'accueil. D'ici là, un objet dont le programme manque ne se dessine pas
// Un programme n'est donné à la carte qu'à l'un de ces moments, ou quand le jeu dessine avec : sinon les inutiles passent devant les premiers
let fait = false, attente = [], voulu = null, souple = false, muet = false, lancer = null, cadre = [1, 1]; const notes = new WeakMap(), voulus = new Set();
export function presser() {
  const P = globalThis.WebGL2RenderingContext?.prototype; if (!P || fait) return; fait = true; const o = {}; for (const n of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, n); if (typeof d.value === 'function') o[n] = d.value; }
  lancer = (g, p) => { const n = notes.get(p); if (!n || n.parti) return; n.parti = true; for (const s of n.nuances) { s.parti_ = true; o.compileShader.call(g, s); } o.linkProgram.call(g, p); for (const s of n.nuances) if (s.jeter_) o.deleteShader.call(g, s); };
  // un objet peut attendre son programme, pas une photo ou une texture peinte une seule fois : elles n'ont pas la forme de l'écran
  const patient = (g, n) => souple && (n.ombre || Math.abs(cadre[0] * g.canvas.height / (cadre[1] * g.canvas.width) - 1) < .04);
  // pose pour de bon les réglages notés d'un programme
  const finir = (g, p) => { const n = notes.get(p); if (!n) return; lancer(g, p); notes.delete(p); if (!o.getProgramParameter.call(g, p, g.LINK_STATUS)) { const e = [o.getProgramInfoLog.call(g, p), ...n.nuances.map(s => o.getShaderInfoLog.call(g, s))].filter(Boolean).join(' '); console.error('Programme refusé :', e); throw new Error('programme refusé : ' + e.slice(0, 200)); } o.useProgram.call(g, p); for (const f of n.suite) f(); };
  const poser = g => { if (!voulu) return; const p = voulu; voulu = null; finir(g, p); o.useProgram.call(g, p); }, vrai = (g, l) => l.vrai === undefined ? l.vrai = o.getUniformLocation.call(g, l.p, l.nom) : l.vrai;
  P.attachShader = function (p, s) { (p.nuances_ ||= []).push(s); return o.attachShader.call(this, p, s); };
  P.shaderSource = function (s, t) { s.ombre_ = /gl_Position/.test(t) || !/\bout\s+(\w+\s+)?vec4/.test(t); return o.shaderSource.call(this, s, t); };
  P.compileShader = function () { }; P.deleteShader = function (s) { if (!s || s.parti_) o.deleteShader.call(this, s); else s.jeter_ = true; };
  P.viewport = function (x, y, l, h) { cadre = [l, h]; return o.viewport.call(this, x, y, l, h); };
  P.linkProgram = function (p) { const nuances = p.nuances_ || []; notes.set(p, { suite: [], nuances, pret: false, parti: false, ombre: nuances.every(s => s.ombre_) }); attente.push([this, p]); };
  P.getShaderParameter = function (s, q) { return q === this.COMPILE_STATUS ? true : o.getShaderParameter.call(this, s, q); }; P.getShaderInfoLog = function () { return ''; };
  P.getProgramParameter = function (p, q) { return q === this.LINK_STATUS && notes.has(p) ? true : o.getProgramParameter.call(this, p, q); }; P.getProgramInfoLog = function (p) { return notes.has(p) ? '' : o.getProgramInfoLog.call(this, p); };
  P.useProgram = function (p) { voulu = null; muet = false; const m = p && notes.get(p); if (m && !m.pret && patient(this, m)) { muet = true; voulus.add(p); } else if (m) voulu = p; else o.useProgram.call(this, p); };
  P.getUniformBlockIndex = function (p, nom) { const n = notes.get(p); if (!n) return o.getUniformBlockIndex.call(this, p, nom); (n.blocs ||= []).push(nom); return n.blocs.length - 1; };
  P.uniformBlockBinding = function (p, i, place) { const n = notes.get(p); if (!n) return o.uniformBlockBinding.call(this, p, i, place); const nom = n.blocs[i]; n.suite.push(() => o.uniformBlockBinding.call(this, p, o.getUniformBlockIndex.call(this, p, nom), place)); };
  P.getUniformLocation = function (p, nom) { return notes.has(p) ? { p, nom, vrai: undefined } : o.getUniformLocation.call(this, p, nom); };
  for (const n of Object.keys(o)) if (/^uniform(\d|Matrix)/.test(n)) P[n] = function (l, ...a) { if (muet) return; if (l && l.nom !== undefined) { const m = notes.get(l.p); if (m && voulu === l.p && n === 'uniform1i') { m.suite.push(() => o[n].call(this, vrai(this, l), ...a)); return; } poser(this); l = vrai(this, l); } else if (voulu) poser(this); return o[n].call(this, l, ...a); };
  for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) P[n] = function (...a) { if (muet) return; if (voulu) poser(this); return o[n].apply(this, a); };
}
/** donne ces programmes à la carte et attend ses réponses, sans geler la page */
async function attendre(L, dire) {
  for (const [g, p] of L) if (g.isProgram(p)) lancer(g, p); const X = L[0]?.[0].getExtension('KHR_parallel_shader_compile'); if (!X) return; let reste = L;
  while (reste.length) { reste = reste.filter(([g, p]) => { if (!g.isProgram(p)) return false; const n = notes.get(p); if (!n) return false; if (!g.getProgramParameter(p, X.COMPLETION_STATUS_KHR)) return true; n.pret = true; return false; }); dire?.(L.length - reste.length, L.length); if (reste.length) await new Promise(r => setTimeout(r, 30)); }
}
export async function traduits(dire) { const L = attente; attente = []; await attendre(L, dire); }
export async function premiers(dessiner, dire) {
  if (!attente[0]?.[0].getExtension('KHR_parallel_shader_compile')) { await traduits(dire); return {}; }
  // une première image pour rien dit lesquels il faut ; une seconde, avec eux, rattrape ce qui en dépendait
  const prendre = () => { const L = attente.filter(([, p]) => voulus.has(p)); attente = attente.filter(([, p]) => !voulus.has(p)); voulus.clear(); return L; };
  try { souple = true; for (let k = 0; k < 2; k++) { dessiner(); const L = prendre(); if (!L.length) break; await attendre(L, k ? null : dire); } } catch (e) { souple = false; throw e; }
  return { suite: (async () => { try { while (attente.length) { const L = prendre(); await attendre(L.length ? L : attente.splice(0, 4)); } } finally { souple = false; } })() }; // dans un objet : rendue nue, elle serait attendue
}
