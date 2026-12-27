// Les gourmands du comptoir : des animaux en buste, tous construits sur le même modèle.
import { THREE, PI, V, C, F, unir, boule, tour, tube, rnd, vers, nappe, borne } from './formes.js';

const bande = (v, f) => Math.sin(v * f) > .35;
// c : pelage, m : museau, o : oreilles, n : truffe, fn : dessin du pelage sur la tête
export const ESPECES = {
  chat: { c: '#ff9a45', m: '#fff1dc', o: 'pointe', oi: '#ffb7b0', n: '#ff7f8f', moust: 1, voix: 620, fn: (q, x, y, z) => { if (y > .35 && Math.abs(x) < .5 && bande(x, 17)) q.set('#d9661a'); if (Math.abs(x) > .72 && bande(y, 14)) q.set('#d9661a'); } },
  ours: { c: '#a9683c', m: '#f0cfa0', o: 'ronde', oi: '#f0b78a', n: '#3a2020', voix: 190 },
  lapin: { c: '#fbf3f4', m: '#ffffff', o: 'longue', oi: '#ffb3c6', n: '#ff8fab', dents: 1, voix: 760 },
  cochon: { c: '#ffa9b8', m: '#ff8fa3', o: 'pliee', oi: '#ff8fa3', n: 'groin', voix: 330 },
  panda: { c: '#ffffff', m: '#ffffff', o: 'ronde', co: '#2d2838', oi: '#2d2838', n: '#2d2838', corps: '#2d2838', voix: 260, fn: (q, x, y, z) => { if (((Math.abs(x) - .4) / .25) ** 2 + ((y - .08) / .3) ** 2 < 1 && z > 0) q.set('#2d2838'); } },
  renard: { c: '#f0602c', m: '#fff3e4', o: 'pointe', co: '#e2521f', oi: '#4a2430', n: '#2d1a24', voix: 540, fn: (q, x, y, z) => { if (z > .1 && y < -.02 + Math.abs(x) * .55) q.set('#fff3e4'); } },
  pingouin: { c: '#2e3a66', m: '#ffb23d', o: '', n: 'bec', corps: '#2e3a66', voix: 480, fn: (q, x, y, z) => { if (z > .2 && ((Math.abs(x) - .3) / .42) ** 2 + ((y + .05) / .6) ** 2 < 1) q.set('#ffffff'); } },
  raton: { c: '#8f96ad', m: '#ffffff', o: 'pointe', oi: '#e8e8f4', n: '#2b2836', voix: 430, fn: (q, x, y, z) => { if (z > .1 && y > -.14 && y < .28 - Math.abs(x) * .12 && Math.abs(x) > .1) q.set('#3a3850'); else if (z > .1 && y >= .28 - Math.abs(x) * .12 && y < .44) q.set('#f4f5ff'); } },
  lion: { c: '#ffc35a', m: '#fff0cf', o: 'ronde', oi: '#ff9d5a', n: '#7a3320', crin: '#c9562a', voix: 220 },
  koala: { c: '#a9b4cb', m: '#d9e0ee', o: 'grande', oi: '#f3d9e4', n: 'gros', voix: 300 },
};

export function creerBete(nom) {
  const e = ESPECES[nom], g = new THREE.Group(), tete = new THREE.Group(), poil = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .75, sheen: .7, sheenRoughness: .5, sheenColor: C('#ffd9e8') }), lisse = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .18, clearcoat: .6 });
  const mesh = (geo, mat, par) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; par.add(m); return m; };
  const S = [1.06, .94, .92], tet = [F(boule(1, 56), e.c, [0, 0, 0], { s: S, fn: e.fn && ((q, x, y, z) => e.fn(q, x, y, z)) })], corps = e.corps || e.c, co = e.co || e.c;
  // oreilles
  const paire = f => [-1, 1].flatMap(f);
  if (e.o === 'ronde' || e.o === 'grande') { const r = e.o === 'grande' ? .5 : .32, d = e.o === 'grande' ? .98 : .74, h = e.o === 'grande' ? .42 : .74; tet.push(...paire(s => [F(boule(r, 26), co, [s * d, h, -.08], { s: [1, 1, .5] }), F(boule(r * .66, 22), e.oi, [s * d, h - .01, .06], { s: [1, 1, .45] })])); }
  if (e.o === 'pointe') tet.push(...paire(s => [F(new THREE.ConeGeometry(.35, .68, 24, 6), co, [s * .6, .92, -.05], { r: [0, 0, -s * .3], s: [1, 1, .55] }), F(new THREE.ConeGeometry(.22, .48, 20, 4), e.oi, [s * .59, .87, .08], { r: [.05, 0, -s * .3], s: [1, 1, .5] })]));
  if (e.o === 'longue') tet.push(...paire(s => [F(boule(.24, 26), co, [s * .4, 1.36, -.1], { r: [0, 0, -s * .16], s: [1, 2.8, .55] }), F(boule(.14, 20), e.oi, [s * .4, 1.36, .02], { r: [0, 0, -s * .16], s: [1, 3.4, .4] })]));
  if (e.o === 'pliee') tet.push(...paire(s => [F(new THREE.ConeGeometry(.34, .6, 20, 5), '#ff96a8', [s * .62, .8, .16], { r: [.95, 0, -s * .5], s: [1, 1, .4] })]));
  if (e.crin) for (let i = 0; i < 17; i++) { const a = i / 17 * 2 * PI; tet.push(F(boule(.36, 16), e.crin, [Math.cos(a) * 1.03, Math.sin(a) * .98, -.26 + .08 * (i % 2)], { s: [1, 1, .8], fn: (q, x, y) => q.offsetHSL(0, 0, (i % 2) * .05) })); }
  // museau
  if (e.n === 'groin') tet.push(F(boule(.36, 28), e.m, [0, -.16, .86], { s: [1.1, .8, .55] }));
  else if (e.n !== 'bec') tet.push(F(boule(.4, 28), e.m, [0, -.24, .72], { s: [1.12, .74, .7] }));
  mesh(unir(tet), poil, tete);
  // truffe, moustaches
  const lis = [];
  if (e.n === 'groin') lis.push(...[-1, 1].map(s => F(boule(.075, 14), '#a8405c', [s * .13, -.15, 1.045], { s: [.75, 1.1, .4] })));
  else if (e.n === 'bec') lis.push(F(new THREE.ConeGeometry(.26, .5, 24, 6), '#ffb23d', [0, -.12, 1.0], { r: [PI / 2, 0, 0], s: [1.15, 1, .55] }));
  else if (e.n === 'gros') lis.push(F(boule(.2, 24), '#3a3648', [0, -.05, .97], { s: [.85, 1.25, .6] }));
  else lis.push(F(boule(.12, 20), e.n, [0, -.07, 1.0], { s: [1.15, .75, .7] }));
  if (e.moust) for (const s of [-1, 1]) for (const k of [-1, 0, 1]) lis.push(F(tube([[s * .36, -.22 + k * .06, .9], [s * .68, -.2 + k * .12, .9], [s * .98, -.24 + k * .2, .76]], .011, 8, 5), '#fffaf0'));
  if (e.dents) lis.push(...[-1, 1].map(s => F(boule(.07, 12), '#fff', [s * .06, -.4, .98], { s: [.8, 1.1, .4] })));
  mesh(unir(lis), lisse, tete);
  // joues roses
  const joue = new THREE.MeshBasicMaterial({ color: '#ff5f86', transparent: true, opacity: .34, depthWrite: false, map: rond() });
  for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(.46, .36), joue); q.position.set(s * .66, -.2, .75); q.lookAt(s * 1.6, -.35, 2.1); tete.add(q); }
  // yeux ouverts ou plissés de plaisir, sourcils, bouche
  const yeux = new THREE.Group(), joie = new THREE.Group(), sour = new THREE.Group(), noir = new THREE.MeshPhysicalMaterial({ color: '#1d1220', roughness: .08, clearcoat: 1 }), blanc = new THREE.MeshBasicMaterial({ color: '#fff' }), sombre = e.fn && (nom === 'panda' || nom === 'raton');
  const X = nom === 'pingouin' ? .3 : .37, Y = .1, Z = .855; tete.add(yeux, joie, sour);
  for (const s of [-1, 1]) {
    const o = new THREE.Group(); o.position.set(s * X, Y, Z); o.rotation.y = s * .3; yeux.add(o); const b = mesh(boule(.135, 22), noir, o); b.scale.set(1, 1.2, .55); if (sombre) { const h = new THREE.Mesh(boule(.15, 22), blanc); h.scale.set(1, 1.2, .4); h.position.z = -.012; o.add(h); }
    for (const [x, y, r] of [[-.035, .06, .045], [.045, -.05, .022]]) { const w = new THREE.Mesh(boule(r, 10), blanc); w.position.set(x, y, .068); o.add(w); }
    const a = new THREE.Mesh(new THREE.TorusGeometry(.12, .032, 8, 20, PI), sombre ? blanc : noir); a.position.set(s * X, Y - .03, Z + .05); a.rotation.y = s * .3; joie.add(a);
    const c = new THREE.Mesh(new THREE.CapsuleGeometry(.032, .2, 4, 8), sombre ? blanc : new THREE.MeshStandardMaterial({ color: '#3a1f28' })); c.position.set(s * X, Y + .27, Z + .03); c.userData.s = s; sour.add(c);
  }
  const bouche = new THREE.Group(); bouche.position.set(0, e.n === 'groin' ? -.5 : e.n === 'bec' ? -.36 : -.42, e.n === 'groin' ? .84 : .9); const bo = new THREE.Mesh(boule(.2, 22), new THREE.MeshStandardMaterial({ color: '#6e1526', roughness: .5 })); bo.scale.set(1.15, 1, .42); const la = new THREE.Mesh(boule(.12, 16), new THREE.MeshStandardMaterial({ color: '#ff6f86', roughness: .35 })); la.position.set(0, -.09, .045); la.scale.set(1.1, .7, .4); bouche.add(bo, la); bouche.rotation.x = .28; tete.add(bouche);
  // corps et pattes posées sur le comptoir
  const buste = mesh(unir([F(tour([[.0, -1.6], [1.02, -1.6], [1.0, -.7], [.86, -.1], [.62, .3], [0, .5]], 40), corps, [0, 0, 0], { s: [1, 1, .82] }), F(boule(.72, 30), nom === 'panda' || nom === 'pingouin' ? '#ffffff' : e.m, [0, -.72, .34], { s: [.95, 1.15, .72] })]), poil, g); buste.position.y = .2;
  const pattes = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .78, .1, .2); mesh(unir([F(tube([[0, .15, 0], [s * .1, .1, .4], [s * .02, .02, .8]], .21, 14, 14), corps), F(boule(.25, 22), nom === 'pingouin' ? corps : nom === 'renard' ? '#4a2430' : corps, [s * .02, .03, .86], { s: [1.05, .72, 1.1] })]), poil, p); g.add(p); return p; });
  tete.position.y = 1.32; g.add(tete);
  // crème sur le nez, suie sur la tête
  const pate = mesh(unir([F(boule(.2, 16), '#fffaf2', [0, 0, 0], { s: [1.2, .7, .8] }), F(boule(.13, 14), '#fffaf2', [.12, .1, .02]), F(boule(.12, 14), '#fffaf2', [-.1, .1, .0]), F(boule(.09, 12), '#fffaf2', [.02, .2, 0])]), lisse, tete); pate.position.set(0, .02, 1.1); pate.scale.setScalar(.001);
  const b = { nom, g, tete, x: 0, y: -3.2, but: -3.2, hum: 'attend', mach: 0, creme: 0, suie: 0, saut: 0, t: rnd(0, 9), clin: 2, regard: V(0, .3, 1), chapeau: null, voix: e.voix, haut: e.o === 'longue' ? 1.0 : e.o === 'grande' ? .8 : .86,
    tick(dt) {
      b.t += dt; b.y = vers(b.y, b.but, 9, dt); b.saut = Math.max(0, b.saut - dt * 1.4); const bond = Math.abs(Math.sin(b.saut * PI * 3)) * .28 * Math.min(1, b.saut * 2);
      g.position.set(b.x, b.y + bond, -3.95); const imp = b.hum === 'presse', fa = b.hum === 'fache' || imp, con = b.hum === 'content' || (b.mach > 0 && b.hum !== 'beurk');
      b.mach = Math.max(0, b.mach - dt); const m = b.mach > 0 ? .5 + .5 * Math.sin(b.t * 22) : 0;
      const but = b.mach > 0 ? .25 + m * .75 : b.hum === 'content' ? .95 : b.hum === 'beurk' ? .5 : b.hum === 'surpris' ? 1.15 : fa ? .2 : .32 + .06 * Math.sin(b.t * 2); b.bo = vers(b.bo ?? .3, but, 18, dt); bouche.scale.set(b.hum === 'surpris' ? .7 : 1, Math.max(.12, b.bo), 1);
      b.clin -= dt; if (b.clin < -.13) b.clin = rnd(1.6, 4.5); yeux.visible = !con; joie.visible = con; const fe = b.hum === 'beurk' ? .22 : b.clin < 0 ? .12 : b.hum === 'surpris' ? 1.25 : 1; yeux.children.forEach(o => { o.scale.y = vers(o.scale.y, fe, 26, dt); });
      sour.visible = fa || b.hum === 'surpris' || b.hum === 'beurk'; sour.children.forEach(c => { c.rotation.z = PI / 2 + c.userData.s * (fa ? .45 : -.3); c.position.y = Y + (b.hum === 'surpris' ? .36 : .25); });
      const rx = borne((1.9 - b.regard.y) * .22, -.45, .42), ry = borne(b.regard.x * .16, -.5, .5); tete.rotation.x = vers(tete.rotation.x, rx + (b.mach > 0 ? m * .1 : 0) + (b.hum === 'beurk' ? -.15 : 0), 7, dt); tete.rotation.y = vers(tete.rotation.y, b.hum === 'beurk' ? .4 * Math.sin(b.t * 9) : ry, 9, dt); tete.rotation.z = Math.sin(b.t * 1.7) * .05 + (b.hum === 'content' ? Math.sin(b.t * 9) * .1 : 0);
      tete.position.y = 1.32 + Math.sin(b.t * 2.2) * .02; pattes.forEach((p, i) => { p.rotation.x = imp ? -Math.max(0, Math.sin(b.t * 16 + i * PI)) * .28 : b.hum === 'content' ? -.5 - Math.sin(b.t * 14 + i * PI) * .3 : 0; });
      pate.scale.setScalar(Math.max(.001, vers(pate.scale.x, b.creme ? 1.25 : .001, 12, dt))); poil.color.setScalar(vers(poil.color.r, b.suie ? .13 : 1, 9, dt));
    } };
  b.jeter = () => { g.removeFromParent(); g.traverse(o => { o.geometry?.dispose(); }); };
  return b;
}
let _r; const rond = () => _r ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), s = k.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, '#fff'); s.addColorStop(.5, '#ffffffb0'); s.addColorStop(1, '#fff0'); k.fillStyle = s; k.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
