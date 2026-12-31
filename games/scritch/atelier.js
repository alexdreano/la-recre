// L'atelier : la table, son rebord, la caméra et les trois lumières (matin, couchant, nuit).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { bois, passe, BRUIT } from './bois.js';
import '../../commun/rendu/lumieres.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const HEURES = {
  jour: { soleil: '#fff0d0', force: 4.3, dou: [-16, 19, -10], env: .62, ciel: '#cfe8ff', sol: '#e8a878', hemi: .55, lune: 0, mode: 0, expo: 1.02, pieces: ['#ffe9c8', '#9fd0e8', '#fff6e0'] },
  soir: { soleil: '#ffdab4', force: 4.2, dou: [-18, 14.5, -7], env: .5, ciel: '#cfc6f6', sol: '#f0ae98', hemi: .95, lune: .45, mode: 0, expo: 1.06, pieces: ['#ff9d86', '#8f7fd8', '#ffc890'] },
  nuit: { soleil: '#ffdcae', force: 5, dou: [-18, 16, -3], env: .24, ciel: '#3f62ff', sol: '#4a3a90', hemi: 1.05, lune: 1.25, mode: 1, expo: 1.05, pieces: ['#ffb870', '#31408f', '#ffdca0'] },
};

export function creerScene(canvas, tactile) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.toneMapping = THREE.NeutralToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false;
  let dpr = Math.min(devicePixelRatio || 1, tactile ? 1.9 : 2, Math.max(1, Math.sqrt((tactile ? 2.7e6 : 4e6) / (innerWidth * innerHeight)))); const dpr0 = dpr; R.setPixelRatio(dpr);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 1, 120); S.background = new THREE.Color('#8a4c30');

  // Table : planches de noyer miel, relief et vernis inégal
  const T = tactile ? 2048 : 4096, dim = [22, 13.75], b = { px: T, py: T * .625, dim, lames: 13.75 / 8, clair: '#d08a52', moyen: '#a55f35', fonce: '#5a2a1a', seed: 1 };
  const map = bois(R, b), rel = bois(R, { ...b, px: 2048, py: 1280, relief: true });
  map.wrapS = rel.wrapS = THREE.MirroredRepeatWrapping; const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const table = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map, bumpMap: rel, bumpScale: 1.6, roughnessMap: rel, roughness: 1, clearcoat: .22, clearcoatRoughness: .38 })); table.receiveShadow = true; S.add(table);

  // Rebord peint
  const bRel = bois(R, { px: 1024, py: 256, dim: [8, 1], clair: '#fff', moyen: '#fff', fonce: '#fff', relief: true, seed: 9 }), bMap = bois(R, { px: 1024, py: 256, dim: [8, 1.4], clair: '#3f9a9c', moyen: '#33878c', fonce: '#1c5f68', seed: 9 });
  const matR = new THREE.MeshPhysicalMaterial({ map: bMap, bumpMap: bRel, bumpScale: 1.2, roughness: .42, clearcoat: .5, clearcoatRoughness: .25 });
  const rebord = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 4, .16), matR); m.castShadow = m.receiveShadow = true; S.add(m); return m; });

  // Soleil à travers la fenêtre : un masque animé (carreaux, feuillage) projeté par la lumière
  const masque = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false }), mm = new THREE.ShaderMaterial({
    depthTest: false, uniforms: { t: { value: 0 }, mode: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: BRUIT + /* glsl */`
    varying vec2 v; uniform float t,mode;
    float car(vec2 p,vec2 c,vec2 d,float f){ vec2 q=abs(p-c)-d; return (1.-smoothstep(-f,f,q.x))*(1.-smoothstep(-f,f,q.y)); }
    void main(){
      vec2 p=v-.5; float a=-.34; p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;
      float w=0.; for(int i=0;i<3;i++) for(int j=0;j<2;j++) w=max(w,car(p,vec2((float(i)-1.)*.285,(float(j)-.5)*.36),vec2(.124,.158),.022));
      vec2 q=p*vec2(7.,7.)+vec2(sin(t*.5+p.y*5.)*.22,cos(t*.37+p.x*4.)*.18);
      float br=smoothstep(.5,.62,fbm(q*.55+3.)+.32*(p.x*1.1+p.y*1.4)); float f=fbm(q*1.7+vec2(sin(t*.9)*.12,0.));
      float feu=1.-br*smoothstep(.36,.56,f)*.72;
      float ce=1.-smoothstep(.17,.36,length((v-.5)*vec2(.95,1.1))); float jour=mix(.17+.83*w*feu,.86+.14*w*feu,ce*.9); // la feuille reste bien éclairée
      float r=length((v-.5)*vec2(1.,1.)); float nuit=.03+.97*pow(1.-smoothstep(.12,.47,r),1.35);
      gl_FragColor=vec4(vec3(mix(jour,nuit,mode)),1.);
    }` });
  const sol = new THREE.SpotLight('#fff', 1, 0, .4, .35, 0); sol.map = masque.texture; sol.castShadow = true; const sm = tactile ? 1536 : 2048; sol.shadow.mapSize.set(sm, sm); sol.shadow.radius = 5; sol.shadow.bias = -.0004; sol.shadow.normalBias = .025; sol.shadow.camera.near = 8; sol.shadow.camera.far = 45; S.add(sol, sol.target);
  const lune = new THREE.DirectionalLight('#7f9dff', 0); lune.position.set(9, 12, -6); S.add(lune);
  const hemi = new THREE.HemisphereLight('#fff', '#fff', .5); S.add(hemi);

  // Reflets : une petite pièce imaginaire avec sa fenêtre
  const pm = new THREE.PMREMGenerator(R); let envRT = null;
  function reflets(h) {
    const s = new THREE.Scene(), [mur, froid, vitre] = h.pieces, B = (c, k, w, hh, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    B(mur, .55, 20, 12, 20, 0, 3, 0); B(froid, .8, .2, 5, 9, 9.7, 4, 0); B('#7a4028', .5, 20, .2, 20, 0, -2.8, 0);
    for (const i of [-1, 1]) for (const j of [-1, 1]) if (h.mode) { if (i + j === 0) continue; B(vitre, 9, 2, .1, 2, -7.4 + i * .6, 7.5, 3 + j * .6); } else B(vitre, 13, .1, 2.6, 2.9, -9.6, 5.4 + i * 1.5, -2 + j * 1.7);
    const n = pm.fromScene(s, .03); envRT?.dispose(); envRT = n; S.environment = n.texture; s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  }
  let H = HEURES.jour, passage = null;
  const etat = { soleil: new THREE.Color(), force: 0, dou: V(), env: 0, hemi: 0, lune: 0, mode: 0, expo: 1, ciel: new THREE.Color(), solc: new THREE.Color() };
  const vise = h => ({ soleil: new THREE.Color(h.soleil), force: h.force, dou: V(...h.dou), env: h.env, hemi: h.hemi, lune: h.lune, mode: h.mode, expo: h.expo, ciel: new THREE.Color(h.ciel), solc: new THREE.Color(h.sol) });
  function applique() { sol.color.copy(etat.soleil); sol.intensity = etat.force; sol.position.copy(etat.dou); S.environmentIntensity = etat.env; hemi.intensity = etat.hemi; hemi.color.copy(etat.ciel); hemi.groundColor.copy(etat.solc); lune.intensity = etat.lune; mm.uniforms.mode.value = etat.mode; R.toneMappingExposure = etat.expo; cone(); }
  function cone() { sol.angle = Math.min(1.1, Math.atan(rayon / sol.position.length()) * 1.12); }
  function heure(nom, doux = true) {
    H = HEURES[nom]; const b = vise(H); reflets(H);
    if (!doux) { Object.assign(etat, b); applique(); R.shadowMap.needsUpdate = true; return; }
    passage = { t: 0, a: { ...etat, soleil: etat.soleil.clone(), dou: etat.dou.clone(), ciel: etat.ciel.clone(), solc: etat.solc.clone() }, b };
  }

  // Cadrage : la table remplit toujours l'écran, le rebord suit exactement ses bords
  let rayon = 9; const inc = .36, ray = new THREE.Raycaster(), plan = new THREE.Plane(V(0, 1, 0), 0);
  const base = V(), cible = V();
  function sur(nx, ny, y = 0) { ray.setFromCamera({ x: nx, y: ny }, cam); plan.constant = -y; return ray.ray.intersectPlane(plan, V()) || V(); }
  function cadrer(w, h, L, H2) { // L × H2 : ce qui doit tenir à l'écran, en unités
    R.setSize(w, h, false); cam.aspect = w / h; const e = Math.max(L / cam.aspect, H2), d = e / 2 / Math.tan(cam.fov * Math.PI / 360);
    base.set(0, Math.cos(inc) * d, Math.sin(inc) * d); cam.position.copy(base); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const e1 = w < h ? .44 : .5, hr = .62, coins = [sur(-1, 1, hr), sur(1, 1, hr), sur(1, -1, hr), sur(-1, -1, hr)], murs = [];
    rayon = Math.max(...coins.map(c => Math.hypot(c.x, c.z))) + .4;
    coins.forEach((a, i) => {
      const b = coins[(i + 1) % 4], m = rebord[i], l = a.distanceTo(b) + e1, dir = b.clone().sub(a).setY(0).normalize(), n = V(-dir.z, 0, dir.x), c = a.clone().add(b).multiplyScalar(.5).addScaledVector(n, .06).setY(hr / 2 - .1);
      m.scale.set(l, hr + .2, e1); m.position.copy(c); m.rotation.set(0, Math.atan2(-dir.z, dir.x), 0); murs.push({ p: m.position.clone(), q: m.quaternion.clone(), l: l / 2, n: e1 / 2, dedans: a.clone().addScaledVector(n, e1 / 2 + .06), dir: n });
      m.geometry.dispose(); m.geometry = new RoundedBoxGeometry(l, hr + .2, e1, 5, .17); m.scale.set(1, 1, 1);
      const uv = m.geometry.attributes.uv, po = m.geometry.attributes.position; for (let k = 0; k < uv.count; k++) uv.setXY(k, po.getX(k) / 8, (po.getZ(k) + po.getY(k)) / 1.4);
    });
    const X = 2 * Math.max(...coins.map(c => Math.abs(c.x))) + 1, Z = 2 * Math.max(...coins.map(c => Math.abs(c.z))) + 1, uv = geo.attributes.uv; table.scale.set(X, 1, Z);
    [[0, 1], [1, 1], [0, 0], [1, 0]].forEach(([a, b], i) => uv.setXY(i, (a - .5) * X / dim[0] + .5, (b - .5) * Z / dim[1] + .5)); uv.needsUpdate = true;
    applique(); R.shadowMap.needsUpdate = true; return { murs, pxParUnite: h / e, X, Z };
  }
  // garde un point à l'intérieur du rebord
  function dedans(p, murs, marge) { for (const m of murs) { const d = (p.x - m.dedans.x) * m.dir.x + (p.z - m.dedans.z) * m.dir.z; if (d < marge) { p.x += m.dir.x * (marge - d); p.z += m.dir.z * (marge - d); } } return p; }

  let t = 0; const par = { x: 0, y: 0 };
  function rendre(dt, bouge, px = 0, py = 0) {
    t += dt; mm.uniforms.t.value = t; passe(R, mm, masque);
    if (passage) { const P = passage; P.t = Math.min(1, P.t + dt / 1.1); const k = P.t * P.t * (3 - 2 * P.t); for (const c of ['soleil', 'ciel', 'solc']) etat[c].lerpColors(P.a[c], P.b[c], k); etat.dou.lerpVectors(P.a.dou, P.b.dou, k); for (const c of ['force', 'env', 'hemi', 'lune', 'mode', 'expo']) etat[c] = P.a[c] + (P.b[c] - P.a[c]) * k; applique(); bouge = true; if (P.t === 1) passage = null; }
    par.x += (px - par.x) * Math.min(1, dt * 3); par.y += (py - par.y) * Math.min(1, dt * 3); cam.position.set(base.x + par.x * .16, base.y, base.z - par.y * .16); cible.set(par.x * .1, 0, -par.y * .05); cam.lookAt(cible);
    if (bouge) R.shadowMap.needsUpdate = true; R.render(S, cam);
  }
  return { releve: () => ({ rebord, lune, hemi, fenetre: masque.texture }), R, S, cam, cadrer, sur, dedans, heure, rendre, sol, ray, table, get dpr() { return dpr; }, affiner(k) { dpr = dpr0 * k; R.setPixelRatio(dpr); }, bas: Math.min(1, 1 / dpr0) };
}
