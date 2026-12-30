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
export function teteSculptee(tete, espece, { garde = [], taille = 1, place = CALME, leger = false } = {}) {
  const p = peintre.rust, nom = 'tete-' + espece; if (!p?.octets?.has(nom)) return null;
  const vieux = new THREE.Group(), neuve = new THREE.Group(), b = new p.Bete(nom, null, leger); for (const e of [...tete.children]) if (!garde.includes(e)) vieux.add(e); vieux.visible = false; tete.add(vieux, neuve); neuve.scale.setScalar(taille); neuve.position.set(...place);
  const o = b.o; o.userData.bete.tete = true; neuve.add(o); const d = { calme: true, tete: CALME };
  neuve.geometry = { dispose() { b.libere(); } }; // un jeu qui jette son animal parcourt ses formes et les libère : la tête rend sa place avec elles
  return { b, neuve, vieux, finesse(k) { b.finesse(k); }, montrer(oui) { neuve.visible = oui; vieux.visible = !oui; }, anime(dt, { humeur, joues = 0, saut = 0, vz = 0 } = {}) { d.humeur = humeur; d.joues = joues; d.saut = saut; d.vz = vz; b.anime(dt, d); }, libere() { b.libere(); neuve.removeFromParent(); } };
}
