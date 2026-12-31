// « Hop » : rendu, lumières, ombres ; monte et démonte les mondes.
import { brancherBruit } from '../../commun/rendu/bruit.js';
import { THREE, PI, C, U, borne } from './formes.js';
import { terrain } from './terrain.js';
import { AMB, ciel, habiller } from './decor.js';
import { creerObjets } from './objets.js';
import { creerBetes, creerGerboise } from './perso.js';
import { creerEffets } from './effets.js';
import { creerImage } from './image.js';
import { cuireNuages } from './lointains.js';
import { MONDES } from './mondes.js';
import { caseEn, PENTES, posPlate } from './physique.js';
import '../../commun/rendu/lumieres.js';
export { THREE, MONDES, AMB };

export async function creerScene(root, leger) {
  const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); brancherBruit(R, true); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping; root.prepend(R.domElement); cuireNuages(R); const img = creerImage(R, leger);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 900); S.fog = new THREE.Fog(0xffffff, 34, 150);
  const hemi = new THREE.HemisphereLight(), sol = new THREE.DirectionalLight(), contre = new THREE.DirectionalLight('#fff', .5); sol.castShadow = true; sol.shadow.mapSize.setScalar(leger ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -21, right: 21, top: 20, bottom: -20, near: 1, far: 70 }); sol.shadow.normalBias = .05; sol.shadow.bias = -.0005; sol.shadow.radius = 3; S.add(hemi, sol, sol.target, contre, contre.target);
  const lampe = new THREE.PointLight('#ffe2b0', 0, 15, 1.5), rel = [0, 1, 2].map(() => new THREE.PointLight('#fff', 0, 13, 1.6)); S.add(lampe, ...rel);
  const cl = ciel(); S.add(cl); const fx = creerEffets(S, leger), hero = creerGerboise(); hero.monter(S);
  const ombre = new THREE.Mesh(new THREE.CircleGeometry(.42, 24).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, uniforms: { o: { value: .4 } }, vertexShader: 'varying vec2 q; void main(){ q=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 q; uniform float o; void main(){ gl_FragColor=vec4(.08,.03,.2,o*smoothstep(.5,.12,length(q))); }' })); ombre.renderOrder = 4; S.add(ombre);
  let m = null, ech = 1; const o = {}, taille = () => { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; const r = Math.min(devicePixelRatio, leger ? 1.75 : 2, Math.sqrt((leger ? 1.5e6 : 3.4e6) / (w * h))) * ech; R.setPixelRatio(r); R.setSize(w, h, false); img.taille(Math.floor(w * r), Math.floor(h * r)); cam.aspect = w / h; cam.updateProjectionMatrix(); U.uH.value = fx.u.uH.value = h * r; }; taille(); addEventListener('resize', taille);
  const vider = g => g.traverse(q => { q.geometry?.dispose(); if (q.material) for (const t of [q.material].flat()) if (!t.map) t.dispose(); q.dispose?.(); });

  function monter(i) {
    if (m) { for (const g of [m.ter.G, m.dec.G, m.obj.G, m.bet.G]) { S.remove(g); vider(g); } }
    const id = MONDES[i].id, A = AMB[id], M = MONDES[i].faire(); U.uHaut.value.set(A.haut); U.uBas.value.set(A.bas); U.uSol.value.set(A.sol); U.uNuit.value = A.nuit || 0; U.uAstre.value.set(...A.astre).normalize(); cl.u.uNuages.value = A.nuages; cl.u.uAurore.value = A.aurore || 0; cl.u.uNoir.value = A.noir || 0;
    S.fog.color.set(A.bas).lerp(C(A.haut), A.noir ? .4 : .12); hemi.color.set(A.haut).lerp(C('#ffffff'), .62); hemi.groundColor.set(A.terre); hemi.intensity = A.ciel * 1.25; sol.color.set(A.sol); sol.intensity = A.force; contre.color.set(A.bas); contre.intensity = A.noir ? .25 : .7;
    const ter = terrain(M, A, leger), dec = habiller(M, A, id, ter.T, ter.P, leger), obj = creerObjets(M, A, id, fx), bet = creerBetes(M, id); S.add(ter.G, dec.G, obj.G, bet.G); m = { i, id, A, M, ter, dec, obj, bet }; return m;
  }
  // appui sous le personnage : l'ombre aide à viser
  function dessous(J) { const { M } = m, c = Math.floor(J.x); let h = -99; for (let y = Math.floor(J.y + .3); y >= 0; y--) { const k = caseEn(M, c, y); if (k) { h = k === 1 ? y + 1 : y + PENTES[k][0] + (PENTES[k][1] - PENTES[k][0]) * (J.x - c); if (h <= J.y + .3) break; } } for (const p of M.plates) if (Math.abs(p.mx - J.x) < p.ex) { posPlate(p, J.t, J, o); if (o.ok && Math.abs(o.x - J.x) < p.w / 2 + .1 && o.y <= J.y + .15 && o.y > h) h = o.y; } return h; }
  // pour la version Rust (outils/scene-test/vivant/relever.mjs) : d'abord ce que les mondes partagent (ciel, lumières, personnage, étincelles), puis chaque monde à part, et ce que le jeu y anime
  function releve(lieu) {
    if (m) { for (const g of [m.ter.G, m.dec.G, m.obj.G, m.bet.G]) S.remove(g); m = null; } if (!lieu) { fx.un({ x: 0, y: 0 }); const h = hero.noeuds; for (const o of [...h.yeux, ...h.rire]) o.visible = true; return { scenes: { lieu: S }, cameras: { cam }, brutes: [fx.points.geometry, h.queue.geometry], noms: { U, ciel: cl, cu: { nuages: cl.u.uNuages, aurore: cl.u.uAurore, noir: cl.u.uNoir }, hemi, soleil: sol, contre, lampe, rel, ombre, om: ombre.material.uniforms.o, fx: fx.points, fxH: fx.u.uH, heros: h } }; }
    const nombre = o => Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === 'number')), { ter, dec, obj, bet } = monter(MONDES.findIndex(w => w.id === lieu)), racine = new THREE.Group(); m = null; racine.add(ter.G, dec.G, obj.G, bet.G);
    return { scenes: { lieu: racine }, serre: .004, plus: { eau: dec.eauY, vie: Object.fromEntries(Object.entries(dec.vie).map(([k, L]) => [k, L.map(nombre)])) }, noms: { U,
      voiles: ter.voiles.map(v => ({ f: v.f, mat: v.mat, cotes: v.cotes })), moulins: dec.vie.moulins.map(q => q.n), ballons: dec.vie.ballons.map(q => q.n), papillons: dec.vie.papillons.map(q => ({ g: q.n, a: q.a, b: q.b })), manege: dec.vie.roues.map(q => ({ n: q.n, cab: q.cab })),
      plates: obj.plates.map(g => ({ g, m: g.m, b: g.b, h: g.h, cadre: g.cadre, ...(g.p.k === 'lum' ? { mm: g.m.material, mh: g.h.material, mc: g.cadre.material } : {}) })), roues: obj.roues.map(r => r.m), etoiles: obj.iE, grandes: obj.grandes.map(g => ({ g: g.g, m: g.m, mat: g.mat, mh: g.h.material })), champis: obj.champis.map(c => ({ m: c.m, mh: c.h?.material })), reps: obj.reps.map(r => ({ g: r.g, h: r.h, ml: r.l.material, gris: r.u })),
      lampes: obj.lampes.map(l => ({ P: l.P, mc: l.c.material, l: l.l, ml: l.l.material })), vents: obj.vents.map(v => ({ f: v.u.uF, helice: v.helice })), cloche: obj.cloche, bat: obj.bat, betes: bet.L.map(g => ({ g, c: g.c, pieds: g.pieds, res: g.res, roule: g.roule, ailes: g.ailes })) } };
  }
  return {
    releve, R, S, cam, fx, rendre() { img.rendre(S, cam, cam.position.z, m.A.image); }, affiner(k) { ech = k; taille(); }, hero, ombre, monter, get m() { return m; }, dessous,
    tick(t, dt, J, cx, cy) {
      U.uT.value = t; m.obj.tick(t, dt, J, cx); m.bet.tick(t, dt, J, cx); for (const a of m.dec.anim) a(t); fx.tick(dt);
      for (const v of m.ter.voiles) { const de = J.x > v.x - .55 && J.x < v.x + v.w + .55 && J.y > v.y - .6 && J.y < v.y + v.h; v.vu = de; v.o += ((de ? 0 : 1) - v.o) * Math.min(1, dt * 9); v.mat.opacity = v.o; v.f.visible = v.o > .01; v.cotes.forEach(c => { c.visible = v.o > .01; }); }
      const p = leger ? .5 : .25, gx = Math.round(cx / p) * p, gy = Math.round(cy / p) * p; sol.target.position.set(gx, gy, -1); sol.position.set(gx - 11, gy + 23, 15); contre.target.position.set(cx, cy, 0); contre.position.set(cx + 8, cy + 3, -12); cl.position.copy(cam.position);
      if (m.A.noir) { lampe.position.set(J.x, J.y + 1.3, 1.8); lampe.intensity = 12 + Math.sin(t * 5) * .8; const L = []; for (const l of m.obj.lampes) if (l.v > .05) L.push([l.f.x, l.f.y + .8, 46 * l.v, '#ffe9a8']); for (const c of m.obj.champis) L.push([c.c.x, c.c.y + 1.4, 17 + 60 * Math.abs(c.d), '#ff7fe0']); m.obj.reps.forEach((r, i) => J.rep >= i && L.push([r.g.position.x, r.g.position.y + 1.8, 14, '#ffd8a0'])); L.push([m.M.cloche.x, m.M.cloche.y + 3, 40, '#ffd88f']); L.sort((a, b) => Math.abs(a[0] - cx) - Math.abs(b[0] - cx)); rel.forEach((r, i) => { const l = L[i]; if (!l) return r.intensity = 0; r.position.set(l[0], l[1], 1.6); r.color.set(l[3]); r.intensity = l[2]; }); } else { lampe.intensity = 0; rel.forEach(r => { r.intensity = 0; }); }
      const h = dessous(J), d = J.y - h; ombre.visible = h > -50 && d < 12 && hero.g.visible; ombre.position.set(J.x, h + .05, 0); ombre.scale.setScalar(borne(1.15 - d * .06, .5, 1.2)); ombre.material.uniforms.o.value = borne(.55 - d * .03, .22, .55);
    },
    destroy() { removeEventListener('resize', taille); img.destroy(); R.dispose(); R.domElement.remove(); },
  };
}
