// Rendu, lumières, ombres et passage d'un moment de la journée à l'autre.
import { THREE, C, P3, U, POIL, semer, borne } from './formes.js';
import { construire } from './parc.js';
import { creerSol } from './sol.js';
import { AMB, NOMS, creerCiel, creerNuages, creerVille } from './ciel.js';
import { monterJardin, creerAir } from './jardin.js';
import { creerImage } from './image.js';
import { creerEffets } from './effets.js';
import '../../commun/rendu/lumieres.js';
export { THREE, AMB, NOMS };

export async function creerScene(root, leger) {
  await Promise.race([document.fonts.load('900 40px Grandstander'), new Promise(r => setTimeout(r, 1500))]).catch(() => { }); semer(11); if (leger) POIL.couches = 8; else POIL.couches = 12;
  const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping; root.prepend(R.domElement); const img = creerImage(R, leger), pause = () => new Promise(r => setTimeout(r, 0));
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, .15, 1000); S.fog = new THREE.Fog('#fff', 80, 420); cam.position.set(-27, 2, 9);
  const ciel = creerCiel(leger), nua = creerNuages(R), ville = creerVille(leger), air = creerAir(leger); S.add(ciel, nua.o, ville.G); await pause();
  const sol = creerSol(R, leger); construire(S, sol.m); await pause(); monterJardin(S, leger); S.add(air); const fx = creerEffets(S, leger);
  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#fff', 1), contre = new THREE.DirectionalLight('#fff', .5); sun.castShadow = true; const sm = leger ? 1024 : 2048, DE = leger ? 15 : 21; sun.shadow.mapSize.set(sm, sm); Object.assign(sun.shadow.camera, { left: -DE, right: DE, top: DE, bottom: -DE, near: 1, far: 130 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .05; sun.shadow.radius = 4; S.add(sun, sun.target, hemi, contre, contre.target);
  // reflets : le ciel de chaque moment, calculé une fois
  const pm = new THREE.PMREMGenerator(R), envs = {}, es = new THREE.Scene(), dome = ciel.clone(), pl = new THREE.Mesh(new THREE.CircleGeometry(500, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial()); pl.position.y = -4; es.add(dome, pl);
  const E = { nom: null, de: null, a: null, k: 1 }, ast = P3(), ast2 = P3(), cc = C(0), lire = n => { const A = AMB[n]; return A; };
  const melange = (a, b, k) => { const A = AMB[a], B = AMB[b], c = (o, n) => o.set(A[n]).lerp(cc.set(B[n]), k), v = n => A[n] + (B[n] - A[n]) * k; c(U.uHaut.value, 'haut'); c(U.uMil.value, 'mil'); c(U.uBas.value, 'bas'); c(U.uSol.value, 'sol'); U.uNuit.value = v('nuit'); ast.set(...A.astre).normalize(); ast2.set(...B.astre).normalize(); U.uAstre.value.copy(k > .5 ? ast2 : ast);
    c(sun.color, 'sol'); sun.intensity = v('force') * Math.min(1, Math.abs(k - .5) * 4); hemi.color.copy(U.uHaut.value).lerp(U.uMil.value, .5).lerp(cc.set('#fff'), .45); c(hemi.groundColor, 'terre'); hemi.intensity = v('ciel'); c(contre.color, 'bas'); contre.intensity = .95 * (1 - U.uNuit.value * .5); c(S.fog.color, 'brume'); S.fog.near = A.loin[0]; S.fog.far = A.loin[1]; S.environmentIntensity = v('env'); S.environment = envs[k > .5 ? b : a];
    for (const [u, i] of [['cC', 0], ['cO', 1], ['cR', 2]]) nua.u[u].value.set(A.nu[i]).lerp(cc.set(B.nu[i]), k); ville.u.vA.value.set(A.ville[0]).lerp(cc.set(B.ville[0]), k); ville.u.vB.value.set(A.ville[1]).lerp(cc.set(B.ville[1]), k); ville.u.vC.value.copy(S.fog.color); };
  for (const n of NOMS) { melange(n, n, 0); pl.material.color.set(AMB[n].terre).multiplyScalar(n === 'soir' ? .6 : 1); envs[n] = pm.fromScene(es, .03, 1, 1200).texture; } pm.dispose();
  const O = { image: AMB.couchant.image };
  let ech = 1; const taille = () => { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight, r = Math.min(devicePixelRatio, leger ? 1.6 : 2, Math.sqrt((leger ? 1.25e6 : 3e6) / (w * h))) * ech; R.setPixelRatio(r); R.setSize(w, h, false); img.taille(Math.floor(w * r), Math.floor(h * r)); cam.aspect = w / h; cam.updateProjectionMatrix(); U.uH.value = h * r; }; taille(); addEventListener('resize', taille);
  return {
    R, S, cam, fx, sun, U, get moment() { return E.a; },
    moment_(n, vite) { if (n === E.a) return; E.de = vite || !E.a ? n : E.a; E.a = n; E.k = vite ? 1 : 0; O.image = AMB[n].image; melange(E.de, n, E.k); },
    alleger() { if (ech < .55) return false; ech *= .84; taille(); return true; },
    tick(t, dt, p) { U.uT.value = t; if (E.k < 1) { E.k = Math.min(1, E.k + dt / 1.6); melange(E.de, E.a, E.k * E.k * (3 - 2 * E.k)); } const u = 2 * DE / sm * 4; sun.target.position.set(Math.round(p.x / u) * u, 0, Math.round(p.z / u) * u); sun.position.copy(sun.target.position).addScaledVector(U.uAstre.value, 62); contre.target.position.copy(p); contre.position.copy(p).addScaledVector(U.uAstre.value, -10).setY(5); U.uPerso.value.set(p.x - .5, p.y + 1.3, p.z - .4); ciel.position.set(cam.position.x, 0, cam.position.z); nua.o.position.copy(ciel.position); fx.tick(dt); },
    rendre() { img.rendre(S, cam, 4, { net: 26, ...O.image }); },
    destroy() { removeEventListener('resize', taille); sol.destroy(); nua.t.dispose(); img.destroy(); S.traverse(o => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) m.dispose?.(); }); for (const n in envs) envs[n].dispose(); R.dispose(); R.forceContextLoss(); R.domElement.remove(); },
  };
}
