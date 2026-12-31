// « Boing » : lumière, caméra, ciel et changement de lieu. Le lointain reste d'un trou à l'autre ; la piste et ce qui pousse autour sont refaits à chaque trou.
import { brancherBruit } from '../../commun/rendu/bruit.js';
import { auFond } from '../../commun/rendu/ciel.js';
import { THREE, PI, C, V, U, FIN, BRUIT, rond } from './formes.js';
import { creerImage } from './image.js';
const DECORS = { potager: () => import('./decor-potager.js'), gouter: () => import('./decor-gouter.js'), etoiles: () => import('./decor-etoiles.js') };
export function creerScene(root, leger = false) {
  const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); brancherBruit(R, true); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping; root.prepend(R.domElement);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .3, 700), img = creerImage(R, leger), lueur = rond(); S.fog = new THREE.Fog('#fff', 60, 400);
  const hemi = new THREE.HemisphereLight('#fff', '#fff', 1), sol = new THREE.DirectionalLight('#fff', 3), contre = new THREE.DirectionalLight('#fff', 1); sol.castShadow = true; sol.shadow.mapSize.setScalar(leger ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 70 }); sol.shadow.bias = -.0005; sol.shadow.normalBias = .03; sol.shadow.radius = leger ? 3 : 4; S.add(hemi, sol, sol.target, contre);
  let G = null, D = null, M = null, nom = null, q = 1, net = 14, tic = 0, bas = null; R.shadowMap.autoUpdate = !leger;
  const jeter = g => g.traverse(o => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) { m.map?.dispose?.(); m.dispose?.(); } if (o.isInstancedMesh) o.dispose(); });
  const size = () => { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight, r = Math.min(devicePixelRatio, leger ? 1.75 : 2, Math.sqrt((leger ? 1.1e6 : 3e6) / (w * h))) * q, a = Math.max(4, Math.floor(w * r)), c = Math.max(4, Math.floor(h * r)); R.setPixelRatio(r); R.setSize(w, h, false); img.taille(a, c); U.uH.value = c; cam.aspect = w / h; cam.updateProjectionMatrix(); }; size(); addEventListener('resize', size);
  const outils = g => { const mk = (geo, m, x = 0, y = 0, z = 0, ombre = true, dans = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = ombre; o.receiveShadow = true; dans.add(o); return o; };
    return { S: g, R, cam, mk, leger, lueur, loin: o => o, env(ciel, terre, force) { const es = new THREE.Scene(), s = new THREE.Mesh(new THREE.CircleGeometry(400, 32), new THREE.MeshBasicMaterial({ color: terre })); s.rotation.x = -PI / 2; s.position.y = -3; es.add(ciel.clone(), s); const pm = new THREE.PMREMGenerator(R), a = R.toneMapping; R.toneMapping = THREE.NoToneMapping; S.environment = pm.fromScene(es, .03, .1, 900).texture; R.toneMapping = a; S.environmentIntensity = force; pm.dispose(); },
      // dôme de ciel : f est la fonction GLSL `vec3 ciel(vec3 v)`
      dome(f) { const d = mk(new THREE.SphereGeometry(500, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...U }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform float uT; uniform vec3 uHaut,uBas,uSol,uAstre; ${BRUIT}\n${f}\nvoid main(){ gl_FragColor=vec4(ciel(normalize(d)),1.); ${FIN} }` }), 0, 0, 0, false); d.receiveShadow = false; auFond(d); d.frustumCulled = false; return d; } }; };
  async function lieu(n) {
    if (n === nom) return; const m = await DECORS[n](); if (G) { habille(null); jeter(G); G.removeFromParent(); S.environment?.dispose?.(); } nom = n; D = m.reglages; G = new THREE.Group(); S.add(G); M = null;
    R.toneMappingExposure = D.expo ?? 1; S.fog.color.set(D.brume[0]); S.fog.near = D.brume[1]; S.fog.far = D.brume[2]; U.uHaut.value.set(D.haut); U.uBas.value.set(D.bas); U.uSol.value.set(D.sol[0]); U.uAstre.value.set(...D.astre).normalize(); U.uTrans.value = D.trans ?? 1;
    hemi.color.set(D.haut); hemi.groundColor.set(D.terre); hemi.intensity = D.ciel; sol.color.set(D.sol[0]); sol.intensity = D.sol[1]; contre.color.set(D.contre[0]); contre.intensity = D.contre[1]; contre.position.set(...D.contre[2]); M = m.monter(outils(G)); size();
  }
  // ce qui entoure un trou
  function habille(T) { if (bas) { jeter(bas.g); bas.g.removeFromParent(); bas = null; } if (!T) return; const g = new THREE.Group(); G.add(g); bas = { g, anime: M.autour?.(outils(g), T) }; R.shadowMap.needsUpdate = true; }
  const o = V(), lx = V(), ly = V(), lz = V();
  return { R, S, cam, lueur, lieu, habille, leger, size, mettreAuPoint(d) { net = d; }, get nom() { return nom; }, get D() { return D; }, affiner(k) { q = k; size(); },
    // pour le relevé : une scène à part par lieu, avec sa brume, son air et ses lumières ; rien n'est jeté
    async part(n) { G = nom = bas = null; await lieu(n); const s = new THREE.Scene(), L = [hemi, sol, contre].map(l => l.clone()); L[1].shadow.camera.copy(sol.shadow.camera); L[1].castShadow = true; s.fog = S.fog.clone(); s.environment = S.environment; s.environmentIntensity = S.environmentIntensity; s.add(...L, L[1].target, G); return { s, sol: L[1], vise: L[1].target, vie: M?.vie || {}, expo: R.toneMappingExposure, autour(T) { const g = new THREE.Group(); s.add(g); const f = M.autour?.(outils(g), T); return { g, vie: f?.vie || {} }; } }; },
    // la lumière suit la balle, par petits pas pour que les ombres ne tremblent pas
    anime(T, dt, vise, d) { U.uT.value = T; net += (d - net) * (1 - Math.exp(-dt * 3)); if (D) { lz.set(...D.sol[2]).normalize(); lx.crossVectors(V(0, 1, 0), lz).normalize(); ly.crossVectors(lz, lx); const p = 26 / sol.shadow.mapSize.x, a = Math.round(vise.dot(lx) / p) * p, b = Math.round(vise.dot(ly) / p) * p, c = vise.dot(lz); o.copy(lx).multiplyScalar(a).addScaledVector(ly, b).addScaledVector(lz, c); sol.target.position.copy(o); sol.position.copy(o).addScaledVector(lz, 34); } M?.anime?.(T, dt); bas?.anime?.(T, dt); },
    rendre() { if (leger && tic++ % 2 === 0) R.shadowMap.needsUpdate = true; img.rendre(S, cam, net, D?.image); },
    destroy() { removeEventListener('resize', size); jeter(S); S.environment?.dispose?.(); img.destroy(); R.dispose(); R.forceContextLoss(); R.domElement.remove(); } };
}
