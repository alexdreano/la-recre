// Le théâtre de « Bim » : il réunit un lieu, deux animaux, un duel et sa mise en scène, fait avancer les règles à pas fixe et dessine une ou deux vues.
import { THREE, V, borne } from './formes.js';
import { DT, DUELS, creer } from './regles.js';
import { Bete, tirage } from './betes.js';
import { creerEffets } from './effets.js';
import { MISES1, coupe } from './duels-1.js';
import { MISES2 } from './duels-2.js';
const MISES = { ...MISES1, ...MISES2 }, RIEN = [{ g: false, d: false }, { g: false, d: false }];

export function creerTheatre(M, leger) {
  const { S } = M, fx = creerEffets(S, leger), betes = []; let D = null, mise = null, G = null, id = null, reste = 0, memo = [{}, {}], net = 20, noms = [], neuf = true;
  const jeter = o => { o.removeFromParent(); o.traverse(m => { m.geometry?.dispose?.(); for (const q of [].concat(m.material || [])) { if (q.map && q.map !== M.lueur) q.map.dispose(); q.dispose?.(); } }); };
  function vider() { mise?.jeter?.(); if (G) jeter(G); G = null; mise = null; D = null; fx.vide(); }
  function monter(m, lieu, coin) {
    vider(); const l = M.aller(lieu, coin); G = new THREE.Group(); S.add(G);
    for (const b of betes) { b.g.position.set(0, 0, 0); b.g.rotation.set(0, 0, 0); b.g.visible = true; }
    const eau = (geo, y, a, b, o) => { const e = M.eau(l, geo, y, a, b, o); G.add(e); return e; }, mk = (geo, mat, x = 0, y = 0, z = 0, ombre = true, par = G) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = ombre; o.receiveShadow = true; par.add(o); return o; };
    mise = m.monter({ g: G, mk, eau, betes, fx, leger, lueur: M.lueur }); neuf = true; reste = 0; memo = [{}, {}];
  }
  return {
    fx, betes, DUELS, get D() { return D; }, get id() { return id; }, get mise() { return mise; }, get noms() { return noms; },
    equipe(force) { for (const b of betes) jeter(b.g); noms = tirage(force); betes.length = 0; noms.forEach((n, i) => { const b = new Bete(n, i, leger); S.add(b.g); betes.push(b); }); if (M.finesse < 1) this.finesse(M.finesse); return noms; },
    // le portrait d'un joueur, pour les capsules : la vraie tête, photographiée
    portrait(i) { const b = betes[i], { R } = M, c = document.createElement('canvas'), n = 256; c.width = c.height = 128; const s = new THREE.Scene(), k = new THREE.PerspectiveCamera(26, 1, .1, 30), p = b.g.parent, P = b.g.position.clone(), Q = b.g.quaternion.clone(), v = b.g.visible, w = V(); s.background = new THREE.Color(['#ffb9a4', '#a4e8ee'][i]); s.environment = S.environment; s.environmentIntensity = .6; const l = new THREE.DirectionalLight('#fff4e4', 2.6), h = new THREE.HemisphereLight('#ffffff', '#ffd0c0', 1.5); l.position.set(-3, 5, 6); s.add(l, h, b.g); b.g.position.set(0, 0, 0); b.g.rotation.set(0, i ? -.35 : .35, 0); b.g.visible = true; for (let j = 0; j < 40; j++) b.anime(1 / 30, { humeur: null, calme: 1 }); s.updateMatrixWorld(true); b.tete.getWorldPosition(w); k.position.set(0, w.y + .32, 2.75); k.lookAt(0, w.y + .1, 0);
      const r = R.getPixelRatio(); R.setPixelRatio(1); R.setSize(n, n, false); R.setRenderTarget(null); const f = S.fog; R.render(s, k); void f; c.getContext('2d').drawImage(R.domElement, 0, 0, n, n, 0, 0, 128, 128); R.setPixelRatio(r); M.taille(); p.add(b.g); b.g.position.copy(P); b.g.quaternion.copy(Q); b.g.visible = v; return c; },
    finesse(k) { for (const b of betes) b.finesse(k); },
    ouvrir(q, graine = Math.random() * 1e9 | 0) { id = q; monter(MISES[q], DUELS[q].lieu, q === 'luge' ? 'pente' : q === 'sacs' ? 'piste' : 'place'); D = creer(q, graine); mise.debut?.(); return D; },
    // recommence le même duel sans rien reconstruire
    rejouer(graine = Math.random() * 1e9 | 0) { D = creer(id, graine); reste = 0; memo = [{}, {}]; neuf = true; fx.vide(); mise.debut?.(); return D; },
    coupe(v) { id = 'coupe'; monter(coupe, 'fete', 'place'); mise.debut(v); }, get etapeCoupe() { return id === 'coupe' ? mise.etape : 0; },
    robot: (i, n) => D.robot(i, n, memo[i]),
    // avance les règles ; boutons(i) rend { g, d } à chaque pas ; rend ce qui vient de se passer
    avance(dt, boutons) { const L = []; if (!D) return L; reste = Math.min(reste + dt, .2); while (reste >= DT && !D.fini) { reste -= DT; D.pas(DT, boutons ? [boutons(0), boutons(1)] : RIEN); } if (D.fini) reste = 0; while (D.ev.length) { const e = D.ev.shift(); L.push(e); if (e.q !== 'point' || mise.evt.length) mise.evt(e, D); } return L; },
    anime(dt, T) { mise?.anime(neuf ? .5 : dt, T, D); fx.anime(dt, M.cams[0]); },
    // o : { duo : deux moitiés tête-bêche, haut, bas : marges, dx : décalage du sujet, zoom }
    image(dt, T, o = {}) {
      if (!mise) return; const c = mise.cadre(D, o.duo), h = o.duo ? .5 : 1, asp = M.w / (M.h * h), b = { ...c, haut: o.haut, bas: o.bas, dx: o.dx, l: c.l * (o.zoom || 1), h: c.h * (o.zoom || 1) }, d = neuf ? 9 : dt; net = M.cadrer(0, b, asp, false, d); const vues = [{ cam: M.cams[0], y: 0, h }]; if (o.duo) { M.cadrer(1, b, asp, true, d); vues[0].avant = () => fx.tourner(false); vues.push({ cam: M.cams[1], y: .5, h, avant: () => fx.tourner(true) }); } else fx.tourner(false);
      const v = M.cams[0].userData.c; M.centrer(mise.suit ? v.x : 0, mise.suit ? v.y : 0, mise.suit ? v.z : 0, Math.max(7.5, Math.min(12, c.l * .95))); M.rendre(T, dt, vues, net + (mise.suit ? 7 : 5)); neuf = false;
    },
    vider,
  };
}
