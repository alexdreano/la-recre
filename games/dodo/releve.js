// « Dodo » : ce que la version Rust a besoin de retrouver par son nom (outils/scene-test/vivant/relever.mjs). Les dix bébés, tous les objets, les quatre nuits dans les trois tailles de lit.
import { THREE, C, V, PI, RELEVE, LUNE, VENT, fusion, laque, matiere, boule, lot } from './formes.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Bebe, NOMS, ESPECES } from './betes.js';
import { AMBIANCES, creerChambre, X } from './chambre.js';
import { creerBain } from './bain.js';
import { creerTheatre } from './theatre.js';
import { creerObjet, PYJAMAS, DOUDOUS } from './objets.js';
import { creerCachette, TYPES } from './gestes.js';
import { SILHOUETTES } from './theatre.js';

const semer = g => { let s = g; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const OUTILS = ['eponge', 'douche', 'seche', 'serviette', 'biberon', 'puree', 'cuillere', 'brosse', 'dents', 'pansement', 'verre', 'torche', 'trompette', 'cactus', 'casserole'];
export const IDS = [...OUTILS, ...DOUDOUS.map(d => 'doudou:' + d), ...PYJAMAS.map((_, i) => 'pyjama:' + i), ...Object.keys(SILHOUETTES).map(k => 'ombre:' + k)];

// Le tirage est refait à l'identique d'une chambre à l'autre : Three.js y redonne aussi les mêmes identifiants, alors que le relevé s'en sert pour reconnaître chaque objet.
let numero = 0; const connus = new WeakSet(), distinguer = racine => { const un = x => { if (x && !connus.has(x)) { connus.add(x); x.uuid = 'dodo-' + numero++ + '-'; } }; racine.traverse(o => { un(o); un(o.geometry); for (const m of [o.material].flat()) if (m) { un(m); for (const k in m) if (m[k]?.isTexture) un(m[k]); } }); };

// Le moteur n'a pas l'éclat du velours (« sheen ») : on l'ajoute à la couleur, une fois par matière.
// Un décor fixe se fond en un dessin par matière. Ici, les douze chambres partagent leurs morceaux pareils, même décalés : ils ne sont gardés qu'une fois.
function fondre(chambres) {
  const U = new Map(), M = new THREE.Matrix4(), Mi = new THREE.Matrix4(), p = V();
  chambres.forEach((racine, c) => { racine.updateMatrixWorld(true); const roles = {}; racine.traverse(G => {
    if (!G.userData.afondre) return; const vus = new Map(), nom = G.userData.role; roles[nom] = (roles[nom] || 0) + 1; Mi.copy(G.matrixWorld).invert(); const garde = [];
    G.traverse(o => { if (!o.isMesh) return; if (o.isInstancedMesh || o.material.transparent || Array.isArray(o.material)) { garde.push(o); return; }
      M.multiplyMatrices(Mi, o.matrixWorld); p.setFromMatrixPosition(M); M.setPosition(0, 0, 0); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(M); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a) || (a === 'color' && !o.material.vertexColors)) g.deleteAttribute(a);
      let h = 5381; for (const a of ['position', 'uv']) { const v = g.attributes[a]?.array || []; for (let i = 0; i < v.length; i++) h = Math.imul(h, 33) ^ Math.round(v[i] * 2e3); } let cle = `${nom}|${roles[nom]}|${h}|${g.attributes.position.count}`; const n = (vus.get(cle) || 0) + 1; vus.set(cle, n); cle += '|' + n; if (!U.has(cle)) U.set(cle, { nom, g, p0: p.clone(), L: Array(chambres.length).fill(null) }); const u = U.get(cle); u.L[c] = { G, d: p.clone().sub(u.p0), m: o.material, cs: o.castShadow, rs: o.receiveShadow }; });
    G.userData.restes = garde.map(o => { const m = Mi.clone().multiply(o.matrixWorld); return [o, m]; });
  }); });
  for (const r of chambres) r.traverse(G => { if (!G.userData.restes) return; const L = G.userData.restes; G.clear(); for (const [o, m] of L) { o.removeFromParent(); G.add(o); m.decompose(o.position, o.quaternion, o.scale); } delete G.userData.restes; });
  const K = new Map(); for (const u of U.values()) { const k = u.nom + u.L.map(x => x ? [x.d.x, x.d.y, x.d.z].map(v => Math.round(v * 1e3)).join() + x.m.uuid + x.cs + x.rs : '').join('|'); if (!K.has(k)) K.set(k, []); K.get(k).push(u); }
  for (const l of K.values()) { const g = mergeGeometries(l.map(u => u.g.translate(u.p0.x, u.p0.y, u.p0.z))); for (const x of l[0].L) if (x) { const o = new THREE.Mesh(g, x.m); o.position.copy(x.d); o.castShadow = x.cs; o.receiveShadow = x.rs; x.G.add(o); } }
  return K.size;
}
const tab = v => v.toArray();

export function relever({ sc, eff, G, spec, rond, tactile }) {
  RELEVE.actif = true; const S = sc.S, noms = {}, plus = {}, brutes = [], textures = {}, cibles = [], scenes = { lieu: S }, rangement = new THREE.Group(); rangement.visible = false; S.add(rangement); const ranger = o => { rangement.add(o); return o; };
  sc.ch.jeter(); G.bain.jeter(); for (const B of G.bebes) B.b.g.removeFromParent();
  /* les quatre nuits, un, deux ou trois lits */
  const chambres = []; plus.chambres = []; noms.chambres = [];
  for (let i = 0; i < 4; i++) for (let nb = 1; nb < 4; nb++) {
    RELEVE.vus.clear(); semer(40 + i); const g = new THREE.Group(), ch = creerChambre(sc.R, i, nb, tactile); g.add(ch.g); const b = creerBain(nb, AMBIANCES[i], tactile); b.g.position.set(X.bain, 0, .1); g.add(b.g); g.visible = false; S.add(g);
    ch.g.traverse(o => { if (o.userData.afondre) o.userData.role = o.parent === ch.g ? 'chambre' : 'lit'; }); b.g.traverse(o => { if (o.userData.afondre) o.userData.role = 'bain'; }); if (i) { b.eau.removeFromParent(); b.mou.removeFromParent(); }
    if (!i) { b.eau.removeFromParent(); b.mou.removeFromParent(); const e = new THREE.Group(); e.position.copy(b.g.position); e.add(b.eau, b.mou); distinguer(e); ranger(e); brutes.push(b.eau.geometry); (noms.eaux ||= []).push({ g: e, eau: b.eau, mou: b.mou }); (plus.eaux ||= []).push({ rx: b.rx, rz: b.rz }); }
    distinguer(g); const L = ch.lit; brutes.push(L.couette.geometry); if (!noms.perchoir) { const o = (L.perchoir(0), L.g.children.at(-1)); o.removeFromParent(); ranger(o); noms.perchoir = o; L.oreillers[0].visible = true; L.plein[0] = 1; L.poser(); }
    chambres.push(g); noms.chambres.push({ g, bain: b.g, lit: L.g, couette: L.couette, oreillers: L.oreillers, ciel: ch.ciel, manteau: ch.cachettes.manteau, lampes: ch.lampes.map(l => ({ o: l.o, s: l.s, lum: l.lum.map(x => x.m), halo: l.s.material })), plantes: ch.anim.filter(q => q.plante).map(q => q.o), feu: ch.anim.find(q => q.feu)?.feu.material ?? null, brasier: ch.anim.find(q => q.halo)?.halo.material ?? null });
    plus.chambres.push({ w: L.w, lampes: ch.lampes.map(l => ({ nom: l.nom, p: tab(l.p), coul: tab(l.coul), lum: l.lum.map(x => tab(x.c)) })), plantes: ch.anim.filter(q => q.plante).map(q => q.r) });
  }
  /* le théâtre d'ombres */
  semer(7); const th = creerTheatre(tactile); th.g.traverse(o => { if (o.userData.afondre) o.userData.role = 'theatre'; }); ranger(th.g); const groupes = fondre([...chambres, th.g]); noms.theatre = { g: th.g, drap: th.drap, U: { t: th.U.t, on: th.U.on } }; textures.theatre = [th.U.m.value]; plus.theatre = { l: th.U.m.value.image.width, h: th.U.m.value.image.height };
  RELEVE.actif = false;
  /* les bébés, nus, avec leur garde-robe à côté */
  noms.bebes = {}; plus.bebes = {}; const T0 = {};
  for (const nom of NOMS) {
    semer(100 + NOMS.indexOf(nom)); const b = new Bebe(nom, { detail: tactile ? 26 : 34, couches: tactile ? 13 : 18, leger: tactile }), e = ESPECES[nom]; b.vetir('etoiles', '#4a6fd0'); b.bavoir(true); b.tick(1 / 60);
    for (const m of b.L) { m.g.attributes.grain.array.set(m.long0); { const G = m.g.attributes.grain.array, p = m.g.attributes.position.array; if (m.long0.every((v, i) => i % 4 === 3 || v === p[(i >> 2) * 3 + i % 4])) for (let i = 0; i < G.length; i++) if (i % 4 < 3) G[i] = 0; /* sa place : le jeu la reprend à l'ouverture */ } if (m.mousse) m.mousse.geometry = m.g; brutes.push(m.g); if (m.poil) brutes.push(m.poil.geometry); } if (b.pompon) { b.pompon.mousse && (b.pompon.mousse.geometry = b.pompon.g); brutes.push(b.pompon.g, b.pompon.poil?.geometry); } for (const o of b.membres) if (o.manche) brutes.push(o.manche.g); brutes.push(b.bonT.g); if (b.ailes) for (const a of b.ailes) brutes.push(a.userData.o.geometry); b.g.visible = false; S.add(b.g);
    const manches = b.membres.filter(o => o.manche), etoffe = b.dress.t; T0[nom] = 1;
    noms.bebes[nom] = { g: b.g, corps: b.corps, tete: b.tete, peaux: b.L.map(m => m.peau), poils: b.L.map(m => m.poil ?? null), mousses: b.L.map(m => m.mousse ?? null), yeux: b.yeux.map(y => y.o), oeil: b.yeux.map(y => y.m), sourcils: b.sourcils, bouche: b.bouche, levres: b.bouche.material, nez: b.nez ?? null, oreilles: b.oreilles, coussins: b.coussins ?? null, pique: b.pique ?? null, bout: b.boutTr ?? null, ailes: b.ailes ?? null, voiles: b.ailes?.map(a => a.userData.o) ?? null, pics: b.pics ?? null, uMou: b.uMou ?? null,
      U: { uDoigt: b.U.uDoigt, uSouffle: b.U.uSouffle, uVit: b.U.uVit, uT: b.U.uT, uRose: b.U.uRose },
      habit: b.dress.L[0], col: b.dress.L[1], boutons: b.boutons, manches: manches.map(o => b.dress.L.find(x => x.geometry === o.manche.g)), poignets: manches.map(o => o.poignet), bonnet: b.bonnet, calotte: b.bonnet.children[0], revers: b.bonnet.children[1], pompon: b.pompon.peau, bavoir: b.bav };
    plus.bebes[nom] = { zones: b.L.map(m => m.zone), membres: b.membres.map(o => ({ type: o.type, s: o.s ?? 0, i: o.i ?? 0, morceau: b.L.indexOf(o.m), b: tab(o.b), m1: tab(o.m1), but: tab(o.but), n: o.t.n, k: o.t.k, manche: manches.indexOf(o) })), bouche: tab(b.pBouche), cou: b.cou, long: e.long || 0, sourcils: b.sourcils.map(g => g.userData.y), oreilles: b.oreilles.map(g => [g.userData.r.x, g.userData.r.y, g.userData.r.z]), vetu: { haut: e.tentacules ? 1 : e.cou > 2 ? 1.36 : 1.42, bas: e.tentacules ? .5 : .1 }, e: { nom: e.nom, c: e.c, voix: e.voix, lisse: !!e.lisse, boucle: e.boucle || 0, tentacules: !!e.tentacules, envers: !!e.envers, oreilles: e.oreilles?.t || '', ailes: e.ailes || '', queue: e.queue || '', fr: e.fr } };
  }
  /* tout ce qu'on prend en main, et ce qui sert une fois */
  semer(11); noms.objets = {}; for (const id of IDS) { const o = ranger(creerObjet(id)), k = id.replace(':', '_'); noms.objets[k] = { g: o }; if (id === 'puree') noms.objets[k].cu = o.userData.cu; const p = []; o.traverse(x => { if (x.userData.p) p.push(x.userData.p); }); if (p[0]) noms.objets[k].p = p[0]; if (id === 'biberon') { let la; o.traverse(x => { if (x.isMesh && Math.abs(x.position.y + .48) < 1e-6) la = x; }); noms.objets[k].lait = la; } }
  noms.pyjamas = PYJAMAS.map((_, i) => { const o = noms.objets['pyjama_' + i].g; let m, u; o.traverse(x => { if (x.isMesh && x.geometry.type === 'BoxGeometry' && !m) m = x.material; if (x.isMesh && x.geometry.type === 'ExtrudeGeometry' && !u) u = x.material; }); return { m, u }; });
  noms.caches = {}; for (const t of TYPES) noms.caches[t] = ranger(creerCachette(t));
  { const r = boule(.1, laque('#ff4a5a', { roughness: .3 }), 20), a = boule(.17, matiere({ color: '#ff9f9f', roughness: .8 }), 20); r.scale.z = .5; a.scale.z = .25; const o = ranger(lot(a, r)); noms.bobo = { g: o, halo: a, r }; } noms.bouton = laque('#fff2d8').clone(); noms.bouton.onBeforeCompile = laque('#fff2d8').onBeforeCompile; noms.bouton.customProgramCacheKey = laque('#fff2d8').customProgramCacheKey; { const o = new THREE.Mesh(ESPECES && G.boutonG ? G.boutonG : new THREE.CylinderGeometry(.075, .085, .045, 24).rotateX(PI / 2), noms.bouton); o.castShadow = o.receiveShadow = false; ranger(o); }
  noms.signes = {}; for (const [n, t, L] of [['note', '♪', ['#ffd86a', '#ff9fb8', '#9fd8ff']], ['coeur', '♥', ['#ff8fa8', '#ff6f8f', '#ff9fb0', '#ffd0d8', '#ffb0c0']], ['eclat', '✦', ['#fff4c8', '#fff2c0', '#ffe8b0']], ['z', 'z', ['#cfe0ff']]]) noms.signes[n] = L.map(c => { eff.signe(t, c, V()); const s = eff.L.pop().s; s.material.opacity = 1; ranger(s); return s; });
  eff.gerbe(V(), 1, ['#ffffff']); { const s = eff.L.pop().s; noms.lueur = ranger(s); } noms.eclats = Object.fromEntries(Object.entries(eff.T).map(([k, x]) => [k, x.m])); spec.visible = rond.visible = true; ranger(spec); ranger(rond); noms.spectre = { o: spec, m: spec.material }; noms.rond = rond;
  Object.assign(noms, { cle: sc.cle, vise: sc.cle.target, hemi: sc.hemi, lune: sc.lune, viseLune: sc.lune.target, face: sc.face, viseFace: sc.face.target, L1: sc.L1, L2: sc.L2, pous: sc.pous, brume: sc.pous.material, LUNE, VENT, rangement });
  /* les bois : leurs programmes, à repasser sur la carte graphique à l'ouverture */
  const bois = RELEVE.bois.filter(b => b.garde !== false); textures.bois = []; for (const b of bois) { const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), b.m); o.frustumCulled = false; distinguer(o); (scenes['bois' + textures.bois.length] = new THREE.Scene()).add(o); textures.bois.push(b.t); cibles.push(b.t); } plus.bois = bois.length;
  textures.tapis = [0, 1, 2, 3].map(i => RELEVE.memo.get('tapis' + i)); plus.ambiances = AMBIANCES.map(a => Object.fromEntries(['cle', 'hemi', 'sol', 'lune', 'ombre'].map(k => [k, a[k]]))); plus.airs = AMBIANCES.map(a => { sc.reflets(a); const q = S.environment.userData.air; return q ? ['haut', 'milieu', 'bas', 'terre'].map(k => q[k].toArray()) : null; }); plus.groupes = groupes; plus.tactile = !!tactile;
  return { scenes, noms, cameras: { cam: sc.cam }, textures, brutes: brutes.filter(Boolean), cibles, plus };
}
