// « Fonce » : le rendu. Le coureur reste au centre du monde ; c'est le chemin qui se courbe et qui défile sous lui.
import { volte } from '../../commun/rendu/camera.js';
import { brancherBruit } from '../../commun/rendu/bruit.js';
import { THREE, U, NC, PI, C, V, borne, mou, doux, DECOR, FEUILLE } from './formes.js';
import { PASN } from './parcours.js';
import { AMB, creerCiel, lieuEn, eclairer } from './ciel.js';
import { creerLieux } from './lieux.js';
import { creerObstacles } from './obstacles.js';
import { creerEffets } from './effets.js';
import { creerImage } from './image.js';
export { THREE, U, V };

export async function creerScene(root, leger, avance) {
  const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); brancherBruit(R, true); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1; root.prepend(R.domElement); const img = creerImage(R, leger);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(56, 1, .3, 900), hemi = new THREE.HemisphereLight(), sol = new THREE.DirectionalLight(), contre = new THREE.DirectionalLight();
  sol.castShadow = true; sol.shadow.mapSize.setScalar(leger ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -17, right: 17, top: 20, bottom: -16, near: 1, far: 90 }); sol.shadow.normalBias = .06; sol.shadow.bias = -.0006; sol.shadow.radius = 3; S.add(hemi, sol, sol.target, contre, contre.target);
  const lampe = new THREE.PointLight('#ffd8a0', 0, 14, 1.4); S.add(lampe); // la nuit, une lueur suit le coureur
  const ciel = creerCiel(); S.add(ciel); await avance?.(.04); const lieux = await creerLieux(S, k => avance?.(.05 + k * .75)), obst = creerObstacles(S, leger), fx = creerEffets(S);
  // reflets : un petit ciel flou par lieu
  const pm = new THREE.PMREMGenerator(R), envs = {}; for (const k in AMB) { const A = AMB[k], s = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: 1, uniforms: { h: { value: C(A.haut) }, c: { value: C(A.clair) }, b: { value: C(A.bas) }, t: { value: C(A.hemi[1]) }, s: { value: C(A.sol) }, d: { value: V(...A.lampe[2]).normalize() } }, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; uniform vec3 h,c,b,t,s,d; void main(){ vec3 v=normalize(p); vec3 k=v.y>0.?mix(b,mix(c,h,smoothstep(.3,1.,v.y)),smoothstep(0.,.35,v.y)):mix(b,t*.7,smoothstep(0.,-.3,v.y)); k+=s*(pow(max(dot(v,d),0.),60.)*9.+pow(max(dot(v,d),0.),6.)*.6); gl_FragColor=vec4(k,1.); }' }); s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), m)); envs[k] = pm.fromScene(s, .02).texture; } pm.dispose(); S.environment = envs.marche;
  const omb = new THREE.Mesh(new THREE.CircleGeometry(.62, 24).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, uniforms: { o: { value: .4 } }, vertexShader: 'varying vec2 q; void main(){ q=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 q; uniform float o; void main(){ gl_FragColor=vec4(.1,.03,.16,o*smoothstep(.5,.08,length(q))); }' })); omb.renderOrder = 4; S.add(omb);

  let echelle = 1; const taille = () => { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight, r = Math.min(devicePixelRatio, leger ? 1.6 : 2, Math.sqrt((leger ? 1.15e6 : 2.9e6) / (w * h))) * echelle; R.setPixelRatio(r); R.setSize(w, h, false); img.taille(Math.floor(w * r), Math.floor(h * r)); cam.aspect = w / h; cam.updateProjectionMatrix(); U.uH.value = h * r; }; taille(); addEventListener('resize', taille);
  const A = [0, 0, 0, 0, 0], B = [0, 0, 0, 0, 0], o = [0, 0, 0, 0], L = { hemi, sol, contre, S, dir: V() }, im = { eclat: .5, sat: 1.1, ombre: '#5a2f4c', file: 0 }, v = V(), c1 = V(), vise = V(), posc = V(); let P = null, dep = 0, neuf = true, lieu = 'marche', roul = 0, secousse = 0, zoom = 0;
  // un point du parcours (distance s, écart x, hauteur y) dans le repère du coureur
  const monde = (s, x, y, r) => { P.point(s, B); const dx = B[0] - A[0], dz = B[2] - A[2], c = Math.cos(A[3]), q = Math.sin(A[3]), a = B[3] - A[3]; return r.set(dx * c - dz * q + x * Math.cos(a), B[1] - A[1] + y, -(dx * q + dz * c) + x * Math.sin(a)); };
  return {
    // ce que la version Rust retrouve par son nom (outils/scene-test/vivant/relever.mjs)
    releve() { const T = {}; for (const l in lieux.T) { const E = lieux.T[l], un = g => ({ g, portent: g.portent }); T[l] = { t: E.t.map(un), porte: un(E.porte) }; } const { uH, ...lus } = U; return { scenes: { lieu: S }, cameras: { cam }, noms: { hemi, sol, vise: sol.target, contre, lampe, ciel, omb, ombre: omb.material.uniforms.o, T, obst: Object.fromEntries(obst.G), verre: obst.verre, eclats: fx.M, air: fx.A, w: fx.U.w, U: lus }, plus: { airs: Object.fromEntries(Object.entries(envs).map(([k, t]) => { const a = t.userData.air; return [k, [a.haut, a.milieu, a.bas, a.terre].map(c => c.toArray())]; })) } }; },
    R, S, cam, fx, obst, lieux, img, im, U, monde, L, get lieu() { return lieu; },
    course(p, depart) { P = p; dep = depart; neuf = true; }, choc(k) { secousse = Math.max(secousse, k); }, coup(k) { zoom = k; },
    affiner(k) { echelle = k; taille(); },
    /* plan : { mode: 'course' | 'accueil' | 'fin', a: angle } ; J : le coureur ; vit : vitesse */
    tick(t, dt, J, vit, plan) {
      U.uT.value = t; U.uS.value = J.S; P.point(J.S, A); const i0 = Math.floor(J.S / PASN) - 5; U.uC0.value = i0 * PASN - J.S; const c = Math.cos(A[3]), q = Math.sin(A[3]);
      for (let i = 0; i < NC; i++) { P.point((i0 + i) * PASN, B); const dx = B[0] - A[0], dz = B[2] - A[2]; U.uC.value[i].set(dx * c - dz * q, B[1] - A[1], -(dx * q + dz * c), B[3] - A[3]); }
      lieu = eclairer(L, J.S, dep, A[3], im); if (S.environment !== envs[lieu]) S.environment = envs[lieu]; const [la, lb, k] = lieuEn(J.S, dep); fx.tick(dt, la, lb, k); lieux.tick(J.S, dep, plan.mode === 'accueil'); obst.tick(t, P, J);
      /* caméra */
      const deb = cam.aspect < 1, m = u => neuf ? 1 : mou(dt, u); const vol = J.vol > 0, mel = J.melon > 0; let fov, d, h, x, ys = J.y; zoom += (0 - zoom) * mou(dt, 3);
      if (plan.mode === 'course') { const toit = J.sous && J.sol ? J.y : 0; d = deb ? 7.4 : 5.9; h = deb ? 4.5 : 3.45; if (vol) { d += 1.4; h += .6; } if (mel) { d += 2.2; h += 1.6; } fov = (deb ? 66 : 56) + Math.min(15, (vit - 11.5) * .75) + zoom * 9; x = J.x * (deb ? .84 : .7); ys = Math.max(J.y * .62, toit * .92); monde(J.S - d, x, h + ys, v); monde(J.S + 9, x * .82, (deb ? .9 : 1.0) + ys * .86, c1); }
      else { const a = plan.a, r = plan.r; d = r; fov = plan.fov || 38; v.set(J.x + Math.sin(a) * r, J.y + plan.h, Math.cos(a) * r + (plan.z || 0)); c1.set(J.x + (plan.dx || 0) * Math.cos(a), J.y + plan.y, -(plan.dx || 0) * Math.sin(a) + (plan.z || 0)); }
      if (volte(posc, vise, v, c1)) neuf = true; const w = plan.w || 3.2; posc.lerp(v, m(w)); vise.lerp(c1, m(w * 1.1)); if (cam.fov !== fov) { cam.fov += (fov - cam.fov) * m(4); cam.updateProjectionMatrix(); }
      secousse = Math.max(0, secousse - dt * 1.6); const se = secousse * secousse; cam.position.set(posc.x + Math.sin(t * 71) * se * .22, posc.y + Math.sin(t * 83) * se * .22, posc.z); P.point(J.S + 10, B); roul += ((plan.mode === 'course' ? borne(B[3] - A[3], -.6, .6) * -.16 : 0) - roul) * m(4); cam.up.set(Math.sin(-roul), Math.cos(roul), 0); cam.lookAt(vise); neuf = false;
      ciel.position.copy(cam.position); ciel.rotation.y = A[3]; U.uAstre.value.copy(U.uAstre0.value).applyAxisAngle(v.set(0, 1, 0), A[3]);
      monde(J.S + 11, 0, 0, c1); sol.target.position.copy(c1); sol.position.copy(c1).addScaledVector(L.dir.normalize(), 42); contre.target.position.set(0, 0, 0); contre.position.copy(U.uAstre.value).multiplyScalar(30).setY(9); lampe.position.set(J.x, J.y + 3, 1.6); lampe.intensity = U.uNuit.value * 13;
      const app = J.sous ? (J.sous.t === 'rampe' ? J.y : J.sous.h) : 0; omb.visible = J.y - app < 9; omb.position.set(J.x, app + .035, 0); omb.scale.setScalar(borne(1.1 - (J.y - app) * .07, .5, 1.2)); omb.material.uniforms.o.value = borne(.5 - (J.y - app) * .05, .16, .5);
      im.file = plan.mode === 'course' ? borne((vit - 13) / 14) * .8 + zoom : 0; im.d = d;
    },
    rendre() { img.rendre(S, cam, im.d || 6, { ...im, net: 16, flou: 2.6 }); },
    async chauffer() { obst.chauffer(true); for (const E of Object.values(lieux.T)) for (const g of [...E.t, E.porte]) g.visible = true; await R.compileAsync(S, cam).catch(() => { }); this.rendre(); obst.chauffer(false); },
    destroy() { removeEventListener('resize', taille); img.destroy(); S.traverse(q => { q.geometry?.dispose(); if (q.material && !Array.isArray(q.material)) q.material.dispose(); }); R.dispose(); R.domElement.remove(); },
  };
}
