// Décor, chef, tofu et effets du mini-jeu « Être le Tofu » (three.js).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE };

const INK = 0x1b0d14;
const ramp = (() => { const t = new THREE.DataTexture(new Uint8Array([95, 170, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...o });
const outlineMat = w => { const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${w.toFixed(3)};`); }; m.customProgramCacheKey = () => 'ol' + w; return m; };
const OL = outlineMat(0.035), OLs = outlineMat(0.022);
export function mesh(geo, mat, x = 0, y = 0, z = 0, { ol = true, cast = true, recv = false, thin } = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv;
  if (ol) { const o = new THREE.Mesh(geo, thin ? OLs : OL); m.add(o); } return m;
}
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const rnd = (a, b) => a + Math.random() * (b - a);
const BRUSH = "'Yuji Boku','Hiragino Mincho ProN','Yu Mincho',serif";

/* ── Estampe de fond : soleil rouge, Fuji, vagues ── */
function painting() {
  return tex(canvas(1400, 1100, (g, W, H) => {
    const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#22315c'); s.addColorStop(.28, '#a34a5a'); s.addColorStop(.52, '#f08a4b'); s.addColorStop(.72, '#ffd9a0'); g.fillStyle = s; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffb36b33'; g.beginPath(); g.arc(W * .5, H * .43, 380, 0, 7); g.fill(); g.fillStyle = '#e8232c'; g.beginPath(); g.arc(W * .5, H * .43, 285, 0, 7); g.fill();
    // nuages stylisés
    const cloud = (x, y, k, c) => { g.fillStyle = c; for (const [a, b, w] of [[0, 0, 300], [60, -26, 200], [-70, 26, 240], [110, 24, 180]]) { g.beginPath(); g.roundRect(x + (a - w / 2) * k, y + b * k, w * k, 27 * k, 14 * k); g.fill(); } };
    cloud(W * .2, H * .3, 1.2, '#ffe9c6'); cloud(W * .84, H * .22, 1, '#ffe0b8'); cloud(W * .7, H * .56, .9, '#fff0d6'); cloud(W * .3, H * .5, .7, '#ffd9b0');
    // Fuji
    g.fillStyle = '#2b3a6b'; g.beginPath(); g.moveTo(W * .1, H * .86); g.bezierCurveTo(W * .34, H * .76, W * .42, H * .56, W * .465, H * .5); g.lineTo(W * .535, H * .5); g.bezierCurveTo(W * .58, H * .56, W * .66, H * .76, W * .9, H * .86); g.fill();
    g.fillStyle = '#fff6e6'; g.beginPath(); g.moveTo(W * .465, H * .5); g.lineTo(W * .535, H * .5); g.lineTo(W * .575, H * .585); const n = 9; for (let i = 0; i <= n; i++) g.lineTo(W * (.575 - .15 * i / n), H * (.585 + (i % 2 ? .035 : -.01))); g.fill();
    // vagues seigaiha
    for (let r = 0; r < 6; r++) for (let x = -1; x < 16; x++) { const cx = x * 100 + (r % 2) * 50, cy = H * .87 + r * 30; for (const [k, c] of [[56, '#1d2d5c'], [49, '#f3e6cf'], [43, '#2f4c8a'], [32, '#f3e6cf'], [27, '#2f4c8a'], [15, '#f3e6cf'], [10, '#1d2d5c']]) { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, k, Math.PI, 0); g.fill(); } }
    // grain de papier
    for (let i = 0; i < 9000; i++) { g.fillStyle = Math.random() < .5 ? '#fff1' : '#3001'; g.fillRect(Math.random() * W, Math.random() * H, 3, 1); }
  }));
}
function woodCanvas() {
  return canvas(1024, 1024, (g, W, H) => {
    for (let p = 0; p < 6; p++) { const x = p * W / 6, w = W / 6, h = 36 + rnd(-2, 3); g.fillStyle = `hsl(${h} 56% ${70 + rnd(-4, 4)}%)`; g.fillRect(x, 0, w, H); g.save(); g.beginPath(); g.rect(x, 0, w, H); g.clip(); const k = rnd(0, 9), kx = x + w * rnd(.3, .7), ky = rnd(0, H); for (let i = 0; i < 26; i++) { g.strokeStyle = `hsla(${h - 6} 48% 44% / ${rnd(.1, .34)})`; g.lineWidth = rnd(1, 3.5); g.beginPath(); const bx = x + i / 26 * w; for (let y = 0; y <= H; y += 24) { const d = Math.exp(-((y - ky) ** 2) / 9000) * 30 * Math.sign(bx - kx); g.lineTo(bx + Math.sin(y / 150 + k + i * .12) * 7 + d, y); } g.stroke(); } g.fillStyle = `hsl(${h - 8} 45% 30%)`; g.beginPath(); g.ellipse(kx, ky, 7, 13, 0, 0, 7); g.fill(); g.restore(); g.fillStyle = '#4a2414'; g.fillRect(x, 0, 4, H); }
  });
}
const shojiTex = () => tex(canvas(512, 768, (g, W, H) => { const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#ffdca0'); l.addColorStop(1, '#ffb469'); g.fillStyle = l; g.fillRect(0, 0, W, H); for (let i = 0; i < 4000; i++) { g.fillStyle = '#fff3'; g.fillRect(rnd(0, W), rnd(0, H), rnd(4, 14), 1); } g.fillStyle = '#7a2f1f30'; g.lineWidth = 8; g.strokeStyle = '#6b2a2040'; g.beginPath(); for (let i = 0; i < 5; i++) { g.moveTo(60 + i * 60, H); g.quadraticCurveTo(90 + i * 60, H * .6, 30 + i * 90, 160 + i * 40); } g.stroke(); g.fillStyle = '#2a1216'; g.fillRect(0, 0, W, 26); g.fillRect(0, H - 130, W, 130); g.fillRect(0, 0, 22, H); g.fillRect(W - 22, 0, 22, H); for (let i = 1; i < 4; i++) g.fillRect(i * W / 4 - 5, 0, 10, H); for (let i = 1; i < 6; i++) g.fillRect(0, i * (H - 130) / 6, W, 9); }));
const banner = (txt, bg, fg) => tex(canvas(256, 1024, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(16, 16, W - 32, H - 32); g.fillStyle = fg; g.font = `190px ${BRUSH}`; g.textAlign = 'center'; g.textBaseline = 'middle'; [...txt].forEach((c, i, a) => g.fillText(c, W / 2, H / 2 + (i - (a.length - 1) / 2) * 215)); }));

export async function buildScene(root) {
  await Promise.race([document.fonts.load(`80px 'Yuji Boku'`, '豆腐斬一刀両断'), new Promise(r => setTimeout(r, 1800))]).catch(() => { });
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NoToneMapping; root.prepend(R.domElement);
  const S = new THREE.Scene(); S.background = new THREE.Color(0x1a0a12); S.fog = new THREE.Fog(0x3a1420, 20, 46);
  const cam = new THREE.PerspectiveCamera(46, 1, .1, 80);

  /* Lumières */
  S.add(new THREE.HemisphereLight(0xffd9b8, 0x4a1a34, 1.35));
  const key = new THREE.DirectionalLight(0xffe6c4, 2.1); key.position.set(-6, 12, 9); key.target.position.set(0, 0, -2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -10, near: 1, far: 34 }); key.shadow.bias = -.0006; key.shadow.normalBias = .03; S.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xff5a30, 1.7); rim.position.set(3, 7, -14); S.add(rim);

  /* Salle */
  const room = new THREE.Group(); S.add(room);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(30, 23.6), new THREE.MeshBasicMaterial({ map: painting(), fog: false })); bg.position.set(0, 6.2, -21); room.add(bg);
  const wallS = new THREE.Shape(); wallS.moveTo(-20, -8); wallS.lineTo(20, -8); wallS.lineTo(20, 18); wallS.lineTo(-20, 18); const hole = new THREE.Path(); hole.absarc(0, 5.4, 6.7, 0, Math.PI * 2, true); wallS.holes.push(hole);
  const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(wallS, { depth: .6, bevelEnabled: false, curveSegments: 72 }), toon(0x5b2230)); wall.position.z = -14; room.add(wall);
  const ring = mesh(new THREE.TorusGeometry(6.75, .32, 12, 90), toon(0x2a1216), 0, 5.4, -13.3, { cast: false }); room.add(ring);
  const shoji = shojiTex();
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(5, 9.4), new THREE.MeshBasicMaterial({ map: shoji })); p.position.set(s * 11.6, 2.4, -11 + i * 5.1); p.rotation.y = -s * Math.PI / 2; room.add(p); }
    for (let i = 0; i < 6; i++) room.add(mesh(new THREE.BoxGeometry(.5, 16, .5), toon(0x2a1216), s * 11.4, 3, -13.5 + i * 5.1, { cast: false }));
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 7.2), new THREE.MeshToonMaterial({ gradientMap: ramp, map: banner(s < 0 ? '豆腐道' : '一刀両断', s < 0 ? '#f4e6cc' : '#b3202a', s < 0 ? '#1b0d14' : '#fbeed6') })); b.position.set(s * 8.6, 5.6, -12.9); room.add(b);
    room.add(mesh(new THREE.CylinderGeometry(.1, .1, 2.3), toon(0x2a1216), s * 8.6, 9.25, -12.85, { cast: false })); room.children.at(-1).rotation.z = Math.PI / 2;
  }
  for (let i = 0; i < 4; i++) room.add(mesh(new THREE.BoxGeometry(24, .7, .7), toon(0x2a1216), 0, 10.7, -12 + i * 5.5, { cast: false }));
  const tatami = new THREE.Mesh(new THREE.PlaneGeometry(24, 40), toon(0x8a7a3e)); tatami.rotation.x = -Math.PI / 2; tatami.position.y = -4.2; tatami.receiveShadow = true; room.add(tatami);
  // lanternes
  const lanterns = []; const lt = tex(canvas(512, 256, (g, W, H) => { const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#e8432e'); l.addColorStop(.5, '#ff8a4a'); l.addColorStop(1, '#d8301f'); g.fillStyle = l; g.fillRect(0, 0, W, H); g.fillStyle = '#7a120c66'; for (let i = 0; i < 10; i++) g.fillRect(0, i * 26, W, 3); g.fillStyle = '#1b0d14'; g.font = `150px ${BRUSH}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('斬', W * .25, H / 2); g.fillText('腐', W * .75, H / 2); }));
  for (const [x, z, k] of [[-7.2, -7.5, 1], [7.2, -7.5, 1], [-8.6, -1.5, 1.15], [8.6, -1.5, 1.15]]) { const p = new THREE.Group(); p.position.set(x, 10.4, z); const l = mesh(new THREE.SphereGeometry(.85 * k, 24, 16), new THREE.MeshBasicMaterial({ map: lt }), 0, -2.6, 0, { cast: false }); l.scale.y = 1.2; l.rotation.y = -Math.PI; p.add(l); for (const d of [-1.02, 1.02]) p.add(mesh(new THREE.CylinderGeometry(.42 * k, .42 * k, .2, 16), toon(INK), 0, -2.6 + d * k, 0, { cast: false, ol: false })); p.add(mesh(new THREE.CylinderGeometry(.025, .025, 1.7), toon(INK), 0, -.8, 0, { cast: false, ol: false })); S.add(p); lanterns.push(p); }

  /* Table */
  const wood0 = woodCanvas(), wc = canvas(1024, 1024, g => g.drawImage(wood0, 0, 0)), wt = tex(wc), wg = wc.getContext('2d'), table = new THREE.Group(); S.add(table);
  const side = toon(0x8a4a26), slab = new THREE.Mesh(new THREE.BoxGeometry(13.4, .7, 13.2), [side, side, toon(0xffffff, { map: wt }), side, side, side]); slab.position.set(0, -.35, -.2); slab.receiveShadow = true; slab.castShadow = true; table.add(slab); { const o = new THREE.Mesh(new THREE.BoxGeometry(13.5, .8, 13.3), new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })); o.position.copy(slab.position); table.add(o); }
  for (const x of [-5.6, 5.6]) for (const z of [-5.6, 5.2]) table.add(mesh(new THREE.BoxGeometry(.9, 4, .9), side, x, -2.4, z));
  // vaisselle posée sur les bords
  const deco = new THREE.Group(); S.add(deco);
  const plate = (x, z, c) => { const p = mesh(new THREE.CylinderGeometry(.75, .5, .16, 28), toon(c), x, .08, z, { recv: true, thin: 1 }); deco.add(p); return p; };
  plate(-5.85, -2.6, 0x2f4c8a); for (const [a, b] of [[-.25, -.15], [.27, .1]]) { deco.add(mesh(new RoundedBoxGeometry(.4, .24, .66, 3, .1), toon(0xfff8ea), -5.85 + a, .28, -2.6 + b, { thin: 1 })); deco.add(mesh(new RoundedBoxGeometry(.42, .1, .72, 3, .05), toon(a < 0 ? 0xff7a4a : 0xe23a48), -5.85 + a, .44, -2.6 + b, { thin: 1 })); }
  const soy = new THREE.LatheGeometry([[0, 0], [.36, 0], [.4, .1], [.38, .55], [.14, .85], [.14, 1], [.2, 1.02], [.2, 1.16], [0, 1.18]].map(a => new THREE.Vector2(...a)), 24); deco.add(mesh(soy, toon(0x3a1512), 5.9, 0, -3.4, { thin: 1 })); deco.add(mesh(new THREE.CylinderGeometry(.21, .21, .2, 20), toon(0xd8232c), 5.9, 1.1, -3.4, { thin: 1 }));
  const tok = new THREE.LatheGeometry([[0, 0], [.42, 0], [.5, .3], [.4, .75], [.13, 1.05], [.13, 1.2], [.24, 1.4], [0, 1.38]].map(a => new THREE.Vector2(...a)), 24); deco.add(mesh(tok, toon(0xf4ead6), 5.7, 0, -1.6, { thin: 1 })); deco.add(mesh(new THREE.CylinderGeometry(.24, .17, .28, 18), toon(0xf4ead6), 6.15, .14, -.8, { thin: 1 }));
  for (const d of [0, .22]) { const c = mesh(new THREE.CylinderGeometry(.05, .035, 2.4, 8), toon(0xb3202a), -5.8 + d, .09, .5, { thin: 1 }); c.rotation.set(Math.PI / 2, 0, .08); deco.add(c); }
  const was = mesh(new THREE.ConeGeometry(.36, .42, 14), toon(0x8cc152), -5.9, .2, -.95 - .4, { thin: 1 }); deco.add(was);

  /* Chef */
  const chef = buildChef(); S.add(chef.g);

  /* Pétales */
  const petN = 110, petG = new THREE.PlaneGeometry(.17, .12), pet = new THREE.InstancedMesh(petG, new THREE.MeshBasicMaterial({ color: 0xffb7c9, side: THREE.DoubleSide }), petN), P = Array.from({ length: petN }, () => ({ x: rnd(-11, 11), y: rnd(-3, 11), z: rnd(-12, 6), a: rnd(0, 7), s: rnd(.5, 1.2) })), M = new THREE.Object3D(); pet.frustumCulled = false; S.add(pet);
  /* Éclats de bois et étincelles */
  const chN = 140, chips = new THREE.InstancedMesh(new THREE.BoxGeometry(.09, .05, .2), new THREE.MeshBasicMaterial(), chN), C = Array.from({ length: chN }, () => ({ t: 0 })); chips.frustumCulled = false; let ci = 0; for (let i = 0; i < chN; i++) chips.setColorAt(i, new THREE.Color(0xffffff)); S.add(chips);
  const colW = new THREE.Color(0xd99a5a), colS = new THREE.Color(0xffe27a), colT = new THREE.Color(0xfffdf0);
  function burst(x, y, z, n, kind = 'wood', pow = 1) { for (let i = 0; i < n; i++) { const k = ci = (ci + 1) % chN; Object.assign(C[k], { x, y, z, vx: rnd(-3, 3) * pow, vy: rnd(2, 7) * pow, vz: rnd(-1, 4) * pow, r: rnd(0, 6), vr: rnd(-12, 12), t: rnd(.4, .9), s: rnd(.6, kind === 'tofu' ? 2 : 1.4) }); chips.setColorAt(k, kind === 'wood' ? colW : kind === 'tofu' ? colT : colS); } chips.instanceColor.needsUpdate = true; }

  const size = () => { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; R.setSize(w, h); cam.aspect = w / h; cam.fov = cam.aspect < 1.2 ? 60 : 46; cam.updateProjectionMatrix(); }; size(); addEventListener('resize', size);
  let T = 0; const warm = new THREE.Color(0xffd9b8), red = new THREE.Color(0xff6a55);
  return {
    R, S, cam, chef, table, burst, key, rim,
    scar(x0, z0, x1, z1) { const u = x => (x / 13.4 + .5) * 1024, v = z => ((z + .2) / 13.2 + .5) * 1024; wg.globalAlpha = .16; wg.drawImage(wood0, 0, 0); wg.globalAlpha = 1; wg.lineCap = 'round'; for (const [c, w, o] of [['#3a180c', 5, 0], ['#f0c48c', 1.5, 3]]) { wg.strokeStyle = c; wg.lineWidth = w; wg.beginPath(); wg.moveTo(u(x0) + o, v(z0)); wg.lineTo(u(x1) + o, v(z1)); wg.stroke(); } wt.needsUpdate = true; },
    heal() { wg.drawImage(wood0, 0, 0); wt.needsUpdate = true; },
    mood(k) { S.children[0].color.lerpColors(warm, red, k * .75); rim.intensity = 1.7 + k * 1.6; },
    tick(dt) {
      T += dt; lanterns.forEach((l, i) => { l.rotation.z = Math.sin(T * 1.1 + i * 1.7) * .05; l.rotation.x = Math.cos(T * .9 + i) * .03; });
      for (let i = 0; i < petN; i++) { const p = P[i]; p.y -= dt * p.s * .8; p.x += Math.sin(T + p.a) * dt * .5 + dt * .35; p.a += dt * 1.6; if (p.y < -4) { p.y = 11; p.x = rnd(-12, 9); } M.position.set(p.x, p.y, p.z); M.rotation.set(p.a, p.a * .7, p.a * .3); M.scale.setScalar(p.s); M.updateMatrix(); pet.setMatrixAt(i, M.matrix); } pet.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < chN; i++) { const c = C[i]; if (c.t > 0) { c.t -= dt; c.vy -= 18 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; if (c.y < .04 && Math.abs(c.x) < 6.6 && c.vy < 0) { c.y = .04; c.vy *= -.35; c.vx *= .6; } c.r += c.vr * dt; M.position.set(c.x, c.y, c.z); M.rotation.set(c.r, c.r * .8, 0); M.scale.setScalar(Math.min(1, c.t * 5) * c.s); } else M.scale.setScalar(0); M.updateMatrix(); chips.setMatrixAt(i, M.matrix); } chips.instanceMatrix.needsUpdate = true;
    },
    destroy() { removeEventListener('resize', size); S.traverse(o => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) { m.map?.dispose?.(); m.dispose?.(); } }); R.dispose(); R.forceContextLoss(); R.domElement.remove(); },
  };
}

function buildChef() {
  const g = new THREE.Group(), body = new THREE.Group(); g.position.set(0, 0, -8.2); g.scale.setScalar(1.18); g.add(body); body.position.y = -1.2;
  const SK = toon(0xe9ae82), IND = toon(0x2b3768), CR = toon(0xfbf0dc), HR = toon(0x1b1218), RED = toon(0xd8232c);
  const V = a => a.map(p => new THREE.Vector2(...p));
  const torso = mesh(new THREE.LatheGeometry(V([[1.2, -2], [1.32, -.2], [1.62, 1.6], [1.68, 2.5], [1.35, 3.25], [.55, 3.68], [0, 3.7]]), 36), IND); torso.scale.z = .7; body.add(torso);
  const apron = mesh(new THREE.LatheGeometry(V([[1.27, -2], [1.4, -.2], [1.62, 1.1], [1.68, 1.75]]), 24, -1.05, 2.1), toon(0xfbf0dc, { side: THREE.DoubleSide }), 0, 0, 0, { ol: false }); apron.scale.z = .74; body.add(apron);
  const obi = mesh(new THREE.CylinderGeometry(1.62, 1.5, .5, 36, 1, true), RED, 0, .72, 0); obi.scale.z = .75; body.add(obi); body.add(mesh(new RoundedBoxGeometry(.62, .42, .3, 3, .1), RED, .1, .72, 1.2));
  const chest = mesh(new THREE.SphereGeometry(.72, 20, 16), SK, 0, 3.0, .64, { ol: false }); chest.scale.set(.75, 1.05, .6); body.add(chest);
  for (const s of [-1, 1]) { const c = mesh(new RoundedBoxGeometry(.3, 1.75, .16, 3, .06), CR, s * .42, 2.85, 1.0); c.rotation.set(-.26, 0, s * .5); body.add(c); const t = mesh(new RoundedBoxGeometry(.17, 1.9, .12, 2, .05), RED, s * 1.12, 2.6, .92, { thin: 1 }); t.rotation.set(-.3, s * .4, s * -.12); body.add(t); }
  body.add(mesh(new THREE.CylinderGeometry(.44, .52, .7, 20), SK, 0, 3.75, 0));
  // tête
  const head = new THREE.Group(); head.position.set(0, 4.75, .1); body.add(head);
  const sk = mesh(new THREE.SphereGeometry(1, 32, 24), SK); sk.scale.set(.93, 1.08, .92); head.add(sk); const jaw = mesh(new RoundedBoxGeometry(1.34, .85, 1.2, 6, .34), SK, 0, -.62, .12); head.add(jaw);
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(.24, 14, 12), SK, s * .95, -.08, 0); e.scale.set(.5, 1, .8); head.add(e); }
  const hair = mesh(new THREE.SphereGeometry(1.05, 32, 18, 0, Math.PI * 2, 0, 1.25), HR, 0, .1, -.12); hair.scale.set(.97, 1.08, .97); head.add(hair);
  for (const s of [-1, 1]) { const b = mesh(new RoundedBoxGeometry(.16, .7, .42, 3, .07), HR, s * .88, .05, .1, { ol: false }); head.add(b); }
  const bun = mesh(new THREE.CapsuleGeometry(.24, .5, 6, 14), HR, 0, 1.42, -.15); bun.rotation.x = 1.15; head.add(bun); head.add(mesh(new THREE.TorusGeometry(.2, .08, 8, 18), RED, 0, 1.2, -.3)); head.children.at(-1).rotation.x = 1.3;
  const band = mesh(new THREE.CylinderGeometry(1.0, 1.0, .3, 36, 1, true), CR, 0, .43, -.02); band.scale.z = .98; head.add(band); const dot = mesh(new THREE.CircleGeometry(.13, 24), new THREE.MeshBasicMaterial({ color: 0xd8232c }), 0, .43, 1.02, { ol: false, cast: false }); head.add(dot);
  const tails = []; for (const s of [-1, 1]) { const t = mesh(new THREE.BoxGeometry(.2, .9, .05), CR, s * .22 + .95, .1, -.65, { thin: 1 }); t.rotation.z = .8 + s * .22; head.add(t); tails.push(t); }
  // visage
  const eyes = []; for (const s of [-1, 1]) { const w = mesh(new THREE.SphereGeometry(.2, 18, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }), s * .36, .03, .8, { cast: false, thin: 1 }); w.scale.set(1.05, .72, .5); head.add(w); const p = mesh(new THREE.SphereGeometry(.085, 12, 10), new THREE.MeshBasicMaterial({ color: 0x1b0d14 }), s * .34, .01, .91, { ol: false, cast: false }); head.add(p); eyes.push({ w, p, x: s * .34 }); }
  const brows = []; for (const s of [-1, 1]) { const b = mesh(new RoundedBoxGeometry(.52, .17, .2, 3, .07), HR, s * .38, .25, .86, { ol: false }); b.rotation.z = s * .38; head.add(b); brows.push(b); }
  const nose = mesh(new RoundedBoxGeometry(.24, .42, .34, 4, .11), SK, 0, -.17, .95, { thin: 1 }); nose.rotation.x = -.2; head.add(nose);
  for (const s of [-1, 1]) { const m = mesh(new THREE.ConeGeometry(.13, .72, 12), HR, s * .34, -.5, .84, { ol: false }); m.rotation.z = s * 2.05; head.add(m); }
  const mouth = mesh(new RoundedBoxGeometry(.5, .1, .1, 3, .04), new THREE.MeshBasicMaterial({ color: 0x5a1420 }), 0, -.68, .78, { ol: false, cast: false }); head.add(mouth);
  const goat = mesh(new THREE.ConeGeometry(.2, .6, 14), HR, 0, -1.18, .62, { ol: false }); goat.rotation.x = Math.PI; head.add(goat);
  // bras et couteaux
  const blade = new THREE.Shape(); blade.moveTo(0, .36); blade.lineTo(1.95, .4); blade.quadraticCurveTo(2.4, .3, 2.42, -.36); blade.lineTo(0, -.42); const bladeG = new THREE.ExtrudeGeometry(blade, { depth: .05, bevelEnabled: false }); bladeG.rotateY(-Math.PI / 2); bladeG.translate(.025, 0, 0);
  const edge = new THREE.Shape(); edge.moveTo(0, -.24); edge.lineTo(2.42, -.18); edge.lineTo(2.42, -.36); edge.lineTo(0, -.42); const edgeG = new THREE.ExtrudeGeometry(edge, { depth: .06, bevelEnabled: false }); edgeG.rotateY(-Math.PI / 2); edgeG.translate(.03, 0, 0);
  const arms = [1, -1].map(s => {
    const a = new THREE.Group(); a.position.set(s * 1.5, 3.0, 0); body.add(a);
    const sh = mesh(new THREE.SphereGeometry(.56, 20, 14), IND); a.add(sh); const sl = mesh(new THREE.CylinderGeometry(.5, .72, 1.25, 22), IND, 0, -.7, 0); a.add(sl); a.add(mesh(new THREE.TorusGeometry(.68, .07, 8, 26), CR, 0, -1.32, 0, { ol: false })); a.children.at(-1).rotation.x = Math.PI / 2;
    a.add(mesh(new THREE.CylinderGeometry(.34, .26, 1.35, 18), SK, 0, -1.95, 0)); const wrist = new THREE.Group(); wrist.position.y = -2.75; a.add(wrist); wrist.add(mesh(new RoundedBoxGeometry(.56, .56, .6, 5, .2), SK));
    const k = new THREE.Group(); wrist.add(k); const h = mesh(new THREE.CylinderGeometry(.13, .15, 1, 14), toon(0x6b3a1e), 0, 0, .2, { thin: 1 }); h.rotation.x = Math.PI / 2; k.add(h); k.add(mesh(new THREE.CylinderGeometry(.17, .17, .14, 14), toon(0xd9b44a), 0, 0, .72, { thin: 1 })); k.children.at(-1).rotation.x = Math.PI / 2; const bl = new THREE.Group(); bl.position.z = .78; bl.add(mesh(bladeG, toon(0xaeb8c8, { emissive: 0x2a3140 }), 0, 0, 0, { thin: 1 }), mesh(edgeG, new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 0, 0, { ol: false })); k.add(bl); k.visible = s > 0;
    return { a, wrist, k, s, phi: -.8, wr: .8, bl };
  });
  return { g, body, head, arms, eyes, brows, tails, mouth };
}

/* ── Tofu ── */
export function buildTofu() {
  const g = new THREE.Group(), U = { value: 0 }, H = 1.2, D = 1.15;
  const wob = m => { const p = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { p?.call(m, s, r); s.uniforms.uSk = U; s.vertexShader = 'uniform float uSk;\n' + s.vertexShader.replace('#include <project_vertex>', `{ float wy = (modelMatrix * vec4(transformed,1.)).y; transformed.x += uSk * wy * wy; }\n#include <project_vertex>`); }; const k = m.customProgramCacheKey?.() || ''; m.customProgramCacheKey = () => 'wob' + m.type + (m.side) + (m.map ? 1 : 0) + (m === ol ? 'o' : ''); return m; };
  const ol = outlineMat(.035); wob(ol);
  const mat = wob(toon(0xfffaf0, { emissive: 0x4a4038 })), bandM = wob(toon(0xd8232c)), green = wob(toon(0x7cc24a));
  const fc = document.createElement('canvas'); fc.width = 256; fc.height = 176; const fg = fc.getContext('2d'), ft = tex(fc), faceM = wob(new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false }));
  let expr = '';
  const face = e => {
    if (e === expr) return; expr = e; fg.clearRect(0, 0, 256, 176); fg.fillStyle = fg.strokeStyle = '#1b0d14'; fg.lineWidth = 11; fg.lineCap = fg.lineJoin = 'round'; const L = 68, Rr = 188;
    fg.fillStyle = '#ff9c8f'; for (const x of [L - 26, Rr + 26]) { fg.beginPath(); fg.ellipse(x, 100, 19, 11, 0, 0, 7); fg.fill(); } fg.fillStyle = '#1b0d14';
    const eye = (x, r) => { fg.beginPath(); fg.ellipse(x, 64, r * .85, r, 0, 0, 7); fg.fill(); fg.fillStyle = '#fff'; fg.beginPath(); fg.arc(x - r * .28, 64 - r * .38, r * .36, 0, 7); fg.fill(); fg.fillStyle = '#1b0d14'; };
    if (e === 'ok') { eye(L, 21); eye(Rr, 21); fg.beginPath(); fg.arc(128, 92, 17, .3, Math.PI - .3); fg.stroke(); }
    if (e === 'peur') { for (const x of [L, Rr]) { fg.fillStyle = '#fff'; fg.beginPath(); fg.arc(x, 62, 27, 0, 7); fg.fill(); fg.lineWidth = 7; fg.stroke(); fg.fillStyle = '#1b0d14'; fg.beginPath(); fg.arc(x, 64, 8, 0, 7); fg.fill(); } fg.lineWidth = 9; fg.beginPath(); fg.moveTo(98, 122); for (let i = 1; i < 7; i++) fg.lineTo(98 + i * 10, 122 + (i % 2 ? -9 : 5)); fg.stroke(); fg.fillStyle = '#7ec8ff'; fg.beginPath(); fg.ellipse(226, 30, 9, 15, .3, 0, 7); fg.fill(); }
    if (e === 'aie') { for (const [x, s] of [[L, 1], [Rr, -1]]) { fg.beginPath(); fg.moveTo(x - 20 * s, 44); fg.lineTo(x + 16 * s, 63); fg.lineTo(x - 20 * s, 82); fg.stroke(); } fg.beginPath(); fg.ellipse(128, 120, 17, 22, 0, 0, 7); fg.fill(); fg.fillStyle = '#ff7a70'; fg.beginPath(); fg.ellipse(128, 130, 11, 9, 0, 0, 7); fg.fill(); }
    if (e === 'cool') { for (const x of [L, Rr]) { fg.beginPath(); fg.arc(x, 70, 20, Math.PI + .25, -.25); fg.stroke(); } fg.beginPath(); fg.arc(128, 88, 22, .15, Math.PI - .15); fg.stroke(); }
    ft.needsUpdate = true;
  };
  const tops = [[-.42, .1, .1], [-.1, -.2, .5], [.22, .18, 1.2], [.5, -.12, 2], [.06, .28, .3], [-.56, -.28, 1]];
  let parts = [], L = -.8, Rr = .8;
  const outl = m => { const o = new THREE.Mesh(m.geometry, ol); m.add(o); m.castShadow = true; return m; };
  function build() {
    for (const p of parts) { g.remove(p); p.geometry.dispose(); } parts = []; const w = Rr - L, c = (L + Rr) / 2, rad = Math.min(.13, w * .3);
    const add = m => { g.add(m); parts.push(m); return m; };
    const b = add(outl(new THREE.Mesh(new RoundedBoxGeometry(w, H, D, 5, rad), mat))); b.position.y = H / 2;
    const bd = add(outl(new THREE.Mesh(new RoundedBoxGeometry(w + .06, .17, D + .06, 3, .05), bandM))); bd.position.y = H * .84;
    const f = add(new THREE.Mesh(new THREE.PlaneGeometry(Math.min(1.12, w * .92), Math.min(1.12, w * .92) * .69, 4, 6), faceM)); f.position.set(0, H * .43, D / 2 + .03);
    for (const [x, z, r] of tops) if (x > L + .1 && x < Rr - .1) { const t = add(outl(new THREE.Mesh(new THREE.TorusGeometry(.09, .045, 8, 14), green))); t.position.set(x - c, H + .05, z); t.rotation.set(Math.PI / 2, 0, r); }
  }
  build(); face('ok');
  return {
    g, U, face, H, D, mat, get w() { return Rr - L; },
    reset() { L = -.8; Rr = .8; build(); },
    // Coupe à l'abscisse locale lx. Renvoie le morceau tombé { w, cx } (positions relatives à l'ancien centre).
    cut(lx) { const c = (L + Rr) / 2, w = Rr - L; let x = Math.max(-w / 2 + .14, Math.min(w / 2 - .14, lx)); const keepLeft = x > 0; const off = keepLeft ? { w: w / 2 - x, cx: (x + w / 2) / 2 } : { w: x + w / 2, cx: (x - w / 2) / 2 }; if (keepLeft) Rr = c + x; else L = c + x; const shift = (L + Rr) / 2 - c; build(); return { ...off, shift, dir: keepLeft ? 1 : -1 }; },
    chunk(w) { const m = mesh(new RoundedBoxGeometry(Math.max(.08, w), H, D, 4, Math.min(.1, w * .3)), toon(0xfffaf0, { emissive: 0x4a4038 })); return m; },
  };
}

/* ── Ligne de découpe lumineuse ── */
const slashV = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const slashF = `varying vec2 vUv; uniform float uF,uA,uT,uW; uniform vec3 uC;
float h(float n){return fract(sin(n*91.7)*4375.5);}
void main(){ float x=abs(vUv.x-.5)*2.; float v=vUv.y;
 if(uW>0.){ float d=step(.35,fract(v*16.-uT*2.5)); float a=smoothstep(.26,.1,x)*d*uW*.95 + smoothstep(1.,.0,x)*.22*uW; gl_FragColor=vec4(uC,a*smoothstep(0.,.05,v)); return; }
 if(v>uF) discard; float b=uF-v; float j=(h(floor(v*70.))-.5)*.12; float xx=abs((vUv.x-.5)*2.+j);
 float core=smoothstep(.16,.02,xx); float glow=exp(-xx*4.5); float tr=exp(-b*5.); float head=exp(-b*26.);
 vec3 c=mix(uC,vec3(1.,.95,.8),clamp(core*tr+head,0.,1.)); float a=(core*(.35+tr)+glow*tr*.8+head*glow*1.4)*uA; gl_FragColor=vec4(c*1.3,a); }`;
export class Slash {
  constructor(S, x0, z0, x1, z1) {
    this.x0 = x0; this.z0 = z0; this.x1 = x1; this.z1 = z1; const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz);
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, l), new THREE.ShaderMaterial({ vertexShader: slashV, fragmentShader: slashF, transparent: true, depthWrite: false, blending: THREE.NormalBlending, uniforms: { uF: { value: 0 }, uA: { value: 1 }, uT: { value: 0 }, uW: { value: .01 }, uC: { value: new THREE.Color(0xe3101c) } } }));
    this.m.rotation.set(-Math.PI / 2, 0, Math.atan2(-dx, -dz), 'YXZ'); this.m.rotation.order = 'YXZ'; this.m.rotation.set(-Math.PI / 2, Math.atan2(-dx, -dz), 0); this.m.position.set((x0 + x1) / 2, .035, (z0 + z1) / 2); this.m.renderOrder = 3; S.add(this.m);
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(.2, .5); sh.lineTo(0, 1.9); sh.lineTo(-.2, .5); this.b = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: 0xfff3cf, transparent: true, opacity: .95, side: THREE.DoubleSide })); const o = new THREE.Mesh(this.b.geometry, new THREE.MeshBasicMaterial({ color: 0xff3a1a, transparent: true, opacity: .75, side: THREE.DoubleSide })); o.scale.set(2, 1.15, 1); o.position.z = -.02; this.b.add(o); this.b.visible = false; S.add(this.b); this.S = S;
  }
  at(z) { return this.x0 + (this.x1 - this.x0) * (z - this.z0) / (this.z1 - this.z0); }
  warn(k, t) { const u = this.m.material.uniforms; u.uW.value = .25 + k * .75; u.uT.value = t; }
  go() { this.m.material.uniforms.uW.value = 0; this.b.visible = true; }
  set(f, a) { const u = this.m.material.uniforms; u.uF.value = f; u.uA.value = a; const z = this.z0 + (this.z1 - this.z0) * Math.min(1, f); this.z = z; this.b.position.set(this.at(z), 0, z); this.b.visible = f < 1; this.b.scale.y = .8 + Math.random() * .4; }
  kill() { this.S.remove(this.m, this.b); this.m.geometry.dispose(); this.m.material.dispose(); this.b.geometry.dispose(); }
}
