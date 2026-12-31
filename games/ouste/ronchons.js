// Les Ronchons du Val : une bogue de châtaigne, un champignon, une bouillotte qui fume et un gros rocher moussu ; leur visage et leurs mouvements, communs à tous. Les autres corps sont dans corps.js.
// Repère : ils regardent vers +z, posés sur y = 0.
import { enRust } from '../../commun/rendu/peintre.js';
import { THREE, PI, C, borne, mel, doux, rnd, peint, pose, fusion, boule, tour, tuyau, tige, matiere, toile, fourrure, semer, greffe, chapeau, matChapeau } from './formes.js';
import { AUTRES } from './corps.js';
const F = (g, c, p = [0, 0, 0], { r = [0, 0, 0], s = 1, fn } = {}) => pose(peint(g, c, fn), p[0], p[1], p[2], r[1], s, r[0], r[2]);
let _r; const rond = () => _r ||= toile(64, 64, k => { const s = k.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, '#fff'); s.addColorStop(.5, '#ffffffb0'); s.addColorStop(1, '#fff0'); k.fillStyle = s; k.fillRect(0, 0, 64, 64); });
const maille = (geo, m, par) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
const cire = () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, clearcoat: .55, clearcoatRoughness: .25, envMapIntensity: .8 }), mat = () => matiere({ roughness: .82, envMapIntensity: .6 });
// petite fleur qui pousse sur la tête quand la mauvaise humeur est partie
const eclose = c => { const L = [F(tige([[0, 0, 0], [.02, .12, .01], [0, .24, 0]], .018, .014, 8, 6), '#4fae4a')]; for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; L.push(F(boule(.075, 12), c, [Math.cos(a) * .085, .27, Math.sin(a) * .085], { s: [1, .45, 1] })); } L.push(F(boule(.055, 12), '#ffd24a', [0, .29, 0])); return fusion(L); };

/* ── Les corps : chacun rend { haut, vis: [y, z, taille] } ── */
const CORPS = {
  piquou(g, leger) {
    const m = mat(), R = .46, corps = maille(semer(F(boule(R, leger ? 36 : 50), '#8fae3a', [0, R + .06, 0], { fn: (q, x, y, z) => { const d = Math.hypot(x, (y + .02) * 1.15, z - R); q.lerp(C('#f6dfa8'), doux(.38, .27, d)); q.lerp(C('#5f8a2c'), doux(.1, -.4, y) * .5); } }), (x, y, z) => doux(.3, .5, Math.hypot(x, (y - R - .04) * 1.15, z - R)) * (y < .16 ? .4 : 1)), m, g); fourrure(corps, { long: .17, dens: 26, couches: leger ? 12 : 20, peigne: [0, -.12, -.15] });
    // la châtaigne qui dépasse
    maille(fusion([F(tour([[0, .3], [.03, .27], [.13, .12], [.2, 0], [.19, -.1], [0, -.12]], 28), '#8a3f1e', [.02, .98, -.05], { r: [-.2, 0, -.18], fn: (q, x, y) => q.multiplyScalar(.75 + .9 * doux(0, .28, y)) }), ...[-1, 1].map(s => F(boule(.12, 16), '#6a4326', [s * .2, .05, .1], { s: [1, .55, 1.4] }))]), cire(), g); return { haut: 1.24, vis: [.5, .4, .92], cil: '#5a3a1e', bras: ['#6f9632', .47, .4, .08] };
  },
  bougonnet(g, leger) {
    maille(fusion([F(tour([[0, 0], [.3, .01], [.36, .1], [.33, .34], [.3, .62], [.27, .8], [0, .84]], 40), '#fff0da', [0, 0, 0], { fn: (q, x, y, z) => q.multiplyScalar(.9 + .06 * Math.sin(Math.atan2(x, z) * 18) + .08 * y) }), F(tour([[.25, .7], [.42, .6], [.46, .62], [.42, .7], [.28, .76]], 40), '#ffe2c0', [0, 0, 0], { fn: (q, x, y, z) => q.multiplyScalar(.86 + .14 * Math.sin(Math.atan2(x, z) * 30)) }), ...[-1, 1].map(s => F(boule(.13, 16), '#f2cfa8', [s * .19, .05, .12], { s: [1, .55, 1.3] }))]), mat(), g);
    const h = new THREE.Group(); h.position.y = .78; g.add(h); maille(chapeau(.68, .58, '#7a45d8', '#c878f4', leger ? 40 : 64), matChapeau(), h); return { haut: 1.4, vis: [.45, .32, .86], cil: '#5a2f8a', fl: ['#ffe27a'], bras: ['#fbe6cc', .4, .32, .06], mou: h };
  },
  bouillotte(g, leger) {
    const c = '#ff7a3c', n = leger ? 40 : 60, L = [F(tour([[0, .06], [.34, .07], [.4, .1], [.55, .3], [.6, .52], [.54, .76], [.38, .92], [.3, .95], [0, .95]], n), c, [0, 0, 0], { fn: (q, x, y, z) => { const a = Math.atan2(x, z); q.lerp(C('#ffb648'), doux(.75, .2, y) * .55); const w = Math.sin(a * 7) * .035; if (Math.abs(y - .22 - w) < .022 || Math.abs(y - .84 + w * .6) < .018) q.set('#fff2dc'); } })];
    L.push(F(tour([[0, .97], [.29, .97], [.34, .99], [.33, 1.03], [.2, 1.1], [.07, 1.13], [.05, 1.16], [.09, 1.2], [.09, 1.25], [0, 1.29]], n), '#ff9a4a', [0, 0, 0], { fn: (q, x, y) => { if (y > 1.14) q.set('#ffe0a0'); } }));
    L.push(F(tige([[.44, .38, 0], [.74, .5, .02], [.8, .78, .04], [.98, .94, .06]], .15, .075, 24, 18, 1.15), c), F(new THREE.TorusGeometry(.075, .026, 10, 22), '#fff2dc', [.985, .945, .06], { r: [PI / 2 - .7, .9, 0] }), F(tuyau([[-.44, .74, 0], [-.78, .86, 0], [-.92, .6, 0], [-.78, .34, 0], [-.48, .32, 0]], .055, 30, 12), '#ff9a4a'));
    for (const [x, z] of [[-.24, .22], [.24, .22], [0, -.3]]) L.push(F(boule(.1, 14), '#c9502a', [x, .05, z], { s: [1, .8, 1] })); maille(fusion(L), cire(), g); return { haut: 1.42, vis: [.55, .56, 1], cil: '#8a3214', fl: ['#8fd8ff'], fume: [.98, 1, .06] };
  },
  ronchon(g, leger) {
    const G = boule(1, leger ? 60 : 90), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .05 * Math.sin(x * 4.1 + 1) * Math.cos(z * 3.4) + .035 * Math.sin(y * 7 + x * 3) + .12 * Math.exp(-(((y + .45) / .5) ** 2)); p.setXYZ(i, x * 1.08 * k, y * 1.12 * k + 1.12, z * .94 * k); } G.computeVertexNormals(); const face = (x, y, z) => doux(.62, .86, Math.hypot(x * .82, (y - 1.2) * 1.02, z - 1)); // la mousse laisse le visage nu
    const co = maille(semer(peint(G, '#a893a8', (q, x, y, z) => { q.multiplyScalar(.86 + .13 * Math.sin(x * 9 + y * 5) * Math.sin(y * 11 - z * 6)); const f = Math.max(face(x, y, z), 0) * doux(.12, .5, y); q.lerp(C('#5f9a3a').lerp(C('#a6cf4c'), borne((y - .8) / 1.4)), f); }), (x, y, z) => face(x, y, z) * doux(.2, .5, y)), enRust(greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), { couleur: 'diffuseColor.rgb*=.84+.3*bf(vM.xy*5.+vM.z*4.);' }), 'ordinaire', { motif: 5 }), g); fourrure(co, { long: .15, dens: 34, couches: leger ? 10 : 18, peigne: [0, -.75, .1] });
    // cailloux des pieds, champignons et petit arbre sur la tête
    const L = [...[-1, 1].map(s => F(boule(.34, 22), '#8d7a92', [s * .52, .14, .42], { s: [1.1, .62, 1.35] }))]; for (const [x, y, z, s, c] of [[-.66, 1.92, .2, 1, '#ff6a5a'], [-.86, 1.7, .1, .7, '#ff8a4a'], [.82, 1.74, .16, .85, '#ff6a5a']]) L.push(F(tour([[0, 0], [.045, 0], [.04, .16], [0, .17]], 12), '#fff0da', [x, y, z], { s, r: [0, 0, -x * .5] }), F(tour([[.03, .13], [.15, .12], [.13, .2], [.07, .26], [0, .28]], 20), c, [x, y, z], { s, r: [0, 0, -x * .5], fn: (q, a, b, d) => { if (Math.sin(a * 60) * Math.sin(d * 55 + 1) > .5) q.set('#fff'); } })); maille(fusion(L), mat(), g);
    const arbre = new THREE.Group(); arbre.position.set(.12, 2.18, -.12); const B = [[0, .78, 0, .34], [.26, .62, .06, .25], [-.27, .64, 0, .26], [.04, .62, .24, .24], [0, 1.04, 0, .22]]; maille(F(tige([[0, -.1, 0], [.05, .25, 0], [0, .62, 0]], .07, .04, 10, 8), '#7a4a3a'), mat(), arbre); const fe = maille(semer(fusion(B.map(([x, y, z, r]) => F(boule(r, 18), '#ff9a3c', [x, y, z], { fn: (q, a, b) => q.lerp(C('#ffd45a'), borne(b / r * .6 + .3)) })))), mat(), arbre); fourrure(fe, { long: .12, dens: 20, couches: leger ? 8 : 12, peigne: [0, -.2, 0] }); g.add(arbre);
    return { haut: 3.35, vis: [1.24, .985, 1.85], bras: ['#8d7a92', 1.02, 1.1, .2], mou: arbre, r: 1.15, chef: 1, cil: '#4a6a2c', fl: ['#ff8fb8', -.35, 1.15, 1.9], pierre: 1 };
  },
  ...AUTRES,
};
export const ESPECES = Object.keys(CORPS);

export class Ronchon {
  libere() { this.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); this.g.removeFromParent(); }
  constructor(espece, leger = false) {
    const g = this.g = new THREE.Group(), c = this.corps = new THREE.Group(); g.add(c); this.espece = espece; const D = this.D = CORPS[espece](c, leger), [hy, hz, k] = D.vis; this.haut = D.haut; this.r = D.r || .55; this.chef = !!D.chef;
    /* visage : gros sourcils, paupières lourdes, moue ; puis yeux plissés et grand sourire */
    const v = this.visage = new THREE.Group(); v.position.set(0, hy, hz); v.scale.setScalar(k); c.add(v); const noir = new THREE.MeshPhysicalMaterial({ color: '#1d1220', roughness: .08, clearcoat: 1 }), lum = new THREE.MeshBasicMaterial({ color: '#fff' }), cil = new THREE.MeshStandardMaterial({ color: D.cil || '#5a3a2e', roughness: .8 });
    this.yeux = new THREE.Group(); this.joie = new THREE.Group(); this.sour = new THREE.Group(); v.add(this.yeux, this.joie, this.sour);
    for (const s of [-1, 1]) {
      const o = new THREE.Group(); o.position.set(s * .135, .05, -.012); o.rotation.y = s * .24; const w = maille(boule(.082, 26), lum, o); w.scale.set(1, 1.12, .5); const b = maille(boule(.06, 22), noir, o); b.scale.set(1, 1.16, .5); b.position.set(-s * .012, -.008, .02); this.yeux.add(o); o.userData.p = b; for (const [x, y, r] of [[-.018, .026, .019], [.02, -.022, .009]]) { const q = new THREE.Mesh(boule(r, 10), lum); q.position.set(x - s * .012, y - .008, .049); o.add(q); }
      const j = new THREE.Mesh(new THREE.TorusGeometry(.066, .018, 8, 22, PI), noir); j.position.set(s * .135, .02, .03); j.rotation.y = s * .24; this.joie.add(j); const q = maille(new THREE.CapsuleGeometry(.03, .13, 6, 12), cil, this.sour); q.position.set(s * .13, .16, .03); q.userData.s = s; if (D.chef) q.scale.set(1.5, 1.15, 1.4);
    }
    this.moue = new THREE.Mesh(tuyau([[-.085, -.035, -.01], [-.045, .005, .006], [0, .016, .01], [.045, .005, .006], [.085, -.035, -.01]], .014, 16, 7), noir); this.moue.position.set(0, -.115, .025); v.add(this.moue);
    const bo = this.bouche = new THREE.Group(); bo.position.set(0, -.105, .008); { const f = new THREE.Mesh(boule(.085, 22), new THREE.MeshStandardMaterial({ color: '#6e1526', roughness: .5 })); f.scale.set(1.15, 1, .45); const l = new THREE.Mesh(boule(.052, 16), new THREE.MeshStandardMaterial({ color: '#ff6f86', roughness: .35 })); l.position.set(0, -.04, .018); l.scale.set(1.1, .7, .5); bo.add(f, l); } v.add(bo);
    this.joue = new THREE.MeshBasicMaterial({ color: '#ff4f6e', transparent: true, opacity: .4, depthWrite: false, map: rond() }); for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(.17, .13), this.joue); q.position.set(s * .25, -.045, .005); q.rotation.y = s * .5; q.renderOrder = 3; v.add(q); }
    /* petits bras */
    this.bras = []; if (D.bras) { const [co, x, y, r] = D.bras; for (const s of [-1, 1]) { const b = new THREE.Group(); b.position.set(s * x, y, .06); maille(fusion([F(tige([[0, 0, 0], [s * r * 1.8, -r * .9, r * .5], [s * r * 2.6, -r * 2.8, r * 1.4]], r, r * .8, 12, 12, 1.05), co), F(boule(r * 1.25, 16), co, [s * r * 2.7, -r * 3.1, r * 1.6])]), D.pierre ? enRust(greffe(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), { couleur: 'diffuseColor.rgb*=.84+.3*bf(vM.xy*5.+vM.z*4.);' }), 'ordinaire', { motif: 5 }) : cire(), b); b.userData.s = s; c.add(b); this.bras.push(b); } }
    this.fleur = maille(eclose(D.fl?.[0] || '#ff9fc0'), mat(), c); this.fleur.position.set(D.fl?.[1] || 0, D.haut - (D.fl?.[2] ?? .08), 0); this.fleur.scale.setScalar(.001); this.tf = D.fl?.[3] || 1;
    this.lum = lum; this.noms = { g, corps: c, visage: v, yeux: this.yeux, oeils: this.yeux.children, joie: this.joie, sour: this.sour.children, moue: this.moue, bouche: bo, bras: this.bras, fleur: this.fleur, mou: D.mou, joues: this.joue, ...D.noms && { corps_: D.noms } };
    this.T = rnd(0, 9); this.cl = 2; this.p = { sq: 1, f: 0, bo: .1, rx: 0, rz: 0, br: 0, y: 0, ti: 0, ch: 0 };
  }
  // d : { humeur : 'grogne', 'joie', 'chatouille', 'etonne', 'touche', 'prepare' ; vite : il se déplace ; saut ; sq }
  anime(dt, d = {}) {
    const T = this.T += dt, p = this.p, va = (n, b, v) => p[n] += (b - p[n]) * (1 - Math.exp(-dt * v)), h = d.humeur || 'grogne', joie = h === 'joie' || h === 'chatouille', et = h === 'etonne', pr = h === 'prepare', lourd = this.chef, pas = d.vite ? Math.abs(Math.sin(T * (lourd ? 6 : 9))) : 0;
    const respire = Math.sin(T * (lourd ? 1.7 : 2.4)) * .022, trem = pr ? Math.sin(T * 46) * .016 : h === 'chatouille' ? Math.sin(T * 38) * .03 : 0, sq = va('sq', (d.sq ?? 1) + (pr ? .1 : 0) + (h === 'touche' ? -.2 : 0) + pas * .1, 18) + respire + (h === 'joie' ? Math.sin(T * 9) * .06 : 0); this.corps.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    this.corps.position.set(trem, (d.saut || 0) + pas * (lourd ? .14 : .22) + (h === 'joie' ? Math.abs(Math.sin(T * 4.5)) * (lourd ? .12 : .16) : 0), 0); this.corps.rotation.z = va('rz', (h === 'joie' ? Math.sin(T * 4.5) * .13 : h === 'chatouille' ? Math.sin(T * 17) * .16 : 0) + (d.vite ? Math.sin(T * (lourd ? 6 : 9)) * .1 : 0), 20); this.corps.rotation.x = va('rx', d.vite ? .16 : pr ? -.14 : h === 'touche' ? -.22 : 0, 12);
    this.cl -= dt; if (this.cl < -.13) this.cl = rnd(1.8, 4.6); this.yeux.visible = !joie; this.joie.visible = joie; for (const o of this.yeux.children) o.scale.y = this.cl < 0 ? .1 : et ? 1.25 : .74;
    const f = va('f', joie || et ? 0 : 1, 14); for (const s of this.sour.children) { const k = s.userData.s; s.rotation.z = PI / 2 + k * (mel(-.22, .48, f) + (pr ? .12 : 0)); s.position.y = mel(.215, .13, f) + (pr ? Math.sin(T * 30) * .004 : 0); s.position.x = k * mel(.14, .118, f); }
    va('bo', h === 'joie' || h === 'chatouille' ? 1.05 + .12 * Math.sin(T * 14) : et ? .75 : pr ? .5 : .05, 16); this.bouche.visible = p.bo > .16; this.bouche.scale.set(et ? .7 : 1, p.bo, 1); this.moue.visible = !this.bouche.visible; va('ch', pr ? .9 : joie ? .62 : .32, 6); this.joue.opacity = p.ch;
    va('br', h === 'joie' ? 1 : h === 'chatouille' ? .7 + .3 * Math.sin(T * 30) : pr ? .55 : 0, 12); for (const b of this.bras) { const s = b.userData.s; b.rotation.z = s * (p.br * 2.3 + Math.sin(T * 2.2 + s) * .05 + (h === 'joie' ? Math.sin(T * 14 + s) * .2 : 0)); b.rotation.x = pr ? -.4 : 0; }
    if (this.D.mou) { this.D.mou.rotation.z = Math.sin(T * 2 + .5) * .035 - p.rz * .8; this.D.mou.rotation.x = -p.rx * .7 + (joie || et ? -.12 : .1) * (lourd ? .2 : 1); }
    this.D.vit?.(T, h, dt); va('ti', d.fleuri ? 1 : 0, 5); this.fleur.scale.setScalar(Math.max(.001, p.ti * this.tf * (1 + .1 * Math.sin(T * 5)))); this.fleur.rotation.z = Math.sin(T * 3) * .15;
  }
}
