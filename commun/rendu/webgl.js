// Sans WebGPU, le moteur Rust dessine par WebGL 2. À l'ouverture il traduit ses programmes un par un et attend chaque réponse : quinze secondes dans Safari. Ici on les demande tous, sans rien attendre, et on ne pose les questions qu'à la fin.
//   presser()                     avant d'ouvrir le moteur : ses questions reçoivent une réponse provisoire, ses réglages sont notés
//   await traduits((faits, tous) => …)      quand tous les programmes sont prêts
let fait = false, attente = [], voulu = null; const notes = new WeakMap();
export function presser() {
  const P = globalThis.WebGL2RenderingContext?.prototype; if (!P || fait) return; fait = true; const o = {}; for (const n of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, n); if (typeof d.value === 'function') o[n] = d.value; }
  // pose pour de bon les réglages notés d'un programme
  const finir = (g, p) => { const n = notes.get(p); if (!n) return; notes.delete(p); if (!o.getProgramParameter.call(g, p, g.LINK_STATUS)) { const e = [o.getProgramInfoLog.call(g, p), ...n.nuances.map(s => o.getShaderInfoLog.call(g, s))].filter(Boolean).join(' '); console.error('Programme refusé :', e); throw new Error('programme refusé : ' + e.slice(0, 200)); } o.useProgram.call(g, p); for (const f of n.suite) f(); };
  const poser = g => { if (!voulu) return; const p = voulu; voulu = null; finir(g, p); o.useProgram.call(g, p); }, vrai = (g, l) => l.vrai === undefined ? l.vrai = o.getUniformLocation.call(g, l.p, l.nom) : l.vrai;
  P.attachShader = function (p, s) { (p.nuances_ ||= []).push(s); return o.attachShader.call(this, p, s); };
  P.linkProgram = function (p) { o.linkProgram.call(this, p); notes.set(p, { suite: [], nuances: p.nuances_ || [] }); attente.push([this, p]); };
  P.getShaderParameter = function (s, q) { return q === this.COMPILE_STATUS ? true : o.getShaderParameter.call(this, s, q); }; P.getShaderInfoLog = function () { return ''; };
  P.getProgramParameter = function (p, q) { return q === this.LINK_STATUS && notes.has(p) ? true : o.getProgramParameter.call(this, p, q); }; P.getProgramInfoLog = function (p) { return notes.has(p) ? '' : o.getProgramInfoLog.call(this, p); };
  P.useProgram = function (p) { voulu = null; if (p && notes.has(p)) voulu = p; else o.useProgram.call(this, p); };
  P.getUniformBlockIndex = function (p, nom) { const n = notes.get(p); if (!n) return o.getUniformBlockIndex.call(this, p, nom); (n.blocs ||= []).push(nom); return n.blocs.length - 1; };
  P.uniformBlockBinding = function (p, i, place) { const n = notes.get(p); if (!n) return o.uniformBlockBinding.call(this, p, i, place); const nom = n.blocs[i]; n.suite.push(() => o.uniformBlockBinding.call(this, p, o.getUniformBlockIndex.call(this, p, nom), place)); };
  P.getUniformLocation = function (p, nom) { return notes.has(p) ? { p, nom, vrai: undefined } : o.getUniformLocation.call(this, p, nom); };
  for (const n of Object.keys(o)) if (/^uniform(\d|Matrix)/.test(n)) P[n] = function (l, ...a) { if (l && l.nom !== undefined) { const m = notes.get(l.p); if (m && voulu === l.p && n === 'uniform1i') { m.suite.push(() => o[n].call(this, vrai(this, l), ...a)); return; } poser(this); l = vrai(this, l); } else if (voulu) poser(this); return o[n].call(this, l, ...a); };
  for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) P[n] = function (...a) { if (voulu) poser(this); return o[n].apply(this, a); };
}
export async function traduits(dire) {
  const L = attente; attente = []; const X = L[0]?.[0].getExtension('KHR_parallel_shader_compile'); if (!X) return; let reste = L.map(([g, p]) => [g, p]);
  while (reste.length) { reste = reste.filter(([g, p]) => g.isProgram(p) && !g.getProgramParameter(p, X.COMPLETION_STATUS_KHR)); dire?.(L.length - reste.length, L.length); if (reste.length) await new Promise(r => setTimeout(r, 30)); }
}
