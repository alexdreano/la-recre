// Ouvre le moteur Rust sur une toile, dans un navigateur : pour le jeu (jeu.js) et pour la galerie (app/animaux/galerie.js).
// wgpu réclame à l'appareil la liste complète des limites, noms récents compris ; un navigateur qui n'en connaît pas un, ou offre 15 au lieu de 16, refuse tout. Paf tient dans les limites d'origine : ne rien réclamer
function sansReclamer() { const A = globalThis.GPUAdapter?.prototype, f = A?.requestDevice; if (!f || f.simple) return; A.requestDevice = function (d) { const { requiredLimits, ...reste } = d || {}; return f.call(this, reste); }; A.requestDevice.simple = true; }
// Au premier démarrage, chaque programme graphique doit être traduit pour la carte. wgpu les demande un par un, à la suite : dix secondes et plus. Ici on les demande tous ensemble ; le moteur reçoit un jeton, échangé contre le vrai programme au moment de dessiner
let attendus = null; const jetons = new WeakMap();
function ensemble() {
  const A = globalThis.GPUDevice?.prototype, P = globalThis.GPURenderPassEncoder?.prototype, un = A?.createRenderPipeline, prendre = P?.setPipeline; if (!un || !A.createRenderPipelineAsync || !prendre || un.simple) return;
  A.createRenderPipeline = function (d) { if (!attendus || d.layout === 'auto') return un.call(this, d); /* « auto » : interrogé aussitôt créé */ const v = { vrai: null, faire: () => un.call(this, d) }, jeton = {}; jetons.set(jeton, v); const p = this.createRenderPipelineAsync(d).then(t => { v.vrai = t; }); p.catch(() => { }); attendus.push(p); return jeton; }; A.createRenderPipeline.simple = true;
  P.setPipeline = function (t) { const v = jetons.get(t); return prendre.call(this, v ? v.vrai ||= v.faire() : t); };
}
/** `scene` : paf.bin, le terrain entier, ou animaux.bin, les animaux seuls, pour la galerie */
export async function charger(toile, scene = 'paf.bin') { if (!navigator.gpu) throw new Error('pas de WebGPU'); const [b, M] = await Promise.all([fetch(new URL(scene, import.meta.url)).then(r => { if (!r.ok) throw new Error(scene + ' : ' + r.status); return r.arrayBuffer(); }), import('./moteur.js').then(async M => { sansReclamer(); ensemble(); await M.default(); return M; })]);
  // une panne dans le moteur ne revient pas à celui qui l'appelle : sans cette écoute, on attendrait pour rien
  let entendre; const panne = new Promise((_, non) => { entendre = e => { const x = e.reason ?? e.error; if (/moteur/.test((e.filename || '') + x?.stack)) non(new Error('panne du moteur : ' + (x?.message || e.message))); }; }); panne.catch(() => { }); for (const n of ['error', 'unhandledrejection']) addEventListener(n, entendre);
  const miens = attendus = [], ouvrir = async () => { const j = await M.Jeu.ouvrir(toile, new Uint8Array(b)); attendus = null; await Promise.all(miens); return j; };
  try { return await Promise.race([ouvrir(), panne]); } finally { attendus = null; for (const n of ['error', 'unhandledrejection']) removeEventListener(n, entendre); }
}
