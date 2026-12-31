// La page d'un jeu écrit en Rust sur le socle commun (outils/scene-test/vivant) : elle ouvre le moteur, règle la taille de l'image, fait tourner la boucle. Au jeu : ses fiches, ses touches, ses sons.
//   const { moteur, toile } = await ouvrirScene(root, { module, dossier, tactile })      module : ce qui importe rust/moteur.js ; dossier : l'adresse de rust/
//   const vue = piloter(root, moteur, toile, { image(dt) {…}, arret: () => en pause, densite: 1.5 })      image : une fois par image, avant le dessin ; elle appelle moteur.avancer
import { charger, journal, guetter } from './moteur.js';
import { entre } from './attente.js';
import { creerFinesse } from './finesse.js';
const ECHELLE = +(/[?&]echelle=([\d.]+)/.exec(location.search)?.[1] || 0), mesure = (root, densite, k = 1) => { const r = Math.min(devicePixelRatio || 1, densite) * k; return [Math.max(1, Math.floor((root.clientWidth || innerWidth) * r)), Math.max(1, Math.floor((root.clientHeight || innerHeight) * r)), r]; };
// WebGPU, sinon WebGL 2 : le même jeu dans un second module, `secours.js`, qu'on ne télécharge que là. ?moteur=webgl le force
const force = /[?&]moteur=webgl(&|$)/.test(location.search), carte = async () => { try { return !!await navigator.gpu?.requestAdapter(); } catch { return false; } };
export async function ouvrirScene(root, { module, dossier, tactile, densite = 1.5, classe = 'Jeu' }) {
  const ouvrir = async webgl => {
    const toile = document.createElement('canvas'); root.prepend(toile); [toile.width, toile.height] = mesure(root, densite); entre(.125, .6);
    try { const perte = new Promise((_, non) => guetter(non)); perte.catch(() => { }); const moteur = await Promise.race([charger(toile, { moteur: webgl ? () => import(new URL('secours.js', dossier)) : module, fichier: new URL(tactile ? 'leger.bin' : 'complet.bin', dossier), classe, plus: [!!tactile], webgl }), perte]); if (webgl) document.documentElement.dataset.dessin = 'webgl'; return { moteur, toile }; } catch (e) { toile.remove(); throw new Error(`${e?.message || e} ${journal()}`, { cause: e }); } finally { guetter(null); }
  };
  if (force || !await carte()) return ouvrir(true); try { return await ouvrir(false); } catch (e) { console.warn('WebGPU n\'a pas suffi, essai avec WebGL 2.', e); return ouvrir(true); }
}
export function piloter(root, moteur, toile, { image, arret = () => false, densite = 1.5, tactile = false }) {
  let raf = 0, avant = 0, k = 1, aTailler = true, mort = false; const finesse = creerFinesse(v => { k = v; aTailler = true; }), retailler = () => { aTailler = true; }; addEventListener('resize', retailler);
  const tailler = () => { const [l, h, r] = mesure(root, densite, k); if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; moteur.tailler(l, h); } moteur.fenetre?.(root.clientWidth || innerWidth, root.clientHeight || innerHeight); moteur.densite?.(r); moteur.soigner(ECHELLE || Math.min(1, Math.max(.67, 1.25 / r)), tactile); };
  function boucle(t) {
    if (mort) return; raf = requestAnimationFrame(boucle); const dt = Math.min(.04, Math.max(0, (t - avant) / 1000)); avant = t; const calme = arret(); if (calme && !aTailler) return; /* en pause, rien ne se calcule */ if (aTailler) { aTailler = false; tailler(); } image(calme ? 0 : dt); moteur.dessiner(); finesse.image(t, !calme);
    if (moteur.perdue) { mort = true; const f = () => document.hidden ? document.addEventListener('visibilitychange', f, { once: true }) : location.reload(); setTimeout(f, 300); } // la carte graphique a oublié la scène (téléphone en veille)
  }
  const o = { partir() { cancelAnimationFrame(raf); mort = false; avant = performance.now(); raf = requestAnimationFrame(boucle); }, arreter() { cancelAnimationFrame(raf); }, reprendre() { avant = performance.now(); }, detruire() { mort = true; cancelAnimationFrame(raf); removeEventListener('resize', retailler); toile.remove(); } };
  tailler(); aTailler = false; image(0); moteur.dessiner(); return o;
}
// une position de la souris ou du doigt, de −1 à 1 vers la droite et le haut
export const surImage = (root, x, y) => { const r = root.getBoundingClientRect(); return [(x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2]; };
