// « Couic » : rendu, caméra, ambiance ; réunit la cuisine, le paysage, le cuisinier et le tofu.
import { brancherBruit } from '../../commun/rendu/bruit.js';
import { THREE, PI, C, U, POIL, rnd, bloc, maille, LISERE, greffe } from './formes.js';
import { eclairer, ORDRE, P } from './ambiances.js';
import { monterPaysage } from './paysage.js';
import { monterCuisine } from './cuisine.js';
import { creerCuisinier } from './cuisinier.js';
import { creerTofu, Slash } from './tofu.js';
import { creerEffets } from './effets.js';
import { creerImage } from './image.js';
export { THREE, Slash, ORDRE };

export async function creerScene(root, leger) {
  const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); brancherBruit(R, true); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping; root.prepend(R.domElement); if (leger) POIL.couches = 9;
  const souffle = () => new Promise(r => setTimeout(r, 0)), S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(46, 1, .5, 700), img = creerImage(R, leger);
  const lum = eclairer(S, R, leger); await souffle(); const pay = monterPaysage(S, R, leger); await souffle(); const cui = monterCuisine(S, leger); await souffle(); const chef = creerCuisinier(), tofu = creerTofu(); S.add(chef.g, tofu.g); const fx = creerEffets(S, leger);

  // ombre douce au pied du tofu et du cuisinier
  const pied = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { o: { value: .5 }, t: { value: new THREE.Vector2(1, 1) } }, vertexShader: 'varying vec2 q; void main(){ q=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 q; uniform float o; uniform vec2 t; void main(){ vec2 d=max(abs(q)*t-(t*.5-.55),0.); gl_FragColor=vec4(.16,.03,.05,o*pow(1.-min(1.,length(d)/.55),1.6)); }' })); pied.renderOrder = 2; pied.position.y = .012; S.add(pied);

  /* ── Copeaux de bois et miettes de tofu ── */
  const N = leger ? 90 : 160, mie = new THREE.InstancedMesh(bloc(.13, .06, .2, .025, 1), greffe(new THREE.MeshStandardMaterial({ roughness: .7 }), { sortie: LISERE }), N), L = Array.from({ length: N }, () => ({ t: 0 })), M = new THREE.Object3D(), h = (a, b) => a + Math.random() * (b - a); let ci = 0; mie.frustumCulled = false; mie.castShadow = true; for (let i = 0; i < N; i++) mie.setColorAt(i, C('#fff')); S.add(mie);
  const COUL = { bois: ['#e8a860', '#c98242', '#f3c78a'].map(C), tofu: ['#fff3dc', '#fffaf0', '#ffe9cc'].map(C) };
  function burst(x, y, z, n, kind = 'bois', pow = 1) { if (leger) n = Math.ceil(n * .6); for (let i = 0; i < n; i++) { const k = ci = (ci + 1) % N; Object.assign(L[k], { x: x + h(-.1, .1), y, z, vx: h(-3, 3) * pow, vy: h(2, 7) * pow, vz: h(-1, 4) * pow, r: h(0, 6), vr: h(-12, 12), t: h(.5, 1), s: h(.6, 1.25), k: kind === 'tofu' }); mie.setColorAt(k, COUL[kind][i % 3]); } mie.instanceColor.needsUpdate = true; }

  let qualite = 1; const taille = () => { const w = root.clientWidth || innerWidth, H = root.clientHeight || innerHeight, r = Math.min(devicePixelRatio, leger ? 1.75 : 2, Math.sqrt((leger ? 1.35e6 : 2.4e6) / (w * H))) * qualite; R.setPixelRatio(r); R.setSize(w, H, false); img.taille(Math.floor(w * r), Math.floor(H * r)); U.uH.value = fx.u.uH.value = H * r; cam.aspect = w / H; cam.fov = cam.aspect < 1.2 ? 60 : 46; cam.updateProjectionMatrix(); }; taille(); addEventListener('resize', taille);
  let T = 0; const api = {
    // pour la version Rust (outils/scene-test/vivant/relever.mjs) : ce qu'elle retrouve par son nom
    async releve() {
      for (const t of [...S.children]) if (t.renderOrder === 3 || t.renderOrder === 4) S.remove(t); // une ligne de couteau en cours
      const cache = g => { g.visible = false; S.add(g); return g; }, tr = tofu.tranche(.6); cache(tr.m); const s = new Slash(S, 0, -.5, 0, .5); cache(s.m); cache(s.b); const lignes = { m: s.m, b: s.b, mat: s.m.material };
      return { scenes: { lieu: S }, cameras: { cam }, textures: { bois: [cui.bois] }, brutes: [chef.queue, chef.noeuds.poils.geometry], noms: { U, P, ...lum.noeuds, ...pay.noeuds, ...cui.noeuds, lampeM: cui.noeuds.lampes.map(l => l.material), chef: chef.noeuds, tofu: tofu.noeuds(), mou: tofu.U3, tranche: { g: tr.m, c: tr.c, F: tr.f.noeuds, b: tr.b, p: tr.p, mat: tr.mat }, ligne: lignes, pied, piedM: pied.material, mie, eclats: fx.points, eclatsH: fx.u.uH }, plus: { airs: lum.airs(), cibo: tofu.cibo, flottants: pay.flottants } };
    },
    R, S, cam, chef, tofu, burst, fx, lum, cui, affiner(k) { qualite = k; taille(); },
    ambiance(n, tout) { lum.aller(n, tout); }, entaille: cui.entaille, neuve: cui.neuve,
    ombre(x, w, vu) { pied.visible = vu; pied.position.x = x; pied.position.z = 4; const a = w + 1, b = 2.15; pied.scale.set(a, 1, b); pied.material.uniforms.t.value.set(a, b); },
    tick(dt) {
      T += dt; U.uT.value = T; lum.tick(dt); pay.tick(T); cui.tick(T, lum.cle); fx.tick(dt);
      for (let i = 0; i < N; i++) { const c = L[i]; if (c.t > 0) { c.t -= dt; c.vy -= 18 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; if (c.y < .05 && Math.abs(c.x) < 6.6 && c.z < 6.3 && c.vy < 0) { c.y = .05; c.vy *= -.35; c.vx *= .6; c.vr *= .6; } c.r += c.vr * dt; M.position.set(c.x, c.y, c.z); M.rotation.set(c.r, c.r * .8, 0); const s = Math.min(1, c.t * 5) * c.s; c.k ? M.scale.set(s, s * 2, s * .7) : M.scale.setScalar(s); } else M.scale.setScalar(0); M.updateMatrix(); mie.setMatrixAt(i, M.matrix); } mie.instanceMatrix.needsUpdate = true;
    },
    rendre() { const d = cam.position.z; img.rendre(S, cam, 0, { plans: [d + 9.4, d + 20, d + 52], flou: 3.4, ...lum.image }); },
    destroy() { removeEventListener('resize', taille); S.traverse(o => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) { m.map?.dispose?.(); m.dispose?.(); } }); pay.destroy(); cui.destroy(); lum.destroy(); img.destroy(); R.dispose(); R.forceContextLoss(); R.domElement.remove(); },
  };
  // les matières sont prêtes avant la première image : pas d'à-coup au début de la partie
  tofu.g.position.z = 4; cam.position.set(0, 4, 11); cam.lookAt(0, 2, -4); api.tick(.016); cui.tick(0, lum.cle); try { await Promise.race([R.compileAsync(S, cam), new Promise(r => setTimeout(r, 4000))]); } catch { } return api;
}
