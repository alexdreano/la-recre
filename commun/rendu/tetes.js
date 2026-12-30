// Les têtes sculptées de Paf, pour les animaux des autres jeux : le jeu garde son corps, ses habits et ses gestes ; sa tête en boules laisse la place à celle du moteur Rust, dont le visage vit (paupières, bouche, sourcils, oreilles).
//   choisirMoteur({ jeu, tetes: ['renard', 'lapin'] })           charge les espèces voulues (voir TETES, outils/scene-test/theatre/src/troupe.rs)
//   const t = teteSculptee(tete, 'renard', { garde: [chapeau] })   `tete` : le groupe où la tête du jeu est une boule de rayon 1, le nez vers +z. Rien sans le moteur, ou si l'espèce n'est pas chargée : le jeu garde sa tête
//   t?.anime(dt, { humeur: 'joie', joues, saut, vz })             à chaque image ; humeur : rien, joie, triste, effort, peur, sonne
// Ce qui est dans `garde` (chapeau, lunettes) reste montré ; le reste est caché, pas détruit : le jeu peut continuer à le bouger.
import * as THREE from 'three';
import { peintre } from './branche.js';
const CALME = [0, 0, 0];
// les humeurs des jeux, dites dans celles du moteur
export const HUMEURS = { content: 'joie', fache: 'effort', presse: 'effort', surpris: 'peur', beurk: 'triste' };
export function teteSculptee(tete, espece, { garde = [], taille = 1, place = CALME, leger = false, poils = 0 } = {}) { // poils : au plus tant de couches
  const p = peintre.rust, nom = 'tete-' + espece; if (!p?.octets?.has(nom)) return null;
  const vieux = new THREE.Group(), neuve = new THREE.Group(), b = new p.Bete(nom, null, leger); for (const e of [...tete.children]) if (!garde.includes(e)) vieux.add(e); vieux.visible = false; tete.add(vieux, neuve); neuve.scale.setScalar(taille); neuve.position.set(...place);
  const o = b.o; o.userData.bete.tete = true; if (poils) o.userData.bete.couches = poils; if (vieux.children.length) o.userData.bete.vieux = vieux; neuve.add(o); const d = { calme: true, tete: CALME };
  neuve.geometry = { dispose() { b.libere(); } }; // un jeu qui jette son animal parcourt ses formes et les libère : la tête rend sa place avec elles
  return { b, neuve, vieux, finesse(k) { b.finesse(k); }, montrer(oui) { neuve.visible = oui; vieux.visible = !oui; o.userData.bete.loin = false; }, anime(dt, { humeur, joues = 0, saut = 0, vz = 0 } = {}) { d.humeur = humeur; d.joues = joues; d.saut = saut; d.vz = vz; b.anime(dt, d); }, libere() { b.libere(); neuve.removeFromParent(); } };
}
// Les têtes sculptées d'une foule dessinée d'un coup (peuple.js) : les plus proches seulement. La foule cache la tête en boules de ceux qui en ont une (iT.w à 1).
//   const F = fouleSculptee(S, { especes: { chat: 'minou' }, max: 16, leger })
//   F?.poser(cle, nom, matrice, { rx, ry, rz, haut, balance, humeur }, dt)   vrai : cet animal a sa tête ; `cle` : l'objet du jeu, le même d'une image à l'autre
//   F?.finir()                                                              à la fin de l'image : rend les têtes de ceux qui ne sont plus là
export function fouleSculptee(S, { especes = {}, max = 16, leger = false } = {}) {
  if (!peintre.rust?.octets?.size) return null; const vus = new Map(); let tour = 0;
  const neuve = nom => { const g = new THREE.Group(), marche = new THREE.Group(), tete = new THREE.Group(); g.matrixAutoUpdate = false; tete.rotation.order = 'YXZ'; marche.add(tete); g.add(marche); const s = teteSculptee(tete, especes[nom] || nom, { leger }); if (!s) return null; S.add(g); return { g, marche, tete, s, nom }; };
  return {
    poser(cle, nom, matrice, { rx = 0, ry = 0, rz = 0, haut = 0, balance = 0, humeur = '' }, dt) {
      let v = vus.get(cle); if (v && v.nom !== nom) { v.s.libere(); v.g.removeFromParent(); vus.delete(cle); v = null; } if (!v) { if (vus.size >= max) return false; v = neuve(nom); if (!v) return false; vus.set(cle, v); }
      v.tour = tour; v.g.matrix.copy(matrice); v.marche.rotation.z = balance; v.marche.position.y = haut; v.tete.position.set(0, 1.32, .04); v.tete.rotation.set(rx, ry, rz); v.s.anime(dt, { humeur }); return true;
    },
    finir() { for (const [k, v] of vus) if (v.tour !== tour) { v.s.libere(); v.g.removeFromParent(); vus.delete(k); } tour++; },
    jeter() { for (const v of vus.values()) { v.s.libere(); v.g.removeFromParent(); } vus.clear(); },
  };
}
