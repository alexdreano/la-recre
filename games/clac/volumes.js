// Les volumes des figurines : formes gardées en mémoire, prêtes à être assemblées en une seule peau (figurines.js).
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { THREE, PI, C, V, U, borne, mel, doux } from './formes.js';
export { THREE, PI, C, V, U, borne, mel, doux };
export const mou = (dt, k) => 1 - Math.exp(-dt * k);
U.uTerre = { value: C('#fff') }; // lumière renvoyée par le tapis de jeu
export const LISERE = 'vec3 nM=inverseTransformDirection(normal,viewMatrix); float fz=1.-max(dot(normalize(cameraPosition-vM),nM),0.); outgoingLight+=mix(uSol,uHaut,.3)*(.3+.7*max(nM.y,0.))*fz*fz*fz*.32*(diffuseColor.rgb*.75+.25);';
const gardees = new Map(), garde = (k, f) => { let g = gardees.get(k); if (!g) { g = f(); if (!g.index) { g = g.clone(); g.setIndex([...Array(g.attributes.position.count).keys()]); } gardees.set(k, g); } return g; };
export const boule = (n = 14) => garde('b' + n, () => new THREE.SphereGeometry(1, n, Math.ceil(n * .7))), bloc = (l, h, p, r = .05, n = 2) => garde(`c${l.toFixed(3)},${h.toFixed(3)},${p.toFixed(3)},${r},${n}`, () => new RoundedBoxGeometry(l, h, p, n, Math.min(r, l / 2.05, h / 2.05, p / 2.05))), fut = (r0, r1, h, n = 14) => garde(`f${r0},${r1},${h},${n}`, () => new THREE.CylinderGeometry(r1, r0, h, n).translate(0, h / 2, 0)), tore = (R, r, n = 24, m = 8) => garde(`t${R},${r},${n},${m}`, () => new THREE.TorusGeometry(R, r, m, n)), cone = (r, h, n = 14) => fut(r, .001, h, n);
export const tour = (cle, pts, n = 24) => garde('l' + cle + n, () => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), n)), fil = (P, r, n = 12, m = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => V(...p))), n, r, m), capsule = (r, h, n = 12) => garde(`k${r},${h},${n}`, () => new THREE.CapsuleGeometry(r, h, 5, n));
