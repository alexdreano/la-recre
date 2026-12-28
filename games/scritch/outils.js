// Les outils : leur dessin, leur forme pour la physique, et comment on les tient. La pointe est vers +x.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toile, texture, rond } from './bois.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = (x = 0, y = 0, z = 0, o = 'YXZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o));
export const COULEURS = [['rouge', '#e2332c'], ['orange', '#f5821f'], ['jaune', '#ffc61a'], ['vert pomme', '#86c232'], ['vert', '#15904f'], ['turquoise', '#16b3b5'], ['bleu', '#2560d8'], ['violet', '#7a3cc2'], ['rose', '#f25c9c'], ['brun', '#8a4a26'], ['noir', '#1d1b26'], ['blanc', '#fbf8f0']];
export const MOTIFS = ['étoile', 'cœur', 'fleur', 'patte', 'poisson', 'papillon', 'lune', 'nuage'];
const laque = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .34, clearcoat: .7, clearcoatRoughness: .16, shadowSide: THREE.DoubleSide, ...o }), mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o });
const metal = (c = '#d9d4c6') => mat(c, { metalness: .95, roughness: .27 });

// la planche des huit motifs du tampon, en blanc sur noir
export function plancheMotifs() {
  const c = toile(2048, 256), x = c.x; x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 256); x.fillStyle = x.strokeStyle = '#fff'; x.lineJoin = x.lineCap = 'round';
  const dans = (i, f) => { x.save(); x.translate(i * 256 + 128, 128); f(); x.restore(); }, el = (a, b, r, s = r, t = 0) => { x.beginPath(); x.ellipse(a, b, r, s, t, 0, 7); x.fill(); }, trou = f => { x.save(); x.fillStyle = x.strokeStyle = '#000'; f(); x.restore(); };
  dans(0, () => { x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 48 : 98, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(Math.cos(a) * r, Math.sin(a) * r + 6); } x.closePath(); x.lineWidth = 18; x.stroke(); x.fill(); trou(() => { el(-20, 2, 7, 10); el(20, 2, 7, 10); x.lineWidth = 7; x.beginPath(); x.arc(0, 16, 16, .3, 2.84); x.stroke(); }); });
  dans(1, () => { x.beginPath(); x.moveTo(0, 96); x.bezierCurveTo(-150, -10, -86, -122, 0, -48); x.bezierCurveTo(86, -122, 150, -10, 0, 96); x.fill(); trou(() => { x.lineWidth = 11; x.beginPath(); x.arc(-44, -26, 28, 3.3, 4.6); x.stroke(); }); });
  dans(2, () => { for (let i = 0; i < 6; i++) { const a = i * 1.0472; el(Math.cos(a) * 60, Math.sin(a) * 60, 44, 32, a); } trou(() => el(0, 0, 33)); el(0, 0, 23); });
  dans(3, () => { el(0, 38, 56, 46); for (const [a, b, r] of [[-76, -8, -.5], [-30, -58, -.15], [30, -58, .15], [76, -8, .5]]) el(a, b, 23, 32, r); });
  dans(4, () => { el(-16, 0, 74, 48); x.beginPath(); x.moveTo(44, 0); x.quadraticCurveTo(84, -54, 106, -52); x.quadraticCurveTo(88, 0, 106, 52); x.quadraticCurveTo(84, 54, 44, 0); x.fill(); trou(() => { el(-54, -12, 10); x.lineWidth = 7; for (const d of [-14, 14, 40]) { x.beginPath(); x.arc(d - 26, 0, 30, -.8, .8); x.stroke(); } }); });
  dans(5, () => { for (const s of [-1, 1]) { el(s * 52, -34, 48, 42, s * -.6); el(s * 42, 42, 36, 32, s * .6); trou(() => { el(s * 54, -34, 17); el(s * 43, 42, 11); }); } trou(() => el(0, 4, 15, 78)); el(0, 4, 9, 70); x.lineWidth = 6; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, -60); x.quadraticCurveTo(s * 10, -96, s * 32, -100); x.stroke(); } });
  dans(6, () => { x.beginPath(); x.arc(-6, 0, 96, 0, 7); x.fill(); trou(() => el(44, -22, 82)); });
  dans(7, () => { el(-52, 22, 46); el(52, 24, 44); el(-14, -20, 58); el(40, -8, 42); x.beginPath(); x.roundRect(-94, 20, 190, 48, 24); x.fill(); trou(() => { el(-26, 14, 7, 10); el(18, 14, 7, 10); x.lineWidth = 7; x.beginPath(); x.arc(-4, 26, 14, .3, 2.84); x.stroke(); }); });
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.canvas = c; return t;
}

export function creerOutils(bois, motifs) {
  const groupe = () => { const g = new THREE.Group(); g.add2 = (geo, m, x = 0, y = 0, z = 0, p = g) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; p.add(k); return k; }; return g; };
  const cyl = (a, b, l, n = 28) => new THREE.CylinderGeometry(a, b, l, n, 1).rotateZ(-Math.PI / 2), tour = (pts, n = 32) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, r]) => new THREE.Vector2(Math.max(r, .0005), x))).getPoints(44), n).rotateZ(-Math.PI / 2);
  const K = .9, capsule = (l, r, dx = 0) => P => P.ColliderDesc.capsule((l / 2 - r) * K, r * K).setRotation(Q(0, 0, Math.PI / 2)).setTranslation(dx * K, 0, 0);
  const pris = (l, r, n = 6) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + Math.PI / 6, y = Math.cos(a) * r, z = Math.sin(a) * r; p.push(-l / 2, y, z, l / 2 - .3, y, z); } p.push(l / 2, 0, 0); return P => P.ColliderDesc.convexHull(new Float32Array(p).map(v => v * K)); };
  // en main : pointe en bas, le manche part vers la droite et vers le haut
  const main = (cap = .62, inc = .92) => Q(0, cap, 0).multiply(Q(0, 0, inc)).multiply(Q(0, Math.PI, 0));
  const manche = bois.clair;

  function crayon() {
    const g = groupe(), r = .125, L = 1.75, co = laque('#fff', { flatShading: true }), mi = laque('#fff', { roughness: .6, clearcoat: 0 }), hex = m => m.rotateX(Math.PI / 6);
    g.add2(hex(cyl(r, r, L, 6)), co, -.1); g.add2(hex(cyl(.046, r, .3, 6)), mat('#f0cb96', { roughness: .7, flatShading: true }), L / 2 + .05); g.add2(cyl(.005, .048, .13, 14), mi, L / 2 + .262); g.add2(hex(cyl(r * 1.01, r * 1.01, .07, 6)), metal('#e8c46a'), -L / 2 + .02); g.add2(hex(cyl(r, r * .8, .06, 6)), co, -L / 2 - .13);
    return { id: 'crayon', nom: 'Crayon de couleur', mesh: g, tons: [co, mi], pointe: V(L / 2 + .325), dim: [2.25, .25, .25], forme: pris(2.3, .125), dens: .7, frot: .4, reb: .2, amA: .35, son: 'bois', ton: 12, tenue: main() };
  }
  function feutre() {
    const g = groupe(), co = laque('#fff', { roughness: .28 }), bl = laque('#fffaf0', { roughness: .3 }), po = mat('#fff', { roughness: .95 });
    g.add2(cyl(.165, .165, 1.28), bl, -.14); g.add2(cyl(.167, .167, .5), co, -.38); g.add2(cyl(.167, .167, .045), co, .1); g.add2(tour([[-.98, .001], [-.97, .12], [-.9, .16], [-.78, .165]]), co); g.add2(tour([[.5, .165], [.6, .15], [.68, .09], [.8, .08]]), bl); g.add2(tour([[.78, .062], [.9, .06], [.98, .038], [1.0, .001]]), po);
    return { id: 'feutre', nom: 'Feutre', mesh: g, tons: [co, po], pointe: V(1), dim: [2, .33, .33], forme: capsule(1.9, .165), dens: .6, frot: .35, reb: .3, amA: .3, son: 'bois', ton: 8, tenue: main(.6, .98) };
  }
  function craie() {
    const g = groupe(), co = mat('#fff', { roughness: 1 }); g.add2(tour([[-.6, .001], [-.6, .1], [-.57, .135], [0, .14], [.52, .143], [.585, .12], [.6, .06], [.602, .001]]), co);
    return { id: 'craie', nom: 'Craie', mesh: g, tons: [co], pointe: V(.6), dim: [1.2, .28, .28], forme: capsule(1.2, .14), dens: .9, frot: .5, reb: .12, amA: .4, son: 'craie', ton: 6, tenue: main(.6, .8) };
  }
  // les poils plient quand on frotte
  function touffe(g, l, r, x, coul) { const h = new THREE.Group(); h.position.x = x; g.add(h); const m = mat(coul, { roughness: .75 }), t = mat('#fff', { roughness: .3 }); g.add2(tour([[0, r * .86], [l * .3, r * 1.08], [l * .55, r]]), m, 0, 0, 0, h); g.add2(tour([[l * .5, r * 1.03], [l * .72, r * .72], [l * .92, r * .24], [l, .001]]), t, 0, 0, 0, h); return { h, t }; }
  function pinceau() {
    const g = groupe(), co = laque('#d8433a'), { h, t } = touffe(g, .42, .15, .74, '#7a4a2a'); g.add2(tour([[-1.25, .001], [-1.22, .035], [-.9, .055], [-.2, .098], [.2, .115], [.34, .1]]), co); g.add2(tour([[-1.255, .001], [-1.225, .037], [-1.0, .052]]), laque('#fff4df')); g.add2(cyl(.15, .1, .44), metal('#e0b765'), .54); g.add2(cyl(.142, .142, .03), metal('#b98c40'), .58); g.add2(cyl(.125, .125, .03), metal('#b98c40'), .46);
    return { id: 'pinceau', nom: 'Pinceau et gouache', mesh: g, tons: [t], poils: h, pointe: V(1.13), dim: [2.4, .3, .3], forme: capsule(2.35, .12, -.04), dens: .6, frot: .4, reb: .2, amA: .4, son: 'bois', ton: 9, tenue: main(.62, 1.0), trempe: 1 };
  }
  function aquarelle() {
    const g = groupe(), co = laque('#2c6f9e'), { h, t } = touffe(g, .5, .095, .66, '#3a241c'); g.add2(tour([[-1.3, .001], [-1.27, .024], [-.8, .045], [-.1, .08], [.12, .085], [.26, .062]]), co); g.add2(tour([[-.2, .078], [-.12, .083], [-.04, .083]]), laque('#fff4df')); g.add2(cyl(.092, .064, .44), metal('#dcdfe6'), .46); g.add2(cyl(.086, .086, .025), metal('#a9adb8'), .42);
    return { id: 'aquarelle', nom: 'Aquarelle', mesh: g, tons: [t], poils: h, pointe: V(1.13), dim: [2.4, .2, .2], forme: capsule(2.4, .09, -.05), dens: .6, frot: .4, reb: .2, amA: .4, son: 'bois', ton: 14, tenue: main(.62, 1.0), trempe: 1 };
  }
  function brosse() { // la brosse à dents des éclaboussures
    const g = groupe(), co = laque('#28b3a6', { roughness: .22 }), po = mat('#fff', { roughness: .6 }), s = new THREE.CatmullRomCurve3([V(-1.15), V(-.8, .02), V(-.2, .05), V(.35), V(.7), V(1.1)]); const t = g.add2(new THREE.TubeGeometry(s, 40, .1, 14), co); t.scale.z = 1.3; for (const x of [-1.15, 1.1]) g.add2(new THREE.SphereGeometry(.1, 18, 12), co, x).scale.z = 1.3; g.add2(new RoundedBoxGeometry(.72, .13, .3, 4, .06), co, .76); const h = new THREE.Group(); g.add(h);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) g.add2(new THREE.CylinderGeometry(.048, .038, .26, 9), i % 2 ? po : mat('#fff', { roughness: .7 }), .5 + i * .105, -.17, (j - 1) * .092, h);
    return { id: 'brosse', nom: 'Éclaboussures', mesh: g, tons: [po], pointe: V(.76, -.3), dim: [2.35, .4, .32], forme: P => P.ColliderDesc.roundCuboid(1.1 * K, .1 * K, .1 * K, .05), dens: .6, frot: .4, reb: .25, amA: .5, son: 'bois', ton: 10, tenue: Q(0, .5, 0).multiply(Q(0, 0, .22)).multiply(Q(0, Math.PI, 0)), vole: .5 };
  }
  function tampon() {
    const g = groupe(), bo = new THREE.MeshPhysicalMaterial({ map: manche, roughness: .5, clearcoat: .4 }), ca = mat('#fff', { roughness: .6 }); g.add2(tour([[-.5, .001], [-.48, .14], [-.38, .21], [-.24, .19], [-.12, .115], [.02, .12], [.1, .2]]), bo); g.add2(new RoundedBoxGeometry(.2, .56, .56, 4, .05), bo, .18); g.add2(new RoundedBoxGeometry(.1, .5, .5, 3, .03), ca, .31);
    const c = toile(128, 128), t = texture(c), dos = g.add2(new THREE.PlaneGeometry(.36, .36).rotateY(-Math.PI / 2), mat('#fff', { map: t, transparent: true, roughness: .7 }), -.505); dos.castShadow = false;
    const o = { id: 'tampon', nom: 'Tampon', mesh: g, tons: [ca], pointe: V(.36), dim: [.86, .56, .56], forme: P => P.ColliderDesc.roundCuboid(.38, .22, .22, .05), dens: .7, frot: .5, reb: .25, amA: .8, son: 'bois', ton: 2, tenue: Q(0, 0, -Math.PI / 2), debout: 1, motif: 0, motiver(i) { o.motif = i; c.x.clearRect(0, 0, 128, 128); c.x.fillStyle = '#5a2f1c'; c.x.fillRect(0, 0, 128, 128); c.x.globalCompositeOperation = 'destination-in'; const k = toile(128, 128); k.x.drawImage(motifs.canvas, i * 256, 0, 256, 256, 0, 0, 128, 128); const d = k.x.getImageData(0, 0, 128, 128); for (let j = 0; j < d.data.length; j += 4) d.data[j + 3] = d.data[j]; k.x.putImageData(d, 0, 0); c.x.drawImage(k, 0, 0); c.x.globalCompositeOperation = 'source-over'; t.needsUpdate = true; } }; o.motiver(0); return o;
  }
  function paillettes() {
    const g = groupe(), co = laque('#fff', { roughness: .3 }), ve = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: .05, transparent: true, opacity: .28, clearcoat: 1, depthWrite: false }), c = toile(256, 128), x = c.x; for (let i = 0; i < 1500; i++) { x.fillStyle = `hsl(0 0% ${40 + Math.random() * 60}%)`; x.fillRect(Math.random() * 256, Math.random() * 128, 3, 3); } const pa = new THREE.MeshStandardMaterial({ map: texture(c), metalness: .7, roughness: .3 });
    g.add2(tour([[-.42, .001], [-.42, .2], [-.38, .245], [.2, .245], [.26, .2], [.3, .2]]), ve); g.add2(tour([[-.39, .001], [-.39, .19], [-.35, .222], [.1, .222], [.12, .16], [.11, .001]]), pa); g.add2(tour([[.24, .001], [.25, .225], [.36, .23], [.42, .2], [.43, .001]]), co); for (let i = 0; i < 7; i++) { const a = i * 1.047, r = i === 6 ? 0 : .12; g.add2(new THREE.CylinderGeometry(.022, .022, .02, 8).rotateZ(Math.PI / 2), mat('#3a2030'), .425, Math.cos(a) * r, Math.sin(a) * r); }
    return { id: 'paillettes', nom: 'Paillettes', mesh: g, tons: [co, pa], pointe: V(.43), dim: [.88, .5, .5], forme: P => P.ColliderDesc.cylinder(.43, .24).setRotation(Q(0, 0, Math.PI / 2)), dens: .8, frot: .4, reb: .3, amA: .6, son: 'verre', ton: 0, tenue: Q(0, 0, -Math.PI / 2 - .35), debout: 1, vole: .75 };
  }
  function gomme() {
    const c = toile(256, 128), x = c.x; x.fillStyle = '#f2789f'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#fbf2e2'; x.fillRect(0, 0, 118, 128); x.fillStyle = '#3f7fc0'; x.fillRect(112, 0, 12, 128); for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(120,60,60,${Math.random() * .1})`; x.fillRect(Math.random() * 256, Math.random() * 128, 4, 2); }
    const g = groupe(); g.add2(new RoundedBoxGeometry(.95, .32, .52, 5, .1), mat('#fff', { map: texture(c), roughness: .9 }));
    return { id: 'gomme', nom: 'Gomme', mesh: g, tons: [], pointe: V(.4, -.15), dim: [.95, .32, .52], forme: P => P.ColliderDesc.roundCuboid(.395, .08, .18, .08), dens: .9, frot: .95, reb: .35, amA: .4, son: 'mou', ton: 0, tenue: Q(0, .45, 0).multiply(Q(0, 0, .3)).multiply(Q(0, Math.PI, 0)) };
  }
  function eponge() {
    const c = toile(256, 256), x = c.x, b = toile(256, 256), y = b.x; x.fillStyle = '#ffce52'; x.fillRect(0, 0, 256, 256); y.fillStyle = '#fff'; y.fillRect(0, 0, 256, 256); for (let i = 0; i < 330; i++) { const a = Math.random() * 256, d = Math.random() * 256, r = 1.5 + Math.random() ** 3 * 12; for (const [o, k] of [[x, '#c98516'], [y, '#000']]) { o.fillStyle = k; o.globalAlpha = o === x ? .55 : .9; for (const q of [-256, 0, 256]) { o.beginPath(); o.ellipse(a + q, d, r, r * .8, a, 0, 7); o.fill(); } } }
    const g = groupe(), m = mat('#fff', { map: texture(c), bumpMap: texture(b, false), bumpScale: 3, roughness: 1 }); g.add2(new RoundedBoxGeometry(1.05, .4, .72, 6, .14), m);
    return { id: 'eponge', nom: 'Éponge', mesh: g, tons: [], pointe: V(0, -.18), dim: [1.05, .4, .72], forme: P => P.ColliderDesc.roundCuboid(.4, .08, .24, .12), dens: .25, frot: .9, reb: .5, amA: .6, son: 'mou', ton: -5, tenue: Q(0, .35, 0), mou: 1 };
  }
  const L = [crayon(), feutre(), craie(), pinceau(), aquarelle(), brosse(), tampon(), paillettes(), gomme(), eponge()];
  for (const o of L) if (o.dim[0] > 1.1) { const g = new THREE.Group(); o.mesh.scale.setScalar(K); g.add(o.mesh); o.dessin = o.mesh; o.mesh = g; o.pointe.multiplyScalar(K); o.dim = o.dim.map(v => v * K); }
  for (const o of L) o.teinter = c => { for (const m of o.tons) m.color.set(c); };
  return L;
}

/* ── La palette : douze godets, trois tailles gravées, et le bocal d'eau ── */
export function creerPalette(bois, cols) {
  const lig = 12 / cols, P = .74, l = cols * P + .26, h = lig * P + .26 + .62, g = new THREE.Group(), ajoute = (geo, m, x, y, z) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; g.add(k); return k; };
  const pl = ajoute(new RoundedBoxGeometry(l, .2, h, 5, .09), new THREE.MeshPhysicalMaterial({ map: bois.clair, roughness: .5, clearcoat: .35, clearcoatRoughness: .3 }), 0, .1, 0), u = pl.geometry.attributes.uv, o = pl.geometry.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, o.getX(i) / 4.4 + .5, o.getZ(i) / 4.4 + .5);
  const ce = new THREE.MeshPhysicalMaterial({ color: '#fffaf0', roughness: .2, clearcoat: .9, clearcoatRoughness: .08 }), gc = new THREE.LatheGeometry([[.001, .02], [.2, .02], [.25, .06], [.285, .17], [.315, .185], [.335, .15], [.31, .0]].map(([a, b]) => new THREE.Vector2(a, b)), 34), gb = new THREE.SphereGeometry(.27, 30, 14, 0, 6.2832, 0, Math.PI / 2);
  const godets = COULEURS.map(([nom, c], i) => { const x = (i % cols - (cols - 1) / 2) * P, z = (Math.floor(i / cols) - (lig - 1) / 2) * P - .31; ajoute(gc, ce, x, .19, z); const b = ajoute(gb, new THREE.MeshPhysicalMaterial({ color: c, roughness: .22, clearcoat: 1, clearcoatRoughness: .1 }), x, .27, z); b.scale.set(1, .3, 1); b.rotation.y = i; return { i, nom, c, x, z, blob: b, creux: 0 }; });
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(.355, .035, 12, 44).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#ffd879', metalness: .9, roughness: .22, emissive: '#7a4a00', emissiveIntensity: .35 })); anneau.castShadow = true; g.add(anneau);
  const tailles = [.075, .125, .185].map((r, i) => { const x = (i - 1) * .62, z = h / 2 - .36, m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .03, 30), new THREE.MeshStandardMaterial({ color: '#5a2f1c', roughness: .7 })); m.position.set(x, .2, z); m.receiveShadow = true; g.add(m); return { i, x, z, m }; });
  return { g, l, h, godets, tailles, anneau };
}
export function creerBocal() {
  const g = new THREE.Group(), ve = new THREE.MeshPhysicalMaterial({ color: '#eefcff', roughness: .03, transparent: true, opacity: .24, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2 }), eau = new THREE.MeshPhysicalMaterial({ color: '#bfe9f2', roughness: .06, transparent: true, opacity: .74, clearcoat: 1, envMapIntensity: 1.5 });
  const L = (p, m, n = 44) => { const k = new THREE.Mesh(new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), n), m); g.add(k); return k; };
  const f = L([[.001, .02], [.48, .02], [.52, .08], [.52, .62], [.5, .66], [.001, .66]], eau); f.castShadow = true; const v = L([[.001, .0], [.5, .0], [.56, .07], [.56, .8], [.53, .86], [.53, .93], [.57, .95]], ve); v.renderOrder = 3; const b = new THREE.Mesh(new THREE.TorusGeometry(.56, .035, 10, 48).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#f4ffff', roughness: .05, transparent: true, opacity: .55, clearcoat: 1 })); b.position.y = .95; b.renderOrder = 4; g.add(b);
  const onde = new THREE.Mesh(new THREE.TorusGeometry(.2, .016, 8, 40).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#fff', roughness: .1, transparent: true, opacity: 0 })); onde.position.y = .675; g.add(onde);
  const pois = new THREE.Group(), or = laque('#ff8a3c', { roughness: .25 }); { const c = new THREE.Mesh(new THREE.SphereGeometry(.17, 24, 18), or); c.scale.set(1.35, 1, .75); const q = new THREE.Mesh(new THREE.ConeGeometry(.14, .2, 16).rotateZ(Math.PI / 2 * -1), or); q.position.x = -.27; q.scale.z = .35; pois.add(c, q); for (const s of [-1, 1]) { const y = new THREE.Mesh(new THREE.SphereGeometry(.055, 14, 10), laque('#fff')), n = new THREE.Mesh(new THREE.SphereGeometry(.034, 12, 8), laque('#1d1b26')); y.position.set(.13, .05, s * .1); n.position.set(.15, .06, s * .137); pois.add(y, n); } pois.traverse(o => { if (o.isMesh) o.castShadow = true; }); } pois.visible = false; g.add(pois);
  return { g, eau, onde, pois, propre: new THREE.Color('#bfe9f2') };
}
// le taille-crayon, un petit jouet qui sert vraiment
export function creerTaille() {
  const g = new THREE.Group(), m = metal('#e3b75c'), add = (geo, k, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, k); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const f = new THREE.Shape(); f.moveTo(-.32, -.22); f.lineTo(.32, -.17); f.quadraticCurveTo(.26, 0, .32, .17); f.lineTo(-.32, .22); f.quadraticCurveTo(-.24, 0, -.32, -.22); add(new THREE.ExtrudeGeometry(f, { depth: .22, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 3 }).rotateX(-Math.PI / 2).translate(0, -.11, 0), m);
  const l = add(new THREE.BoxGeometry(.5, .03, .22), metal('#eef0f4'), 0, .15, .03); l.rotation.y = .1; add(new THREE.CylinderGeometry(.055, .055, .05, 18), metal('#c9ccd4'), 0, .175, .03); add(new THREE.CylinderGeometry(.1, .1, .02, 24).rotateZ(Math.PI / 2), mat('#3a2412'), .335, 0, 0);
  return { id: 'taille', type: 'jouet', mesh: g, dim: [.7, .3, .46], forme: P => P.ColliderDesc.roundCuboid(.29, .09, .16, .05), dens: 2, frot: .5, reb: .15, amA: .5, son: 'verre', ton: -5 };
}
