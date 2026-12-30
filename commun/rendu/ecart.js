// Une main, une patte ou un outil ne passe pas au travers d'une tête : il la contourne. Pour les animaux dessinés par le jeu (ceux du moteur ont leurs propres volumes, betes/choc.rs).
//   contourner(p, q, tete, { rayons, marge })   pousse `p` pour que le trait de `q` à `p` reste hors de la tête ; `p`, `q` : dans le repère du parent de `tete`, un groupe où la tête est une boule d'environ 1
//   contourner(p, null, tete, …)                 un point seul
import * as THREE from 'three';
const C = new THREE.Vector3(), M = new THREE.Vector3(), D = new THREE.Vector3(), JOUES = [1.24, 1.02, 1.12]; // les têtes sculptées ont de bonnes joues
export function contourner(p, q, tete, { rayons = JOUES, marge = .1 } = {}) {
  const [a, b, c] = rayons.map((r, i) => r * tete.scale.getComponent(i) + marge); C.copy(tete.position);
  for (let n = 0; n < 4; n++) {
    let t = 1; if (q) { let mieux = 9; for (let i = 0; i <= 12; i++) { const u = i / 12; M.lerpVectors(q, p, u).sub(C); const d = Math.hypot(M.x / a, M.y / b, M.z / c); if (d < mieux) { mieux = d; t = u; } } }
    if (q) M.lerpVectors(q, p, t).sub(C); else M.copy(p).sub(C); const d = Math.hypot(M.x / a, M.y / b, M.z / c); if (d >= 1) break;
    D.copy(M).multiplyScalar(1 / Math.max(.2, d)).sub(M); p.addScaledVector(D, 1 / Math.max(.35, t)); // vers le bord, en gardant sa direction : pas de saut
  }
  return p;
}
