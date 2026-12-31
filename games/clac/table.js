// La table de « Clac » : tapis, cartes posées, figurines qui surgissent, chamailleries mises en scène, et le joueur assis en face.
import { peintre, enRust } from '../../commun/rendu/peintre.js';
import { THREE, PI, C, V, rnd, borne, doux, matiere, greffe, peint, pose, fusion, boule, tour, tige, plaque, pave, forme, toile } from './formes.js';
import { CARTES, FAMILLES, JOUEURS } from './cartes.js';
import { dessus, dos, tapis } from './dessins.js';
import { creerBete, NOMS_OS } from './figurines.js';
import { Bete as Pantin, coiffer } from './joueurs.js';
const Bete = peintre.rust ? class extends peintre.rust.Bete { constructor(espece, accent, leger) { super(espece, accent, leger); coiffer(this, this.tete, espece, accent); } } : Pantin; // sculpté dans le moteur Rust, pantin de Three.js sinon
import { creerEffets } from './effets.js';
import { creerSurprises } from './surprises.js';

export const HAUT = 1.05; // hauteur de la table
export const place = (camp, ou) => [(ou % 3 - 1) * 1.36, (ou > 2 ? 1.78 : .64) * (camp ? -1 : 1)];
const TAPIS = { pre: ['#2f7f74', '#d8f5d0'], fete: ['#6a3a86', '#ffe0b8'], neige: ['#3a5fa8', '#e8f4ff'], nuit: ['#33308a', '#ffd9a0'] }, BOIS = { pre: '#c98a52', fete: '#b9704a', neige: '#a86a48', nuit: '#8a5a56' };
const MOTS = { pluie: 'Poc poc !', rebond: 'Boing !', soin: 'Bisou !', serie: 'Ratata !', peau: 'Zioup !', chipe: 'Hi hi !', carapace: 'Toc !', ruse: 'Zip !', gouter: 'Miam !', barrage: 'Tac tac !', bond: 'Hop là !', berce: 'Bêêê…', vague: 'Splash !', hou: 'Hou !', glisse: 'Ziiip !', calin: 'Câlin !', danse: 'Tcha tcha !', lait: 'Meuh !', sieste: 'Ron…', abri: 'À l’abri !', trompe: 'Pouet !', epines: 'Pic pic !', loin: 'Hop, là-bas !', vies: 'Miaou !' };
const BONS = new Set(['soin', 'carapace', 'gouter', 'barrage', 'danse', 'lait', 'sieste', 'abri']), SAUTE = new Set(['rebond', 'serie', 'ruse', 'bond', 'calin', 'glisse']);
const ressort = t => t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(t * 13);

// ce que lancent ceux de derrière
const TIRS = {
  noisette: () => fusion([peint(boule(.075, 14).scale(1, 1.15, 1), '#c47a3a'), pose(peint(boule(.08, 14).scale(1, .55, 1), '#7a4a26'), 0, .045, 0)]),
  bulle: () => peint(boule(.095, 16), '#8fe4ff'), miette: () => peint(boule(.06, 5), '#ffd27a'), pelote: () => peint(boule(.09, 18), '#ff7fa8', (q, x, y, z) => q.multiplyScalar(.78 + .3 * Math.abs(Math.sin((x + y * 1.6 - z) * 70)))),
  banane: () => { const g = tige([[-.13, .05, 0], [-.05, -.01, 0], [.05, -.01, 0], [.13, .05, 0]], .035, .03, 10, 8, .5); return peint(g, '#ffd93a', (q, x) => { if (Math.abs(x) > .115) q.set('#7a5a2a'); }); },
  plume: () => peint(boule(.12, 12).scale(1, .16, .36), '#ffb7cf'), feuille: () => peint(boule(.12, 12).scale(1, .14, .6), '#8fd84f'),
};

export function creerTable(M, leger) {
  const { S } = M, G = new THREE.Group(), T = new THREE.Group(), fx = creerEffets(S, leger), unites = [], tirs = [], cam = M.cams[0]; S.add(G); G.add(T); T.position.y = HAUT;
  const mk = (geo, m, x = 0, y = 0, z = 0, par = T) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
  let lieu = '', adv = null, advId = '', humeur = null, humT = 0, tps = 0, C = null, joie = -1, survol = null, vise = false, aide = false, secousse = 0, regard = null;

  /* ── La table : planches cirées, pieds tournés, tapis brodé ── */
  const bois = greffe(new THREE.MeshStandardMaterial({ color: '#c98a52', roughness: .5, envMapIntensity: .8 }), { couleur: 'float pl=vM.x*1.35+.2; float n0=floor(pl); float ve=bf(vec2(pl*3.+n0*9.,vM.z*.9))+.5*bn(vec2(pl*26.,vM.z*1.6+n0*5.)); diffuseColor.rgb*=(.62+.5*ve)*(.9+.2*b1(vec2(n0,3.)))*mix(.5,1.,smoothstep(0.,.03,min(fract(pl),1.-fract(pl))));', rugueux: 'roughnessFactor=mix(.62,.38,bn(vM.xz*3.));' }); enRust(bois, 'ordinaire', { motif: 3 });
  const plateau = mk(plaque(3.12, 3.02, .55, .12, .07), bois, 0, -.03, 0), pied = tour([[0, 0], [.13, 0], [.16, .05], [.1, .14], [.13, .4], [.2, .62], [.13, .74], [.2, .88], [.2, .96], [0, .96]], 20); void plateau;
  for (const x of [-2.5, 2.5]) for (const z of [-2.4, 2.4]) mk(pied, bois, x, -HAUT, z);
  const nappe = new THREE.MeshStandardMaterial({ roughness: .95, envMapIntensity: .25 }), gt = new THREE.ShapeGeometry(forme(2.65, 2.65, .4), 10).rotateX(-PI / 2); { const p = gt.attributes.position, uv = gt.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 5.3 + .5, .5 - p.getZ(i) / 5.3); } const feutre = mk(gt, nappe, 0, .012, 0); feutre.castShadow = false; mk(plaque(2.67, 2.67, .42, .004, .012), new THREE.MeshStandardMaterial({ color: '#fff1d8', roughness: .9 }), 0, .008, 0).castShadow = false; const tapisM = {};
  // de quoi grignoter, à côté du tapis
  const uni = matiere({ roughness: .45, envMapIntensity: .8 }), vaisselle = [];
  for (const s of [-1, 1]) { const L = [pose(peint(tour([[0, 0], [.13, 0], [.17, .05], [.18, .28], [.165, .3], [.15, .27], [.14, .06], [0, .05]], 28), s < 0 ? '#ff8f6a' : '#4fc0b0', (q, x, y) => { if (y > .11 && y < .17) q.set('#fff4e0'); }), 0, 0, 0), peint(tour([[0, .235], [.148, .235]], 24), '#6b3524'), pose(peint(new THREE.TorusGeometry(.085, .026, 8, 20), s < 0 ? '#ff8f6a' : '#4fc0b0'), s * .2, .15, 0)]; for (let i = 0; i < 3; i++) L.push(pose(peint(pave(.07, .05, .07, .015), '#fff2f0'), Math.cos(i * 2.2) * .06, .225, Math.sin(i * 2.2) * .06, i)); const o = mk(fusion(L), uni, s * 2.87, 0, s * 1.05); o.scale.setScalar(.95); vaisselle.push(o); }

  /* ── Les piles de cartes, de chaque côté ── */
  const tranche = new THREE.MeshStandardMaterial({ color: '#f6e6cc', roughness: .8 }), gcarte = (w, h, e) => { const g = new THREE.ExtrudeGeometry(forme(w / 2, h / 2, .09), { depth: e, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 6 }), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); g.rotateX(-PI / 2); return g; }, gc = gcarte(.92, 1.0, .028), gp = gcarte(.42, .46, .012), mdos = new THREE.MeshStandardMaterial({ map: dos(), roughness: .55 });
  const main = new THREE.Group(); G.add(main); for (let i = 0; i < 5; i++) { const o = mk(gp, [mdos, tranche], 0, 0, 0, main), a = (i - 2) * .2; o.scale.setScalar(1.25); o.rotation.set(PI / 2 - .22, 0, 0); const q = new THREE.Group(); q.rotation.z = -a; q.position.set(a * 1.05, -Math.abs(a) * .16, i * -.014); o.position.y = .25; q.add(o); main.add(q); }

  /* ── Les places : elles s'allument quand on déplace une carte ── */
  const lueurs = Array.from({ length: 6 }, (_, ou) => { const [x, z] = place(0, ou), m = new THREE.Mesh(new THREE.ShapeGeometry(forme(.53, .5, .13), 6).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#fff3c0', transparent: true, opacity: 0, depthWrite: false })); m.position.set(x, .02, z); m.renderOrder = 1; T.add(m); return m; });

  /* ── Une unité : sa carte et sa figurine ── */
  const gbulle = new THREE.SphereGeometry(.56, 28, 20), mbulle = c => enRust(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(c) }, k: { value: 0 } }, vertexShader: 'varying vec3 n,v; void main(){ vec4 q=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec3 n,v; uniform vec3 c; uniform float k; void main(){ float f=pow(1.-max(dot(n,v),0.),2.2); gl_FragColor=vec4(c*(1.+f),(f*.95+.09)*k); }' }), 'bulle', { objet: (O, i, m) => { const u = m.uniforms; O[i + 8] = u.c.value.r; O[i + 9] = u.c.value.g; O[i + 10] = u.c.value.b; O[i + 12] = u.k.value; } });
  const getoile = (() => { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * 2 * PI, r = i % 2 ? .035 : .078; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: .018, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 2 }); })(), metoile = new THREE.MeshStandardMaterial({ color: '#ffd23a', emissive: '#ff9a1a', emissiveIntensity: .55, roughness: .35 });
  let ras = false; // appareil très lent : pelages courts, pour les figurines posées et les suivantes
  class Unite {
    constructor(camp, ou, id, et, vol, { or = 0, cache = false } = {}) {
      Object.assign(this, { camp, ou, id, et, or, cache, vol: vol ? 0 : 1, pop: vol ? 0 : 1, saut: 0, ko: false, fige: 0, choc: 0, reste: 0, abri: 0, brille: 0, attente: vol === true ? 0 : vol || 0 }); const c = CARTES[id], [x, z] = place(camp, ou), g = this.g = new THREE.Group(); T.add(g); g.position.set(x, 0, z); this.p = V(x, 0, z); this.de = V(camp ? .5 : 0, camp ? 1.2 : 1.6, camp ? -3 : 4.4);
      this.mat = new THREE.MeshStandardMaterial({ map: cache ? dos() : dessus(id, et, or), roughness: .55 }); this.carte = mk(gc, [this.mat, tranche], 0, 0, 0, g); this.b = creerBete(id, leger); this.b.couches(ras ? 3 : leger ? 4 : 7); this.corps = new THREE.Group(); this.corps.add(this.b.g); this.corps.position.y = .04; g.add(this.corps); this.ry = 0; this.bulle = new THREE.Mesh(gbulle, mbulle(FAMILLES[c.fam].c)); this.bulle.position.y = .42; this.bulle.visible = false; this.bulle.renderOrder = 5; g.add(this.bulle);
      this.tour = new THREE.Group(); for (let i = 0; i < 3; i++) this.tour.add(new THREE.Mesh(getoile, metoile)); this.tour.visible = false; g.add(this.tour); this.t = rnd(0, 5); if (vol) { this.corps.scale.setScalar(.001); this.corps.visible = false; }
    }
    reveler() { if (!this.cache) return; this.cache = false; this.mat.map = dessus(this.id, this.et, this.or); this.mat.needsUpdate = true; this.corps.visible = true; this.pop = 0; const { x, z } = this.g.position; fx.jette(12, x, HAUT + .3, z, { c: ['#fff4dc', '#cfd8ff'], t: .26, v: 1.8, h: 1.6, g: 1, vie: .6 }); }
    get taille() { return 1.2 + (this.et - 1) * .13; } get sommet() { return .04 + this.b.hauteur * this.taille; }
    etoile(et) { this.et = et; if (!this.cache) this.mat.map = dessus(this.id, et, this.or); this.pop = .35; this.brille = 1; const { x, z } = this.g.position; fx.onde(x, HAUT + .06, z, 1.9, '#ffe07a'); fx.jette(26, x, HAUT + .5, z, { c: ['#ffd23a', '#fff3b0', '#ffae2a'], f: 2, t: .17, v: 1.6, h: 3, g: 4, vie: 1.1 }); }
    jeter() { this.g.removeFromParent(); this.b.destroy(); this.mat.dispose(); this.bulle.material.dispose(); }
    anime(dt, T) {
      const g = this.g, b = this.b; this.t += dt; if (this.attente > 0) { this.attente -= dt; g.visible = false; return; } g.visible = true;
      // la carte vole, claque sur la table, et l'animal en surgit
      if (this.vol < 1) { this.vol = Math.min(1, this.vol + dt * 2.6); const u = this.vol, e = 1 - (1 - u) ** 2; g.position.lerpVectors(this.de, this.p, e); g.position.y = Math.sin(u * PI) * .9 + this.de.y * (1 - e); g.rotation.set((1 - e) * -.9, 0, (1 - u) * (this.camp ? 2 : -2.4)); if (u >= 1) { g.rotation.set(0, 0, 0); const [x, , z] = g.position.toArray(); fx.jette(14, x, HAUT + .05, z, { c: ['#fff4dc', '#ffe6bc'], t: .24, v: 2.4, h: .5, g: .6, fr: 4, vie: .5, r: .2 }); fx.onde(x, HAUT + .03, z, 1.8, FAMILLES[CARTES[this.id].fam].c); secousse = Math.max(secousse, .05); dire('clac', this); this.corps.visible = !this.cache; this.pop = 0; } return; }
      if (this.pop < 1) this.pop = Math.min(1, this.pop + dt * 1.7); const s = this.taille * Math.max(.02, ressort(this.pop)); this.choc = Math.max(0, this.choc - dt * 4.5); const ec = Math.sin(this.choc * PI) * .26; this.corps.scale.set(s * (1 + ec * .6), s * (1 - ec), s * (1 + ec * .6));
      const px = this.p, k = 1 - Math.exp(-dt * 12); let y = 0, ry = this.camp || !C ? 0 : PI, geste = 'repos'; g.position.x += (px.x - g.position.x) * k; g.position.z += (px.z - g.position.z) * k; let ox = 0, oz = 0;
      if (this.tenu) y = .35 + Math.sin(T * 6) * .03;
      if (this.but) { const d = this.but.p.clone().sub(this.p); ry = Math.atan2(d.x, d.z); } else if (C && !this.camp) ry = PI;
      if (this.elan) { const e = this.elan; e.t += dt; const u = e.t / e.d, d = e.v.p.clone().sub(this.p), l = d.length() || 1, m = Math.max(0, l - .62) / l; let f; if (u < 1) f = u * u * (3 - 2 * u) ** 1; else f = 1 - doux(0, 1, (e.t - e.d) / .34); ox = d.x * m * f; oz = d.z * m * f; y = Math.sin(borne(f) * PI) * (e.h || .35) + (e.h > .8 ? 0 : 0); geste = u < 1 ? 'saut' : 'repos'; ry = Math.atan2(d.x, d.z); if (e.t > e.d + .34) { this.elan = null; } }
      if (this.saut > 0) { this.saut = Math.max(0, this.saut - dt * 1.8); y += Math.sin(this.saut * PI) * .32; geste = 'joie'; }
      if (this.lance > 0) { this.lance -= dt; geste = 'frappe'; }
      if (this.fige > 0) { this.fige -= dt; geste = 'assis'; ry += Math.sin(T * 5) * .12; } if (this.ko) geste = 'dort'; else if (joie === this.camp) geste = this.ou % 2 ? 'danse' : 'joie'; else if (joie >= 0) geste = 'assis'; if (this.tenu) geste = 'saut';
      const dr = Math.atan2(Math.sin(ry - this.ry), Math.cos(ry - this.ry)); this.ry += dr * (1 - Math.exp(-dt * 10)); this.corps.position.set(ox, .04 + y, oz); this.corps.rotation.y = this.ry; b.geste = geste; b.regard[0] = !C && !this.camp ? Math.sin(this.t * .7) * .3 : 0; b.pose(dt, this.t); this.carte.position.y = this.tenu ? y - .03 : 0;
      this.bulle.visible = this.abri > .01; if (this.bulle.visible) { this.bulle.material.uniforms.k.value += ((this.abri > .01 ? .55 + this.abri * .45 : 0) - this.bulle.material.uniforms.k.value) * k; this.bulle.scale.setScalar((this.taille * .5 + .55) * (1 + Math.sin(T * 5) * .015)); this.bulle.position.set(ox, .42 * this.taille + y, oz); }
      this.tour.visible = this.fige > 0 && !this.ko; if (this.tour.visible) { this.tour.position.set(0, this.sommet + .1, 0); this.tour.children.forEach((o, i) => { const a = T * 4 + i * 2.1; o.position.set(Math.cos(a) * .27, Math.sin(a * 2) * .04, Math.sin(a) * .27); o.rotation.y = a * 1.5; }); }
      if (this.ko && (this.zz = (this.zz || .6) - dt) < 0) { this.zz = rnd(2, 3.2); fx.texte('z', g.position.x + .25, HAUT + .5, g.position.z, '#7a86d8', .3); }
      if (this.or && !this.ko && Math.random() < dt * 2.2) fx.jette(1, g.position.x + rnd(-.4, .4), HAUT + rnd(.1, .9), g.position.z + rnd(-.3, .3), { c: ['#ffe07a'], f: 2, t: .12, v: .08, h: .35, g: 0, vie: .8 });
      if (this.brille > 0) { this.brille -= dt; if (Math.random() < dt * 20) fx.jette(1, g.position.x + rnd(-.4, .4), HAUT + rnd(.1, .8), g.position.z + rnd(-.3, .3), { c: ['#ffe9a0'], f: 2, t: .12, v: .1, h: .6, g: 0, vie: .7 }); }
    }
  }
  let dire = () => { };
  const unite = (camp, ou) => unites.find(u => u.camp === camp && u.ou === ou), de = q => q && unites.find(u => u.camp === q.i && u.id === q.id), sup = creerSurprises(T, place);
  const matT = {}, gT = {}; function tirer(type, a, b, d, o = {}) { gT[type] ||= TIRS[type](); matT[type] ||= type === 'bulle' ? new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .05, transparent: true, opacity: .72, emissive: '#3aa8e0', emissiveIntensity: .25 }) : matiere({ roughness: .6 }); const m = mk(gT[type], matT[type]); m.scale.setScalar(o.s || 1.25); tirs.push({ m, a: a.clone(), b: b.clone(), t: -(o.at || 0), d, h: o.h ?? .7, type }); m.visible = false; }
  const tete = u => V(u.g.position.x, u.sommet * .6, u.g.position.z), pouf = (u, c, n = 8, o = {}) => fx.jette(n, u.g.position.x + (o.x || 0), HAUT + (o.y ?? .45), u.g.position.z, { c, t: .16, v: 1.8, h: 1.6, g: 4, vie: .6, f: 2, ...o });

  /* ── Ce qui se passe pendant la chamaillerie ── */
  const RETARD = { pluie: .45, rebond: .3, soin: .4, chipe: .42, peau: .42, vague: .4, hou: .4, berce: .4, trompe: .4 };
  function evt(e) {
    const U = C.u, u = de(U[e.u]), v = de(U[e.v]);
    if (e.q === 'frappe' && u && v) { u.but = v; if (e.tir) { u.lance = .3; tirer(e.tir, tete(u), tete(v), e.d); } else u.elan = { v, t: 0, d: e.d, h: .3 }; }
    if (e.q === 'touche' && v) { v.choc = 1; const c = e.pique ? ['#7a5344', '#ecd0ac'] : e.abri ? ['#ffffff', '#cfe9ff'] : e.p ? ['#ffd23a', '#ff8f4a', '#ffffff'] : ['#ffffff', '#ffe9a8']; pouf(v, c, e.gros ? 22 : e.p ? 12 : 7, e.abri ? { f: 0 } : {}); if (e.gros) { secousse = .12; fx.onde(v.g.position.x, HAUT + .05, v.g.position.z, 2.4, '#ffd98a'); } }
    if (e.q === 'soin' && v) { pouf(v, ['#ff7f9c', '#ffc2d0', '#ffffff'], 9, { g: -1.5, h: 1, v: .7, f: 0, t: .2, vie: .9 }); fx.onde(v.g.position.x, HAUT + .04, v.g.position.z, 1.4, '#ff9fb4'); }
    if (e.q === 'abri' && v) fx.onde(v.g.position.x, HAUT + .04, v.g.position.z, 1.5, FAMILLES[CARTES[v.id].fam].c);
    if (e.q === 'force' && v) { v.brille = 1.2; v.saut = .6; }
    if (e.q === 'fige' && v) v.fige = e.s;
    if (e.q === 'releve' && v) { v.saut = 1; v.pop = .3; pouf(v, ['#ffd23a', '#fff'], 18, { h: 3 }); fx.texte('Miaou !', v.g.position.x, HAUT + 1, v.g.position.z, '#f2a01e', .75); }
    if (e.q === 'dodo' && v) { v.ko = true; v.elan = null; v.fige = 0; pouf(v, ['#fff4dc', '#e6dcff'], 12, { f: 0, t: .3, g: .5, v: 1.2 }); }
    if (e.q === 'pouvoir' && u) {
      const L = e.v.map(n => de(U[n])).filter(Boolean), F = FAMILLES[CARTES[u.id].fam], x = u.g.position.x, z = u.g.position.z; fx.texte(MOTS[e.p] || '!', x, HAUT + u.sommet + .15, z, F.c, .72); fx.onde(x, HAUT + .05, z, 2, F.c); u.but = L[0] !== u ? L[0] : u.but;
      if (BONS.has(e.p)) { u.saut = 1; if (e.p === 'soin' && L[0]) tirer('bulle', tete(u), tete(L[0]), .4, { h: 1.1, s: 1.8 }); if (e.p === 'danse') L.forEach(w => { w.saut = 1; pouf(w, ['#ff9fc4', '#ffe0ec'], 8, { f: 1, h: 2.4 }); }); if (e.p === 'barrage') L.forEach(w => pouf(w, ['#b8743c', '#8a5228'], 8, { f: 1, y: .1 })); if (e.p === 'lait') L.forEach(w => pouf(w, ['#ffffff'], 8, { f: 3, y: 1.1, h: .3 })); }
      else if (SAUTE.has(e.p) && L[0]) { u.elan = { v: L[0], t: 0, d: e.p === 'bond' ? .5 : e.p === 'calin' ? .45 : e.p === 'serie' ? .55 : .36, h: e.p === 'bond' || e.p === 'ruse' ? 1.25 : e.p === 'glisse' ? .02 : .5 }; if (e.p === 'rebond') u.suite = L.slice(1); if (e.p === 'glisse') L.forEach((w, i) => pouf(w, ['#dff6ff', '#9fdcff'], 10, { f: 0, y: .1 })); }
      else { u.lance = .5; const r = RETARD[e.p] || .4; L.forEach((w, i) => { if (e.p === 'pluie') for (let k = 0; k < 3; k++) { const b = tete(w); b.x += rnd(-.2, .2); tirer('noisette', V(b.x + rnd(-.3, .3), 3.2, b.z), b, .3, { at: r - .3 + i * .1 + k * .07, h: 0 }); } else if (e.p === 'peau') tirer('banane', tete(u), V(w.g.position.x, .08, w.g.position.z), r, { h: 1.1, s: 2 }); else if (e.p === 'vague') { fx.onde(w.g.position.x, HAUT + .08, w.g.position.z, 2.6, '#6fd0ff', 0, .2); pouf(w, ['#6fd0ff', '#e2f8ff', '#3fa8ee'], 24, { f: 3, h: 4, v: 1.5, y: .1, g: 9, vie: .9 }); } else if (CARTES[u.id].tir) tirer(CARTES[u.id].tir, tete(u), tete(w), r, { s: 1.9 }); if (e.p === 'epines') pouf(w, ['#7a5344', '#ecd0ac'], 12, { f: 4, h: 2.4 }); if (e.p === 'trompe') { fx.onde(w.g.position.x, HAUT + .6, w.g.position.z, 1.7, '#ffd98a', 1); secousse = .08; } if (e.p === 'berce' || e.p === 'hou') fx.onde(w.g.position.x, HAUT + .6, w.g.position.z, 1.6, '#c9b0ff', 1); }); }
    }
    if (e.q === 'signe' && v) { v.saut = 1; v.brille = .9; fx.texte('!', v.g.position.x, HAUT + v.sommet + .1, v.g.position.z, '#ff7a4a', .8); }
    if (e.q === 'pouce' && u) { const { x, z } = u.g.position; u.fige = 0; u.brille = 1; u.pop = .3; fx.onde(x, HAUT + .05, z, 3, '#ffe07a', 0, .16); fx.onde(x, HAUT + .5, z, 2.2, '#ffffff', 1); fx.jette(26, x, HAUT + .5, z, { c: ['#ffd23a', '#fff3b0', '#ffffff'], f: 2, t: .2, v: 2.4, h: 3.2, g: 4, vie: 1 }); secousse = .09; }
    if (e.q === 'dore' && v) { v.brille = Math.max(v.brille, .7); fx.onde(v.g.position.x, HAUT + .06, v.g.position.z, 1.7, '#ffd23a'); }
    if (e.q === 'noisette' && v) { const { x, z } = v.g.position; fx.onde(x, HAUT + .05, z, 1.6, '#c47a3a', 0, .14); tirer('noisette', V(x, 4, z), V(x, v.sommet, z), e.d, { h: 0, s: 3.2 }); }
    if (e.q === 'miettes') for (const w of unites) if (!w.ko) { w.saut = .8; pouf(w, ['#e0a865', '#ffd27a', '#8a5228'], 9, { f: 1, y: .8, h: .8, t: .1 }); }
    if (e.q === 'piment') { secousse = .1; for (const w of unites) if (!w.ko) { w.choc = 1; pouf(w, ['#ff5a2a', '#ffb03a', '#ffe07a'], 14, { f: 3, h: 3, g: 1.5, v: .8, vie: .9 }); } fx.texte('Ça chauffe !', 0, HAUT + 1.1, 0, '#e8301e', 1.3); }
    if (e.q === 'tourne') { sup.tourne(); for (const q of U) { const w = de(q); if (!w) continue; w.ou = q.ou; const [x, z] = place(w.camp, w.ou); w.p.set(x, 0, z); w.saut = q.ko ? 0 : 1; } fx.texte('En piste !', 0, HAUT + 1.1, 0, '#e8488a', 1.1); }
    if (e.q === 'fin') { joie = e.i; for (const w of unites) { w.but = null; w.fige = 0; if (w.camp === e.i && !w.ko) pouf(w, ['#ffd23a', '#ff7f9c', '#6fd0ff', '#9be36a'], 16, { f: 1, h: 4.5, v: 1.6, g: 5, vie: 1.5 }); } }
  }

  // pour le relevé : un exemplaire de tout ce que le jeu pose en route, caché ; et les images peintes : cartes (famille, étoiles, dorée), tapis, petits mots
  function releve() {
    adv?.libere(); const u = {}, joueurs = {}, tir = {}, dessusT = [], cache = o => { o.visible = false; return o; }; for (const id in CARTES) { const x = new Unite(0, 0, id, 1, false); cache(x.g).position.set(0, 0, 0); u[id] = { g: x.g, carte: x.carte, corps: x.corps, bete: x.b.g, peau: x.b.g.children[0], poils: x.b.poils, bulle: x.bulle, tour: x.tour }; }
    for (const j of JOUEURS) { const b = new Bete(j.bete, j.c, leger); b.g.scale.setScalar(1.98); b.g.position.set(0, -.04, -3.72); G.add(cache(b.g)); joueurs[j.id] = { g: b.g, tete: b.tete }; } for (const k in TIRS) { tirer(k, V(), V(), 1); tir[k] = tirs.at(-1).m; }
    for (const f in FAMILLES) for (const et of [1, 2, 3]) for (const or of [0, 1]) { const x = dessus(Object.keys(CARTES).find(c => CARTES[c].fam === f), et, or).clone(); x.needsUpdate = true; dessusT.push(x); } for (const id in u) u[id].carte.material[0].map = dessusT[0];
    const mots = Object.values(CARTES).map(c => fx.mot(MOTS[c.p] || '!', FAMILLES[c.fam].c)); mots.push(fx.mot('z', '#7a86d8'), fx.mot('Miaou !', '#f2a01e'), fx.mot('!', '#ff7a4a'), fx.mot('Ça chauffe !', '#e8301e'), fx.mot('En piste !', '#e8488a')); for (const t of fx.noms.textes) { t.material.map = mots[0]; t.material.needsUpdate = true; }
    return { noms: { U: M.U, G, T, bois, nappe, main, lueurs, u, joueurs, tir, sup: sup.modeles(), coupe: sup.coupe, ...fx.noms }, textures: { dessus: dessusT, dos: [mdos.map], mots }, tapis: Object.fromEntries(Object.entries(TAPIS).map(([k, [a, b]]) => [k, tapisM[k] ||= tapis(a, b, place, leger ? 768 : 1024)])), plus: { figurines: Object.fromEntries(Object.keys(CARTES).map(id => { const x = creerBete(id, leger), { piv, P, J } = x.modele, r = { t: x.e.t, hauteur: x.hauteur, aile: !!x.e.aile, j: J, oz: [P.r8 || 0, P.r9 || 0], piv: NOMS_OS.map(k => piv[k] ? piv[k].toArray() : [0, 0, 0]) }; x.destroy(); return [id, r]; })) } };
  }
  const portraits = {}; let studio = null;
  // photographie : une figurine de carte, ou la tête d'un joueur, sur un fond de couleur
  function photo(cle, fond, n, monter, eclat = 1) {
    if (portraits[cle]) return portraits[cle]; const { R } = M; if (!studio) { studio = { s: new THREE.Scene(), k: new THREE.PerspectiveCamera(26, 1, .1, 30), c: C0('#fff') }; const l = new THREE.DirectionalLight('#fff0d8', 2.7), h = new THREE.HemisphereLight('#ffffff', '#ffd9c0', 1.7), r = new THREE.DirectionalLight('#cfe4ff', 1.6); l.position.set(-3, 5, 5); r.position.set(4, 4, -4); studio.s.add(l, h, r); studio.l = [l, h, r].map(o => [o, o.intensity]); }
    for (const [o, v] of studio.l) o.intensity = v * eclat; const { s, k } = studio, haut = C0(fond).lerp(C0('#ffffff'), .5); s.background = toile(8, 128, g => { const d = g.createLinearGradient(0, 0, 0, 128); d.addColorStop(0, '#' + haut.getHexString()); d.addColorStop(1, fond); g.fillStyle = d; g.fillRect(0, 0, 8, 128); }); s.environment = S.environment; s.environmentIntensity = .55; const fin = monter(s, k), c = document.createElement('canvas'); c.width = c.height = n; const r = R.getPixelRatio(); s.updateMatrixWorld(true); R.setPixelRatio(1); R.setSize(n * 2, n * 2, false); R.setRenderTarget(null); const e = R.toneMappingExposure; R.toneMappingExposure = 1; R.render(s, k); R.toneMappingExposure = e; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(R.domElement, 0, 0, n * 2, n * 2, 0, 0, n, n); R.setPixelRatio(r); M.taille(); fin(); s.background.dispose(); return portraits[cle] = c;
  }
  const C0 = c => new THREE.Color(c);
  const v3 = V(), rc = new THREE.Raycaster(), plan = new THREE.Plane(V(0, 1, 0), -HAUT);
  return {
    fx, unites, unite, G, releve, get adv() { return adv; }, set dire(f) { dire = f; }, set vise(v) { vise = v; }, set aide(v) { aide = v; }, set survol(v) { survol = v; }, get joie() { return joie; }, set joie(v) { joie = v; },
    portrait(id) { return photo(id, FAMILLES[CARTES[id].fam].c, 220, (s, k) => { const b = creerBete(id, false); b.couches(8); s.add(b.g); b.g.rotation.y = -.42; b.geste = CARTES[id].pl ? 'salue' : 'joie'; for (let i = 0; i < 26; i++) b.pose(1 / 30, .43 + i / 30); b.B[7].scale.y = .02; const h = b.hauteur; k.position.set(0, h * .62 + .15, h * 2.75); k.lookAt(0, h * .56 + .06, 0); return () => { b.g.removeFromParent(); b.destroy(); }; }); },
    tete(j) { return photo('j-' + j.id, j.c, 128, (s, k) => { const b = new Bete(j.bete, j.c, false); s.add(b.g); b.g.rotation.y = .3; for (let i = 0; i < 40; i++) b.anime(1 / 30, { calme: 1 }); const w = V(); s.updateMatrixWorld(true); b.tete.getWorldPosition(w); k.position.set(0, w.y + .3, 2.7); k.lookAt(0, w.y + .08, 0); return () => { b.libere(); }; }, .5); },
    // va chez un joueur : son lieu, son tapis, et lui en face
    aller(j) { const l = M.aller(j.lieu); if (lieu !== j.lieu) { lieu = j.lieu; const [a, b] = TAPIS[lieu]; tapisM[lieu] ||= tapis(a, b, place, leger ? 768 : 1024); nappe.map = tapisM[lieu]; nappe.needsUpdate = true; bois.color.set(BOIS[lieu]); M.U.uTerre.value.set(a); } if (advId !== j.id) { adv?.libere(); advId = j.id; adv = new Bete(j.bete, j.c, leger); if (M.finesse < 1) adv.finesse(M.finesse); adv.g.scale.setScalar(peintre.rust ? 1.98 : 2.15); adv.g.position.set(0, peintre.rust ? -.04 : -.08, -3.72); G.add(adv.g); humT = 1.1; humeur = 'bonjour'; } return l; },
    humeur(h, t = 2.5) { humeur = h; humT = t; }, regarder(p) { regard = p; },
    vider() { for (const u of unites) u.jeter(); unites.length = 0; for (const t of tirs) t.m.removeFromParent(); tirs.length = 0; C = null; joie = -1; fx.vide(); },
    // pose une carte ; vol : vrai pour la faire voler depuis la main, ou un nombre de secondes d'attente
    surprise: (q, gel) => sup.poser(q, gel), trophee: m => sup.trophee(m), reveler() { for (const u of unites) u.reveler(); },
    poser(camp, ou, id, et = 1, vol = true, o) { const u = new Unite(camp, ou, id, et, vol, o); unites.push(u); return u; },
    // remet chacun à sa place, réveillé, pour la manche suivante
    ranger(eq) { C = null; joie = -1; for (const u of [...unites]) { const e = eq[u.camp].findIndex(x => x?.id === u.id); if (e < 0) { u.jeter(); unites.splice(unites.indexOf(u), 1); continue; } const [x, z] = place(u.camp, e); u.ou = e; u.p.set(x, 0, z); if (u.ko) { u.ko = false; u.saut = .7; } u.fige = 0; u.abri = 0; u.but = u.elan = null; u.lance = 0; } },
    combat(c) { C = c; joie = -1; }, evt, get C() { return C; },
    // l'endroit de l'écran où se trouve la tête d'une unité, en pixels
    ecran(u, h = u.sommet + .1) { v3.set(u.g.position.x + u.corps.position.x * .0, HAUT + h + (u.vol < 1 ? 9 : 0), u.g.position.z).project(cam); return [(v3.x * .5 + .5) * M.w, (-v3.y * .5 + .5) * M.h]; },
    ecranPlace(camp, ou) { const [x, z] = place(camp, ou); v3.set(x, HAUT, z).project(cam); return [(v3.x * .5 + .5) * M.w, (-v3.y * .5 + .5) * M.h]; },
    // quelle place se trouve sous ce point de l'écran ?
    sous(x, y) { rc.setFromCamera(new THREE.Vector2(x / M.w * 2 - 1, 1 - y / M.h * 2), cam); let b = null, m = 46; for (const u of unites) { const [a, c] = this.ecran(u, u.sommet * .5), d = Math.hypot(a - x, c - y); if (d < m) { m = d; b = { camp: u.camp, ou: u.ou }; } } if (b && m < 26) return b; if (!rc.ray.intersectPlane(plan, v3)) return b; for (const camp of [0, 1]) for (let ou = 0; ou < 6; ou++) { const [px, pz] = place(camp, ou); if (Math.abs(v3.x - px) < .66 && Math.abs(v3.z - pz) < .57) return { camp, ou }; } return b; },
    anime(dt, T) {
      tps = T; if (C) for (const q of C.u) { const u = de(q); if (u) u.abri = q.ko ? 0 : borne(q.abri / q.max * 3); }
      for (const u of unites) { u.anime(dt, T); if (u.suite?.length && !u.elan) { u.elan = { v: u.suite.shift(), t: 0, d: .2, h: .5 }; } if (u.ko) u.suite = null; }
      for (let i = tirs.length - 1; i >= 0; i--) { const t = tirs[i]; t.t += dt; if (t.t < 0) continue; const u = Math.min(1, t.t / t.d); t.m.visible = true; t.m.position.lerpVectors(t.a, t.b, u); t.m.position.y += Math.sin(u * PI) * t.h; t.m.rotation.set(T * 9 + i, T * 7, 0); if (u >= 1) { t.m.removeFromParent(); tirs.splice(i, 1); } }
      lueurs.forEach((m, ou) => { const s = survol && !survol.camp && survol.ou === ou, w = aide && unite(0, ou), a = w && !w.ko, b = aide ? (a ? (s ? 1 : .6 + .3 * Math.sin(T * 6)) : 0) : s ? .62 : vise ? .2 + .08 * Math.sin(T * 5 + ou) : 0; m.material.color.set(aide ? '#ffd23a' : '#fff3c0'); m.scale.setScalar(aide ? (s ? 1.3 : 1.16) + .03 * Math.sin(T * 6) : 1); m.material.opacity += (b - m.material.opacity) * (1 - Math.exp(-dt * 14)); m.visible = m.material.opacity > .01; });
      if (adv) { humT -= dt; const h = humT > 0 ? humeur : null, q = { mains: [[-.2, .66, .47], [.22, .7, .45]], h: .42, regard: regard || [Math.sin(T * .5) * .5, .55, 2] }; if (h === 'bonjour') { q.mains = [[-.36, 1.22 + Math.sin(T * 13) * .07, .3], [.22, .7, .45]]; q.regard = [0, 1.1, 3]; } if (h === 'joie') { q.humeur = 'joie'; q.calme = 1; q.mains = [[-.36, 1.25 + Math.sin(T * 13) * .06, .2], [.22, .72, .45]]; q.saut = Math.abs(Math.sin(T * 7)) * .06; } if (h === 'triste') { q.humeur = 'triste'; q.assis = 0; } if (h === 'pose') { const u = 1 - humT / .5; q.mains = [[-.1 + u * .05, .62 + Math.sin(u * PI) * .3, .5 + Math.sin(u * PI) * .16], [.22, .7, .45]]; } if (h === 'suspens') q.humeur = 'effort'; adv.anime(dt, q); main.position.set(.5 + Math.sin(T * 1.3) * .01, HAUT + .42 + Math.sin(T * 1.7) * .012, -2.72); main.rotation.set(-.1, -.12, Math.sin(T * .9) * .03); main.visible = true; }
      secousse = Math.max(0, secousse - dt * .35); fx.anime(dt, cam); sup.anime(dt, T);
    },
    get secousse() { return secousse; }, finesse(k) { adv?.finesse(k); }, alleger() { ras = true; for (const u of unites) u.b.couches(3); },
    destroy() { this.vider(); adv?.libere(); },
  };
}

