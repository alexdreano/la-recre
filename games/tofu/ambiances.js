// « Couic » : les trois moments du jour. Une partie qui dure passe de l'un à l'autre, tout en fondu.
import { THREE, C, V, U, PI, mel, maille, rnd } from './formes.js';

export const ORDRE = ['matin', 'couchant', 'nuit'];
export const AMB = {
  matin: { haut: '#3b8ff2', clair: '#a9dcfb', bas: '#ffe9cf', sol: '#ffe2b0', brume: '#cfe6f2', nuit: 0, lampe: .1, astre: [-.33, .135, -1],
    cle: ['#ffe6bd', 3.5], dir: [-9, 12.5, 6.5], ciel: ['#e9f4ff', '#d99a6c', 1.22], contre: ['#bfe3ff', 1.1], feu: 3, env: .62, chaud: '#fff0d4', froid: '#a8d8ff',
    roche: '#8fa6dc', creux: '#5a74c0', neige: '#ffffff', pre: ['#8fd24c', '#3fa65a'], eau: ['#1f8fc4', '#8fe6e6'], nuage: ['#ffffff', '#a9c4ec'], image: { eclat: .42, sat: 1.13, ombre: '#2a2a6b' } },
  couchant: { haut: '#4a62e0', clair: '#ffab98', bas: '#ffd08a', sol: '#ffb068', brume: '#ffb09a', nuit: .12, lampe: .55, astre: [.3, .085, -1],
    cle: ['#ffd29a', 3.5], dir: [-12, 9, 5], ciel: ['#a9b8ff', '#a8806a', .88], contre: ['#ff9a8a', 1.5], feu: 16, env: .6, chaud: '#ffc890', froid: '#d79aff',
    roche: '#c983c8', creux: '#7a55b8', neige: '#ffd9c4', pre: ['#c9c152', '#5a9a62'], eau: ['#7a62c8', '#ffc39a'], nuage: ['#ffe0b8', '#c57fc4'], image: { eclat: .5, sat: 1.06, ombre: '#4a1f6a' } },
  nuit: { haut: '#141a6b', clair: '#3b4fc4', bas: '#8a78e6', sol: '#cfdcff', brume: '#4f5fc0', nuit: 1, lampe: 1, astre: [-.3, .15, -1],
    cle: ['#a9bcff', 1.35], dir: [-7, 13, 5], ciel: ['#8fa4ff', '#8a4a7a', .92], contre: ['#6f8cff', 1.5], feu: 74, env: .5, chaud: '#ffbf7a', froid: '#6f86ff',
    roche: '#5f74d8', creux: '#2f3f9c', neige: '#c4d4ff', pre: ['#3f9a86', '#1f5a7a'], eau: ['#141f74', '#5f78e0'], nuage: ['#9fb0ff', '#3a479e'], image: { eclat: .62, sat: 1.12, ombre: '#120c48' } },
};
// couleurs du paysage, elles aussi en fondu
export const P = Object.fromEntries(['roche', 'creux', 'neige', 'pre1', 'pre2', 'eau1', 'eau2', 'nu1', 'nu2'].map(k => [k, { value: C('#fff') }]));

export function eclairer(S, R, leger) {
  const hemi = new THREE.HemisphereLight(), cle = new THREE.DirectionalLight(), contre = new THREE.DirectionalLight(), feux = [-1, 1].map(s => { const l = new THREE.PointLight('#ffb873', 0, 30, 1.7); l.position.set(s * 6.6, 6.6, -3.4); return l; }); { const l = new THREE.PointLight('#ffc28a', 0, 26, 1.6); l.position.set(-2.5, 8.5, 9.5); l.k = .5; feux.push(l); } // la troisième éclaire le tofu de face
  cle.castShadow = true; cle.shadow.mapSize.setScalar(leger ? 1024 : 2048); Object.assign(cle.shadow.camera, { left: -12, right: 12, top: 12, bottom: -10, near: 1, far: 44 }); cle.shadow.bias = -.0006; cle.shadow.normalBias = .05; cle.shadow.radius = 4; cle.target.position.set(0, 0, -3); contre.position.set(5, 24, -15); contre.target.position.set(0, 2, 0);
  S.add(hemi, cle, cle.target, contre, contre.target, ...feux);
  // ce que reflètent les émaux et les cuivres : la grande fenêtre, une lampe chaude, la pièce
  const pm = new THREE.PMREMGenerator(R), env = {};
  for (const n of ORDRE) { const A = AMB[n], E = new THREE.Scene(), p = (c, i, x, y, z, l, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); E.add(m); };
    const piece = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.ShaderMaterial({ side: 1, uniforms: { a: { value: C(A.ciel[0]).multiplyScalar(.62) }, b: { value: C(A.ciel[1]).multiplyScalar(.45) } }, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; uniform vec3 a,b; void main(){ gl_FragColor=vec4(mix(b,a,smoothstep(-.5,.6,d.y)),1.); }' })); E.add(piece);
    for (const x of [-9, 0, 9]) for (const y of [4, 12]) p(y > 5 ? A.haut : A.clair, n === 'nuit' ? 1.6 : 2.6, x, y, -26, 7.6, 7); p(A.chaud, n === 'nuit' ? 7 : 5, -26, 20, 14, 12, 10); p(A.chaud, 2.4, 24, 16, 8, 8, 8); p('#c98a58', .8, 0, -20, 0, 40, 40);
    env[n] = pm.fromScene(E, .03).texture; E.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
  pm.dispose();

  let de = 'matin', vers = 'matin', k = 1; const q = C(0), dir = V(), image = { ...AMB.matin.image, ombre: C(AMB.matin.image.ombre) };
  const regler = () => {
    const A = AMB[de], B = AMB[vers], u = k * k * (3 - 2 * k), c = (o, a, b) => o.set(a).lerp(q.set(b), u), n = (a, b) => mel(a, b, u);
    c(U.uHaut.value, A.haut, B.haut); c(U.uClair.value, A.clair, B.clair); c(U.uBas.value, A.bas, B.bas); c(U.uSol.value, A.sol, B.sol); c(U.uBrume.value, A.brume, B.brume); U.uNuit.value = n(A.nuit, B.nuit); U.uLampe.value = n(A.lampe, B.lampe);
    U.uAstre.value.set(n(A.astre[0], B.astre[0]), n(A.astre[1], B.astre[1]), -1).normalize(); if (de !== vers) U.uAstre.value.y -= Math.sin(u * PI) * .16; // l'astre plonge, l'autre se lève
    c(P.roche.value, A.roche, B.roche); c(P.creux.value, A.creux, B.creux); c(P.neige.value, A.neige, B.neige); c(P.pre1.value, A.pre[0], B.pre[0]); c(P.pre2.value, A.pre[1], B.pre[1]); c(P.eau1.value, A.eau[0], B.eau[0]); c(P.eau2.value, A.eau[1], B.eau[1]); c(P.nu1.value, A.nuage[0], B.nuage[0]); c(P.nu2.value, A.nuage[1], B.nuage[1]);
    c(cle.color, A.cle[0], B.cle[0]); cle.intensity = n(A.cle[1], B.cle[1]); dir.set(...A.dir).lerp(V(...B.dir), u); cle.position.copy(dir).add(cle.target.position); c(hemi.color, A.ciel[0], B.ciel[0]); c(hemi.groundColor, A.ciel[1], B.ciel[1]); hemi.intensity = n(A.ciel[2], B.ciel[2]); c(contre.color, A.contre[0], B.contre[0]); contre.intensity = n(A.contre[1], B.contre[1]);
    for (const f of feux) f.intensity = n(A.feu, B.feu) * (f.k || 1); S.environment = env[u < .5 ? de : vers]; S.environmentIntensity = n(A.env, B.env) * (de === vers ? 1 : 1 - .75 * Math.sin(u * PI)); // les reflets s'effacent le temps de changer
    image.eclat = n(A.image.eclat, B.image.eclat); image.sat = n(A.image.sat, B.image.sat); c(image.ombre, A.image.ombre, B.image.ombre);
  };
  regler();
  return { image, cle, noeuds: { hemi, cle, contre, feux }, airs: () => ORDRE.map(n => { const a = env[n].userData.air; return [...[a.haut, a.milieu, a.bas, a.terre].map(c => c.toArray()), a.percee ? [...a.percee.couleur, ...a.percee.vers] : null]; }), get nom() { return vers; }, aller(n, tout) { if (n === vers && k >= 1 && !tout) return; if (tout) { de = vers = n; k = 1; } else { de = vers; vers = n; k = 0; } regler(); },
    tick(dt) { if (k < 1) { k = Math.min(1, k + dt / 2.6); if (k >= 1) de = vers; regler(); } }, destroy() { for (const n in env) env[n].dispose(); cle.shadow.map?.dispose(); } };
}
