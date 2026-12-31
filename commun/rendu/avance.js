// À la toute première visite d'un jeu, l'appareil traduit ses programmes graphiques pour sa carte : sur iPhone, un tiers de seconde chacun, même le plus petit, et un jeu en a de cinquante à cent. Le jeu les demande au fil de sa préparation, souvent un seul à la fois. Ici, on les demande tous ensemble dès l'ouverture de la page, pendant que le reste arrive ; le système garde les traductions, et le jeu les trouve prêtes.
//   avancer('dring', tactile)      une fois par version du jeu ; n'échoue jamais : sans la liste, le jeu demande lui-même ses programmes, comme avant
//   avancerTous(['dring', …], tactile)      depuis la liste des jeux, pendant qu'on choisit (portail/avance.js)
// Les listes (commun/rendu/programmes/<jeu>.bin) sont relevées dans le vrai jeu : node outils/programmes.mjs [jeu…], après un changement de matières ou de moteur. Une liste périmée ne casse rien : elle fait seulement gagner moins.
import { VERSIONS } from './programmes/versions.js';
export const lente = typeof globalThis.webkitConvertPointFromNodeToPage === 'function'; // Safari et l'application iPhone ; ailleurs, la traduction ne prend presque rien
const lire = async f => { const r = await fetch(new URL(`./programmes/${f}.bin`, import.meta.url)); if (!r.ok) return null; return new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).json(); };
export async function avancer(jeu, tactile, { garder = true, dire, doux = false } = {}) {
  const cle = `recre:programmes:${jeu}`; try {
    if (!lente || !VERSIONS[jeu] || !navigator.gpu || !globalThis.DecompressionStream || /[?&]avance=0/.test(location.search)) return; let fait; try { fait = localStorage.getItem(cle); } catch { /* stockage indisponible */ } if (fait === VERSIONS[jeu] && garder) return;
    const carte = navigator.gpu.requestAdapter().then(a => a?.requestDevice()), L = await lire(jeu); if (!L) return;
    const app = await carte; if (!app) return; app.addEventListener('uncapturederror', e => e.preventDefault()); const G = L.groupes.map(d => app.createBindGroupLayout(d)), P = L.plans.map(l => app.createPipelineLayout({ bindGroupLayouts: l.map(i => i < 0 ? null : G[i]) })), M = [], module = i => M[i] ||= app.createShaderModule({ code: L.modules[i] });
    // tous d'un coup, le système en traduit plusieurs à la fois ; le jeu attend ceux de sa première image, car il en réclame certains un par un, en s'arrêtant à chacun. Les ombres portées suivent, sans l'attendre
    const demander = t => app.createRenderPipelineAsync({ ...t.d, layout: t.plan < 0 ? 'auto' : P[t.plan], vertex: { ...t.d.vertex, module: module(t.vs) }, ...(t.d.fragment ? { fragment: { ...t.d.fragment, module: module(t.fs) } } : {}) }).catch(() => { }).then(() => { dire?.(++faits, F.length); }), F = L.tuyaux.filter(t => t.q & (tactile ? 1 : 2)), porte = t => t.d.vertex.entryPoint === 'vsOmbre'; let faits = 0;
    // depuis la liste des jeux : quatre à la fois, sans se presser, et la liste s'arrête dès que la page se cache
    if (doux) { const file = [...F]; await Promise.all([0, 1, 2, 3].map(async () => { while (file.length && !document.hidden) await demander(file.shift()); })); const tout = !file.length; if (tout) try { localStorage.setItem(cle, VERSIONS[jeu]); } catch { /* stockage indisponible */ } app.destroy(); return tout; }
    await Promise.all(F.filter(t => !porte(t)).map(demander)); Promise.all(F.filter(porte).map(demander)).then(() => { try { localStorage.setItem(cle, VERSIONS[jeu]); } catch { /* stockage indisponible */ } app.destroy(); });
  } catch { /* le jeu fera sans */ }
}

let presse = null; export const presser = jeu => { presse = jeu; };
export async function avancerTous(jeux, tactile) { const file = [...jeux]; while (file.length) { if (presse) { const i = file.indexOf(presse); if (i > 0) file.unshift(...file.splice(i, 1)); presse = null; } if (document.hidden) await new Promise(ok => document.addEventListener('visibilitychange', ok, { once: true })); else { const j = file.shift(); if (await avancer(j, tactile, { doux: true }) === false) file.unshift(j); await new Promise(ok => setTimeout(ok, 150)); } } }
