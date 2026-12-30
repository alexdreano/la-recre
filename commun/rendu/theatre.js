// Le théâtre : fait dessiner une scène Three.js par le moteur Rust (outils/scene-test/theatre). Le jeu garde ses règles, ses gestes et ses écrans ; formes, matières, lumière, ombres, fourrures, feuillages, animaux et image finale viennent du moteur.
//   await brancher(racine, { betes: { renard: 'filou' } })   avant le jeu ; une erreur : la page continue en WebGL
// Une scène peut porter `userData.air` (couleurs du ciel pour la lumière : haut, milieu, bas, terre, halo, force, nuit) et `userData.plus` (64 × 4 nombres, voir `P.x` dans programmes.wgsl).
import * as THREE from 'three';
import { peintre } from './peintre.js';
import { charger, avance, journal, guetter } from './moteur.js';
const ICI = f => new URL(`./theatre/${f}`, import.meta.url), PAR = 32, BETES = 1 << 20, dits = new Set(), dire = t => { if (!dits.has(t)) { dits.add(t); console.warn('théâtre : ' + t); } };
const borne = v => v < -1 ? -1 : v > 1 ? 1 : v, V3 = THREE.Vector3, _b = new V3(), _m = new THREE.Matrix4(), _v = new V3(), BLANC = new THREE.Color('#fff'), NOIR = new THREE.Color(0);

/** Charge le moteur et le branche. `betes` : { espèce: fichier } des animaux sculptés du jeu ; `attente(fait, tous)` : les programmes de la première visite */
export async function brancher(racine, { betes = {}, attente, tactile = false, jeu = '' } = {}) {
  const toile = document.createElement('canvas'); toile.width = Math.max(4, racine.clientWidth || innerWidth); toile.height = Math.max(4, racine.clientHeight || innerHeight); let tic;
  try {
    if (attente) tic = setInterval(() => { const { faits, tous } = avance(); attente(faits, tous); }, 400); const noms = [...new Set(Object.values(betes))], perte = new Promise((_, non) => guetter(non)); perte.catch(() => { });
    const [M, ...L] = await Promise.race([Promise.all([charger(toile, { moteur: async () => { const [M, l] = await Promise.all([import('./theatre/moteur.js'), fetch(ICI(`programmes-${jeu}.txt`)).then(r => r.ok ? r.text() : '').catch(() => '')]); return { Jeu: M.Jeu, async default() { await M.default(); M.prevoir(l); } }; }, fichier: ICI('feuilles.bin') }), ...noms.map(n => fetch(ICI(n + '.bin')).then(r => { if (!r.ok) throw new Error(`${n} : ${r.status}`); return r.arrayBuffer(); }))]), perte]);
    peintre.rust = new Pont(M, toile, betes, new Map(noms.map((n, i) => [n, new Uint8Array(L[i])])), tactile); return peintre.rust;
  } catch (e) { peintre.rust = null; throw new Error(`${e?.message || e} ${journal()}`, { cause: e }); } finally { clearInterval(tic); guetter(null); }
}

class Pont {
  Bete = BeteRust;
  constructor(M, toile, betes, octets, tactile) { Object.assign(this, { M, toile, betes, octets, tactile }); this.formes = new Map(); this.mats = new Map(); this.images = new Map(); this.libres = new Map(); this.n = 1; this.nm = 1; this.O = new Float32Array(PAR * 1024); this.k = 0; this.lum = new Float32Array(272); this.c = new Float32Array(80); this.vide = new Float32Array(256); this.vide[2] = 1; this.finale = null; this.compteur = 0; }
  // ce que le jeu prend pour un WebGLRenderer
  rendu() {
    const p = this, t = this.toile; let r = 1; this.menage(); return { rust: this, domElement: t, shadowMap: { enabled: true, needsUpdate: true, autoUpdate: false }, toneMappingExposure: 1, extensions: { has: () => true }, capabilities: { isWebGL2: true, getMaxAnisotropy: () => 8 }, info: { render: {} }, setPixelRatio(v) { r = v; }, getPixelRatio: () => r, setSize(w, h) { t.width = Math.max(1, Math.floor(w * r)); t.height = Math.max(1, Math.floor(h * r)); p.M.tailler(t.width, t.height); }, getDrawingBufferSize: v => v.set(t.width, t.height), setRenderTarget() { }, clear() { }, compile() { }, forceContextLoss() { }, dispose() { p.menage(); }, render(S, cam) { p.dessiner(this, S, cam, p.finale || { net: 1e4, vite: 1, fond: 1, flou: 0, eclat: .22, sat: 1.06, ombre: NOIR }); } };
  }
  // l'image finale, à la place de celle de commun/rendu/image.js : mêmes réglages
  image(R) { const p = this; return { taille() { }, destroy() { }, rendre(S, vues, d, o = {}) { const cam = Array.isArray(vues) ? vues[0].cam : vues, net = o.net ? d + o.net * .6 : d; p.finale = { net, vite: o.vite || 14, fond: o.fond || 60, flou: o.flou ?? 3, eclat: (o.eclat ?? .6) * .8, sat: (o.sat ?? 1.1) * .95, ombre: o.ombre?.isColor ? o.ombre : new THREE.Color(o.ombre || '#1a1a4c') }; R.render(S, cam); p.finale = null; } }; }
  // un objet détouré, n × n points : sur fond noir puis sur fond blanc, la différence dit ce qu'il couvre
  photo(R, S, cam, n) {
    const t = this.toile, w = t.width, h = t.height, av = S.background, e = R.toneMappingExposure, k = this.essai ||= document.createElement('canvas'); k.width = k.height = n; const x = k.getContext('2d', { willReadFrequently: true }), tirer = c => { S.background = c; this.dessiner(R, S, cam, { net: 1e4, vite: 1, fond: 1, flou: 0, eclat: 0, sat: 1.06, ombre: BLANC }); x.clearRect(0, 0, n, n); x.drawImage(t, 0, 0, n, n); return x.getImageData(0, 0, n, n); };
    t.width = t.height = n; this.M.tailler(n, n); R.toneMappingExposure = 1; const a = tirer(NOIR), b = tirer(BLANC); S.background = av; R.toneMappingExposure = e; t.width = w; t.height = h; this.M.tailler(w, h); const W = Math.max(1, b.data[0] - a.data[0]); for (let i = 0; i < a.data.length; i += 4) { const q = Math.max(0, Math.min(1, 1 - (b.data[i + 1] - a.data[i + 1]) / W)); for (let j = 0; j < 3; j++) a.data[i + j] = q > .01 ? Math.min(255, a.data[i + j] / q) : 0; a.data[i + 3] = q * 255; } return a;
  }
  menage() { for (const f of this.formes.values()) this.M.oublier(f.id); for (const m of this.mats.values()) this.M.jeter(m.id); this.formes.clear(); this.mats.clear(); for (const i of this.images.values()) this.M.effacer(i.id); this.images.clear(); }

  /* ── Formes ── */
  forme(g, x, points) {
    const cle = g.uuid + x; let f = this.formes.get(cle); const A = g.attributes, ver = A.position ? A.position.version + ((A.color || A.teinte)?.version || 0) + (A[x]?.version || 0) : 0; if (f && f.ver === ver) { f.vu = this.compteur; return f; }
    const c = g.userData.cartes; if (!f) { f = { id: this.n++, g }; this.formes.set(cle, f); const fin = () => { g.removeEventListener('dispose', fin); if (this.formes.get(cle) === f) { this.formes.delete(cle); this.M.oublier(f.id); } }; g.addEventListener('dispose', fin); } f.ver = ver; f.vu = this.compteur; if (c) { this.M.forme(f.id, 1, new Uint8Array(c.buffer, c.byteOffset, c.byteLength), new Uint32Array(0), 0, 0, 0, 0); return f; }
    const P = A.position, N = A.normal, C = A.color || A.teinte, X = A[x], n = P.count, b = new ArrayBuffer(n * 36), F = new Float32Array(b), I = new Int8Array(b), U = new Uint8Array(b), k = X?.itemSize || 0, xa = X?.array, na = N?.array, ca = C?.array, cs = C?.itemSize || 3, pa = P.array, nor = N?.normalized ? 1 / 127 : 1; let r = 0;
    for (let i = 0; i < n; i++) { const o = i * 9, q = i * 36; F[o] = pa[i * 3]; F[o + 1] = pa[i * 3 + 1]; F[o + 2] = pa[i * 3 + 2]; if (na) { I[q + 12] = borne(na[i * 3] * nor) * 127; I[q + 13] = borne(na[i * 3 + 1] * nor) * 127; I[q + 14] = borne(na[i * 3 + 2] * nor) * 127; } if (ca) { let e = 1; const m = Math.max(ca[i * cs], ca[i * cs + 1], ca[i * cs + 2]); if (m > 2) { e = 2 / m; I[q + 15] = Math.min(127, (m / 2 - 1) * 63); } for (let j = 0; j < 3; j++) U[q + 16 + j] = Math.sqrt(Math.max(0, ca[i * cs + j] * e) / 2) * 255 + .5; if (cs > 3) U[q + 19] = ca[i * cs + 3] * 255; } else U[q + 16] = U[q + 17] = U[q + 18] = 180; for (let j = 0; j < k; j++) F[o + 5 + j] = xa[i * k + j]; }
    let sph = g.boundingSphere; if (!sph) { g.computeBoundingSphere(); sph = g.boundingSphere; } if (sph && isFinite(sph.radius)) { r = sph.radius; _b.copy(sph.center); } else _b.set(0, 0, 0);
    const ix = g.index && !(f.fixe && f.nix === g.index.count) ? g.index.array instanceof Uint32Array ? g.index.array : Uint32Array.from(g.index.array) : new Uint32Array(0); f.nix = g.index?.count; this.M.forme(f.id, points ? 2 : 0, U, ix, _b.x, _b.y, _b.z, r); return f;
  }
  /* ── Images ── */
  carte(t) {
    if (!t?.image) return 0; let i = this.images.get(t.uuid); if (i && i.ver === t.version) { i.vu = this.compteur; return i.id; } const m = t.image; let w = m.width, h = m.height, d; if (!w || !h) return 0;
    if (m.data) { d = new Uint8Array(m.data.buffer, m.data.byteOffset, m.data.byteLength); if (d.length < w * h * 4) return 0; } else { let c = m; if (!m.getContext) { c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(m, 0, 0); } d = new Uint8Array(c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data.buffer); }
    if (t.flipY) { const f = new Uint8Array(d.length), l = w * 4; for (let y = 0; y < h; y++) f.set(d.subarray(y * l, y * l + l), (h - 1 - y) * l); d = f; } const id = this.M.image(i?.id || 0, w, h, d, t.colorSpace === THREE.SRGBColorSpace, t.wrapS === THREE.RepeatWrapping); if (!i) this.images.set(t.uuid, i = { id, t }); i.ver = t.version; i.vu = this.compteur; return id;
  }
  /* ── Matières : ce que Three.js en dit, traduit en réglages ── */
  matiere(m, o) {
    let q = this.mats.get(m); if (!q) { const u = m.userData.rust || {}, std = m.isMeshStandardMaterial; let prog = u.programme || (std ? 'ordinaire' : m.isMeshBasicMaterial || m.isSpriteMaterial ? 'vif' : m.isPointsMaterial ? 'point-halo' : null); if (!prog) { dire(`matière sans programme : ${m.type} ${m.fragmentShader?.slice(0, 90)}`); prog = ''; } if (prog === 'rien') prog = ''; q = { id: this.nm++, prog, v: new Float32Array(48), av: new Float32Array(48).fill(NaN), x: u.x || (prog === 'point-effets' ? 'd' : prog === 'point-air' ? 's' : 'uv') }; this.mats.set(m, q); const fin = () => { m.removeEventListener('dispose', fin); if (this.mats.get(m) === q) { this.mats.delete(m); this.M.jeter(q.id); } }; m.addEventListener('dispose', fin); }
    if (q.vu === this.compteur || !q.prog) return q; q.vu = this.compteur; const u = m.userData.rust || {}, v = q.v, c = m.color || BLANC, e = m.emissive, ei = m.emissiveIntensity ?? 1, clair = m.transparent || m.blending === THREE.AdditiveBlending; v[0] = c.r; v[1] = c.g; v[2] = c.b; v[3] = m.opacity ?? 1; v[4] = e ? e.r * ei : 0; v[5] = e ? e.g * ei : 0; v[6] = e ? e.b * ei : 0; v[7] = m.size || 0; v[8] = m.roughness ?? .8; v[9] = m.metalness ?? 0; v[10] = m.envMapIntensity ?? 1; v[11] = clair ? 1 : 0; v[12] = m.clearcoat || 0; v[13] = m.clearcoatRoughness || .06; v[14] = v[15] = 1;
    if (u.reglages) v.set(u.reglages, 16); const s = 32; v[s] = u.motif || 0; v[s + 1] = u.lisere ?? .3; v[s + 2] = m.vertexColors ? 1 : 0; v[s + 3] = m.map ? 1 : 0; if (u.r1) v.set(u.r1, s + 4); if (u.r2) v.set(u.r2, s + 8); if (u.r3) v.set(u.r3, s + 12); if (u.r0) v.set(u.r0, s); v[s + 12] ||= u.souple || 0; v[s + 13] ||= u.trans || 0; v[s + 14] ||= m.flatShading ? 1 : 0; v[s + 15] ||= m.fog === false && !u.r3 ? 1 : 0; u.maj?.(v, s, o);
    let ch = false; for (let i = 0; i < 48; i++) if (v[i] !== q.av[i]) { ch = true; break; } const im = m.map ? this.carte(m.map) : 0; if (ch || im !== q.im) { q.av.set(v); q.im = im; try { this.M.matiere(q.id, q.prog, m.side, u.fondu ?? (m.blending === THREE.AdditiveBlending ? 2 : m.transparent ? 1 : 0), m.depthWrite !== false, m.depthTest !== false, m.polygonOffset ? m.polygonOffsetFactor : 0, im, v); } catch (x) { dire(`${q.prog} : ${x.message}`); q.prog = ''; } } return q;
  }

  /* ── La liste des objets de l'image ── */
  ligne(forme, mat, dr, os, ordre, debut, nombre, n) { if ((this.k + 1) * PAR > this.O.length) { const o = new Float32Array(this.O.length * 2); o.set(this.O); this.O = o; } const O = this.O, i = this.k++ * PAR; O[i] = forme; O[i + 1] = mat; O[i + 2] = dr; O[i + 3] = os; O[i + 4] = ordre; O[i + 5] = debut; O[i + 6] = nombre; O[i + 7] = n; O[i + 8] = O[i + 9] = O[i + 10] = O[i + 11] = 1; O[i + 12] = O[i + 13] = O[i + 14] = O[i + 15] = 0; return i; }
  objet(o) {
    const b = o.userData.bete; if (b) return this.animal(o, b); if (!o.isMesh && !o.isPoints && !o.isSprite || !o.material) return; const g = o.isSprite ? CARRE : o.geometry, L = Array.isArray(o.material) ? o.material : null, dr = (o.castShadow ? 1 : 0) + 2, plus = o.userData.plus, teinte = o.userData.teinte;
    let os = -1, n = 1; const pal = o.userData.os; if (pal) { os = this.pal.get(pal); if (os === undefined) { const A = this.A ||= new Float32Array(192), l = pal.value; for (let i = 0; i < 12; i++) A.set(l[i].elements, i * 16); os = this.M.squelette(A); this.pal.set(pal, os); } } if (g.isInstancedBufferGeometry) n = Math.max(2, Math.min(31, g.instanceCount));
    for (let k = 0; k < (L ? g.groups.length : 1); k++) {
      const G = L && g.groups[k], m = L ? L[G.materialIndex] : o.material; if (!m || m.visible === false) continue; const q = this.matiere(m, o); if (!q.prog) continue; const f = this.forme(g, m.userData.rust?.x || (o.isSprite ? 'uv' : q.x), o.isPoints);
      const inst = o.isInstancedMesh, i = this.ligne(f.id, q.id, dr, inst ? 0 : os, o.renderOrder, G ? G.start : 0, G ? G.count : 0, n), O = this.O; if (plus) O.set(plus, i + 12); if (teinte) O.set(teinte, i + 8); m.userData.rust?.objet?.(O, i, m, o);
      if (o.isSprite) { const W = o.matrixWorld.elements, sx = Math.hypot(W[0], W[1], W[2]), sy = Math.hypot(W[4], W[5], W[6]), e = this.cam.matrixWorld.elements; for (let j = 0; j < 3; j++) { O[i + 16 + j] = e[j] * sx; O[i + 20 + j] = e[4 + j] * sy; O[i + 24 + j] = e[8 + j]; O[i + 28 + j] = W[12 + j]; } O[i + 31] = 1; O[i + 3] = 0; }
      else if (inst) { const A = o.instanceMatrix.array, c = o.instanceColor?.array, id = o.matrixWorld.equals(UN), w = o.matrixWorld; if (!o.count) { this.k--; continue; } for (let j = 0; j < o.count; j++) { const r = j ? this.ligne(f.id, q.id, dr, 0, 0, 0, 0, 0) : i, O = this.O; if (id) for (let e = 0; e < 16; e++) O[r + 16 + e] = A[j * 16 + e]; else O.set(_m.fromArray(A, j * 16).premultiply(w).elements, r + 16); if (c) { O[r + 8] = c[j * 3]; O[r + 9] = c[j * 3 + 1]; O[r + 10] = c[j * 3 + 2]; } } }
      else O.set(o.matrixWorld.elements, i + 16);
    }
  }
  animal(o, b) { const os = this.M.poser(b.i, o.matrixWorld.elements); for (let k = 0; k < 2; k++) { const q = this.matiere(b.mats[k], o), i = this.ligne(BETES + b.i * 2 + k, q.id, k ? 2 : 3, os, k * .5, 0, 0, k ? b.couches : 1); this.O.set(o.matrixWorld.elements, i + 16); } }
  parcourir(o) { if (!o.visible) return; this.objet(o); const c = o.children; for (let i = 0; i < c.length; i++) this.parcourir(c[i]); }

  /* ── Une image ── */
  dessiner(R, S, cam, fin) {
    this.compteur++; this.k = 0; this.pal = new Map(); this.cam = cam; S.updateMatrixWorld(); if (!cam.parent) cam.updateMatrixWorld(); this.M.neuve(); const ud = S.userData, U = ud.U, studio = !!S.background, L = this.lum, c = this.c; let hemi = null; const di = []; (ud.lumieres || S.children).forEach(o => { if (!o.visible) return; if (o.isHemisphereLight) hemi = o; else if (o.isDirectionalLight) di.push(o); }); di.sort((a, b) => b.castShadow - a.castShadow || 0);
    if (studio) { if (!this.fond) { this.fond = new THREE.MeshStandardMaterial(); this.fond.userData.rust = { programme: 'fond-uni' }; this.fond.depthWrite = false; } const B = S.background; if (B.isColor) { this.fond.color.copy(B); this.fond.emissive.copy(B); } else { const x = B.image.getContext('2d'), w = B.image.height, a = x.getImageData(0, 0, 1, 1).data, z = x.getImageData(0, w - 1, 1, 1).data; this.fond.color.setRGB(a[0] / 255, a[1] / 255, a[2] / 255, THREE.SRGBColorSpace); this.fond.emissive.setRGB(z[0] / 255, z[1] / 255, z[2] / 255, THREE.SRGBColorSpace); } this.ciel(this.matiere(this.fond)); }
    else if (ud.air) { if (!this.voute) { this.voute = new THREE.MeshBasicMaterial({ depthWrite: false }); this.voute.userData.rust = { programme: 'fond-ciel' }; } this.ciel(this.matiere(this.voute)); }
    this.parcourir(S);
    const e = cam.matrixWorld.elements, f = S.fog, t = this.toile, air = ud.air || AIR, met = (i, a, w = 0) => { L[i] = a.r ?? a.x; L[i + 1] = a.g ?? a.y; L[i + 2] = a.b ?? a.z; L[i + 3] = w; }, col = v => typeof v === 'string' ? (this.cols ||= {})[v] ||= new THREE.Color(v) : v; L.fill(0);
    L[0] = e[12]; L[1] = e[13]; L[2] = e[14]; L[3] = U?.uT?.value || 0; met(4, U?.uHaut?.value || BLANC, 1); met(8, U?.uBas?.value || BLANC); met(12, U?.uSol?.value || BLANC); if (studio) L[12] = L[13] = L[14] = .8; met(16, U?.uAstre?.value || HAUT); if (studio) met(16, HAUT); if (f && !studio) { met(20, f.color, f.near); L[24] = f.far; } else { L[23] = 1e5; L[24] = 2e5; } L[25] = 1200; L[26] = -.0005; L[27] = .03;
    if (hemi) { const h = hemi.intensity; for (const [i, q] of [[28, hemi.color], [32, hemi.groundColor]]) { L[i] = q.r * h; L[i + 1] = q.g * h; L[i + 2] = q.b * h; } } di.slice(0, 3).forEach((d, i) => { const k = 36 + i * 8, h = d.intensity; L[k] = d.color.r * h; L[k + 1] = d.color.g * h; L[k + 2] = d.color.b * h; _v.setFromMatrixPosition(d.matrixWorld).sub(_b.setFromMatrixPosition(d.target.matrixWorld)); if (_v.lengthSq() < 1e-6) _v.set(0, 1, 0); _v.normalize(); L[k + 4] = _v.x; L[k + 5] = _v.y; L[k + 6] = _v.z; });
    L[62] = L[63] = 1; L[80] = t.width; L[81] = t.height; L[82] = 1; L.set(cam.projectionMatrix.elements, 84); L[100] = fin.net; L[101] = fin.net + fin.vite; L[102] = fin.net + fin.fond; const h = 128; met(h, col(air.haut), air.nuit || 0); met(h + 4, col(air.milieu), 0); met(h + 8, col(air.bas), (S.environmentIntensity ?? 1) * (air.force ?? 1)); met(h + 12, col(air.terre)); met(h + 16, col(air.halo || NOIR)); met(h + 20, NOIR, air.heros ?? 1); L[h + 24] = 1; L[h + 30] = L[h + 31] = 1; if (studio) L[h + 11] = air.studio ?? .75;
    // la vue du soleil
    const s = di[0], sc = s?.castShadow && s.shadow.camera; c.set(cam.matrixWorldInverse.elements, 0); c.set(cam.projectionMatrix.elements, 16); if (sc) { sc.position.setFromMatrixPosition(s.matrixWorld); _v.setFromMatrixPosition(s.target.matrixWorld); sc.lookAt(_v); sc.updateMatrixWorld(); sc.updateProjectionMatrix(); c.set(sc.matrixWorldInverse.elements, 32); c.set(sc.projectionMatrix.elements, 48); } else { c.set(UN.elements, 32); c.set(LOIN.elements, 48); }
    c[64] = fin.net; c[65] = fin.vite; c[66] = fin.fond; c[67] = fin.flou; c[68] = fin.eclat; c[69] = fin.sat; c[70] = fin.ombre.r; c[71] = fin.ombre.g; c[72] = fin.ombre.b; c[73] = R.toneMappingExposure ?? 1; c[74] = this.tactile || this.sobre ? 0 : (ud.creux ?? .85); c[75] = ud.rayon ?? .45; c[76] = 1; c[77] = 0;
    this.M.dessiner(c, L, ud.plus || this.vide, this.O.subarray(0, this.k * PAR)); if (this.compteur % 240 === 0) this.balayer();
  }
  ciel(q) { if (!this.carre) { this.carre = this.n++; this.M.forme(this.carre, 0, new Uint8Array(216), new Uint32Array(0), 0, 0, 0, 0); } const i = this.ligne(this.carre, q.id, 0, 0, 100, 0, 6, 1); this.O[i + 16] = this.O[i + 21] = this.O[i + 26] = this.O[i + 31] = 1; }
  // ce qui n'a pas servi depuis longtemps est rendu à la carte graphique
  balayer() { for (const [k, f] of this.formes) if (this.compteur - f.vu > 900) { this.M.oublier(f.id); this.formes.delete(k); } for (const [k, m] of this.mats) if (this.compteur - m.vu > 900) { this.M.jeter(m.id); this.mats.delete(k); } }
  /* ── Les animaux sculptés ── */
  animer(espece) { const nom = this.betes[espece], l = this.libres.get(nom); if (l?.length) return { nom, i: l.pop() }; return { nom, i: this.M.bete(this.octets.get(nom), Math.random() * 1e6 | 0) }; }
  rendre(nom, i) { const l = this.libres.get(nom) || []; l.push(i); this.libres.set(nom, l); }
}
const HAUT = new V3(-.4, .8, .45).normalize(), UN = new THREE.Matrix4(), LOIN = new THREE.Matrix4().makeScale(0, 0, 0), AIR = { haut: '#dfe8ff', milieu: '#ffffff', bas: '#fff2e2', terre: '#d8b8a0', halo: '#000000', force: .9 }, CARRE = new THREE.PlaneGeometry(1, 1); LOIN.elements[14] = 9;

/** Un animal sculpté qu'on mène comme l'ancien pantin (joueurs.js, betes.js) : mêmes demandes, mêmes mesures */
export class BeteRust {
  constructor(espece, accent, leger = false) {
    const p = this.pont = peintre.rust, { nom, i } = p.animer(espece); this.espece = espece; this.nom = nom; this.i = i; this.g = new THREE.Group(); this.corps = new THREE.Group(); this.tete = new THREE.Group(); this.tete.scale.setScalar(.3); this.g.add(this.corps); this.corps.add(this.tete); this.mains = [new V3(-.24, .5, .16), new V3(.24, .5, .16)]; this.p = {}; this.cl = 2; this.d = new Float64Array(26);
    const r = p.M.reglages(i), mk = (programme, fondu) => { const m = new THREE.MeshStandardMaterial({ roughness: .8, envMapIntensity: .85 }); m.userData.rust = { programme, fondu, reglages: r }; return m; }, o = this.o = new THREE.Object3D(); this.n = leger ? 10 : 16; o.userData.bete = { i, mats: [mk('peau', 0), mk('pelage', 3)], couches: this.n }; this.corps.add(o); p.M.couches(i, this.n);
  }
  finesse(k) { const n = Math.max(6, Math.round(this.n * k)); this.o.userData.bete.couches = n; this.pont.M.couches(this.i, n); }
  anime(dt, d = {}) {
    if (d.fige) dt = 0; const a = this.d, N = NaN, met = (i, v) => { a[i] = v ? v[0] : N; a[i + 1] = v ? v[1] : N; a[i + 2] = v ? v[2] ?? 0 : N; }; a[0] = d.vx || 0; a[1] = d.vz || 0; a[2] = d.saut || 0; a[3] = d.assis ?? N; a[4] = d.plie || 0; a[5] = d.penche?.[0] || 0; a[6] = d.penche?.[1] || 0; a[7] = d.tw || 0; met(8, d.mains?.[0]); met(11, d.mains?.[1]); a[14] = d.vite || 0; met(15, d.regard); met(18, d.tete); a[21] = ['joie', 'triste', 'effort', 'peur', 'sonne'].indexOf(d.humeur) + 1; a[22] = d.joues || 0; a[23] = d.h ?? N; a[24] = d.sq ?? N; a[25] = d.calme ? 1 : 0;
    const r = this.pont.M.animer(this.i, dt, a); this.mains[0].set(r[0], r[1], r[2]); this.mains[1].set(r[3], r[4], r[5]); this.tete.position.set(r[6], r[7], r[8]); this.tete.quaternion.setFromRotationMatrix(_m.set(r[9], r[12], r[15], 0, r[10], r[13], r[16], 0, r[11], r[14], r[17], 0, 0, 0, 0, 1));
  }
  libere() { if (this.i < 0) return; this.pont.rendre(this.nom, this.i); this.i = -1; this.tete.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); this.g.removeFromParent(); }
}
