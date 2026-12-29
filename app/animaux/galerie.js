// La galerie : les animaux tels que le moteur Rust de Paf les dessine, avec ses formes, ses matières, sa lumière et ses gestes. Espèces, couleurs, tenues et gestes sont demandés au moteur (outils/scene-test/moteur/src/paf/vitrine.rs) :
// dès que `outils/scene-test/web/construire.mjs` refait games/paf/rust/, cette page montre la nouvelle version, sans rien changer ici.
// Sert à la page « La galerie » du site et à « Les animaux » dans l'application. Sans WebGPU, animaux.js montre les modèles en JavaScript avec les mêmes boutons.
import { charger } from '../../games/paf/rust/charger.js';
import { nom } from './noms.js';
const $ = i => document.getElementById(i), borne = (v, a, b) => Math.max(a, Math.min(b, v)), doigt = matchMedia('(pointer: coarse)').matches, calme = matchMedia('(prefers-reduced-motion: reduce)').matches, VIGNETTE = 128;
const VUES = { entier: ['Entier', .82, 4.5], visage: ['Visage', 1.2, 2.1], raquette: ['Raquette', .85, 2.4], pieds: ['Pieds', .2, 2] }, FONDS = { mer: ['Bord de mer', undefined], ciel: ['Fond bleu', '#7f95e8'], sable: ['Fond clair', '#f3e6d2'], nuit: ['Fond sombre', '#232a52'] };

async function ouvrir() {
  const vue = $('vue'), toile = document.createElement('canvas'), taille = () => { const l = vue.clientWidth || 300, h = vue.clientHeight || 300, r = Math.min(devicePixelRatio, 2, Math.sqrt((doigt ? 1.6e6 : 3.1e6) / (l * h))) * finesse; return [Math.max(1, Math.floor(l * r)), Math.max(1, Math.floor(h * r))]; }; let finesse = 1; [toile.width, toile.height] = taille();
  let j; try { j = await charger(toile); j.avancer(0, 0); } catch (e) { toile.remove(); throw e; }
  const C = JSON.parse(j.catalogue()), G = C.gestes.map(g => g[0]), E = { espece: C.especes[0], geste: 'repos', vue: 'entier', lumiere: 'mer', tenue: C.tenues[0][0], camp: C.camps[0] };
  try { Object.assign(E, JSON.parse(localStorage.getItem('recre:galerie')) || {}); } catch { /* stockage indisponible */ } const demande = decodeURIComponent(location.hash.slice(1)); if (C.especes.includes(demande)) E.espece = demande;
  for (const [k, L] of [['espece', C.especes], ['geste', G], ['vue', Object.keys(VUES)], ['lumiere', Object.keys(FONDS)], ['tenue', C.tenues.map(t => t[0])], ['camp', C.camps]]) if (!L.includes(E[k])) E[k] = L[0];
  const garder = () => { try { localStorage.setItem('recre:galerie', JSON.stringify(E)); } catch { /* stockage indisponible */ } }, exposer = () => j.exposer(C.especes.indexOf(E.espece), C.camps.indexOf(E.camp), E.tenue === 'visiere');
  const cible = { a: .45, b: .1, d: VUES[E.vue][2], y: VUES[E.vue][1] }, vu = { ...cible }, dessiner = dt => j.montrer(dt, G.indexOf(E.geste), vu.a, vu.b, vu.d, vu.y, FONDS[E.lumiere][1]);
  exposer(); dessiner(0); await j.attendre(); if (j.perdue) { toile.remove(); throw new Error(j.perdue); } vue.prepend(toile);

  /* tourner, approcher : souris, doigts, clavier */
  const doigts = new Map(), zoomer = k => { cible.d = borne(cible.d * k, 1.3, 8); }; let ecart = 0, touche = false;
  vue.addEventListener('pointerdown', e => { if (e.target.closest('a, button')) return; vue.setPointerCapture(e.pointerId); doigts.set(e.pointerId, [e.clientX, e.clientY]); ecart = 0; touche = true; });
  vue.addEventListener('pointermove', e => { const p = doigts.get(e.pointerId); if (!p) return; const [x, y] = p; doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size === 1) { cible.a -= (e.clientX - x) * .009; if (getComputedStyle(vue).touchAction === 'none' || e.pointerType === 'mouse') cible.b = borne(cible.b + (e.clientY - y) * .006, -.12, 1.3); } else { const [a, b] = [...doigts.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ecart) zoomer(ecart / l); ecart = l; } });
  for (const n of ['pointerup', 'pointercancel']) vue.addEventListener(n, e => { doigts.delete(e.pointerId); ecart = 0; });
  vue.addEventListener('wheel', e => { if (vue.dataset.page && !e.ctrlKey && document.activeElement !== vue) return; e.preventDefault(); zoomer(Math.exp(e.deltaY * .0012)); }, { passive: false }); // dans une page qui défile, la molette ne sert qu'une fois l'animal touché
  vue.addEventListener('keydown', e => { const k = { ArrowLeft: () => { cible.a -= .2; }, ArrowRight: () => { cible.a += .2; }, ArrowUp: () => { cible.b = borne(cible.b + .12, -.12, 1.3); }, ArrowDown: () => { cible.b = borne(cible.b - .12, -.12, 1.3); }, '+': () => zoomer(.9), '-': () => zoomer(1.1) }[e.key]; if (k) { e.preventDefault(); touche = true; k(); } });

  /* boutons */
  const rangee = (id, L, cle, fait) => { const B = L.map(([v, titre]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = titre; b.onclick = () => { E[cle] = v; garder(); marquer(); fait(); }; return [v, b]; }), marquer = () => { for (const [v, b] of B) b.setAttribute('aria-pressed', v === E[cle]); }; $(id).replaceChildren(...B.map(x => x[1])); marquer(); return B; }, rien = () => { }, titrer = () => { const t = $('qui'); if (t) t.textContent = nom(E.espece); };
  const especes = rangee('especes', C.especes.map(e => [e, nom(e)]), 'espece', () => { exposer(); titrer(); if (vue.dataset.page) history.replaceState(null, '', '#' + E.espece); }); for (const [, b] of especes) b.prepend(document.createElement('i')); titrer();
  rangee('gestes', C.gestes, 'geste', rien); rangee('vues', Object.entries(VUES).map(([k, v]) => [k, v[0]]), 'vue', () => { [, cible.y, cible.d] = VUES[E.vue]; }); rangee('lumieres', Object.entries(FONDS).map(([k, v]) => [k, v[0]]), 'lumiere', rien); rangee('tenues', C.tenues, 'tenue', exposer);
  for (const [c, b] of rangee('camps', C.camps.map(c => [c, '']), 'camp', exposer)) { b.style.background = c; b.setAttribute('aria-label', 'Couleur ' + (C.camps.indexOf(c) + 1)); }

  /* les têtes, une par une, pour ne rien bloquer */
  const reste = especes.map((x, i) => [i, x[1]]); let occupe = false; async function vignette() { if (occupe || !reste.length) return; occupe = true; const [i, b] = reste.shift(); try { const d = await j.vignette(i, VIGNETTE, '#cfd6fa'), c = document.createElement('canvas'); c.width = c.height = VIGNETTE; c.getContext('2d').putImageData(new ImageData(d, VIGNETTE, VIGNETTE), 0, 0); b.querySelector('i').replaceWith(c); } catch (e) { console.warn(e); } occupe = false; }

  /* à chaque image ; rien quand la page est cachée ou l'animal hors de l'écran. Trop lent : l'image se calcule plus petite */
  let der = 0, visible = true, lentes = 0; new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(vue);
  const image = dt => { const [l, h] = taille(); if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; j.tailler(l, h); } if (!touche && !calme) cible.a = .45 + Math.sin(performance.now() / 4200) * .35; const k = 1 - Math.exp(-dt * 12); for (const c in vu) vu[c] += (cible[c] - vu[c]) * k; dessiner(dt); };
  function boucle(m) { requestAnimationFrame(boucle); const brut = (m - der) / 1000 || 0, dt = Math.min(.05, brut); der = m; if (!visible || window.galerie?.off) return; if (j.perdue) { window.galerie = { off: true }; const p = document.createElement('p'); p.id = 'charge'; p.textContent = 'L\'image s\'est arrêtée. Recharge la page pour la retrouver.'; vue.append(p); toile.remove(); return; } image(dt); vignette(); if (brut < .2 && !reste.length) { lentes = Math.max(0, lentes + (brut > .024 ? 1 : -1)); if (lentes > 90 && finesse > .5) { finesse *= .82; lentes = 0; } } }
  requestAnimationFrame(boucle); document.documentElement.dataset.moteur = 'rust';
  if (/[?&]test/.test(location.search)) window.galerie = { off: false, E, C, cible, vu, j, get reste() { return reste.length + occupe; }, async figer(n = 1) { this.off = true; touche = true; Object.assign(vu, cible); for (let i = 0; i < n; i++) { image(1 / 60); if (i % 2) await j.attendre(); } await j.attendre(); } };
}
/** les animaux du moteur Rust ; à défaut, ceux en JavaScript, avec les mêmes boutons */
export async function lancer() {
  if (!/[?&]atelier/.test(location.search)) try { return await ouvrir(); } catch (e) { console.warn('Galerie : moteur Rust indisponible, modèles en JavaScript.', e); }
  await import('./animaux.js'); document.documentElement.dataset.moteur = 'js';
}
