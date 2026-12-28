// Les blocs, les lettres et les jouets : leur dessin et la forme que leur donne la physique.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toile, texture, rond } from './cubes-bois.js';

export const BL = 1.9, BH = .64, BP = 1.5; // un bloc : largeur, épaisseur, profondeur
const POLICE = '"Paytone One", "Arial Rounded MT Bold", sans-serif', V = (x, y, z) => new THREE.Vector3(x, y, z);
const ombree = m => { m.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return m; };
const laque = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, shadowSide: THREE.DoubleSide, roughness: .34, clearcoat: .7, clearcoatRoughness: .16, ...o });

export function creerObjets(R, hetre, tactile) {
  const tw = tactile ? 640 : 900;
  const fond = (c, k = 1) => { const n = hetre.width, w = Math.min(n, n * .42 * k), h = w * c.height / c.width; c.x.drawImage(hetre, Math.random() * (n - w), Math.random() * Math.max(1, n - h), w, h, 0, 0, c.width, c.height); };
  const grain = (x, w, h, f) => { x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = f; x.drawImage(hetre, 0, 0, hetre.width * .4, hetre.height * .4 * h / w, 0, 0, w, h); x.restore(); };
  const grave = (x, t, a, b, taille, encre, max = 1e9) => { x.font = `400 ${taille}px ${POLICE}`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff3d6'; x.fillText(t, a + taille * .035, b + taille * .055, max); x.fillStyle = encre; x.fillText(t, a, b, max); };

  // Dessus d'un bloc : cadre peint, image vernie, nom gravé
  const franc = c => { const h = {}; new THREE.Color(c).getHSL(h, THREE.SRGBColorSpace); return '#' + new THREE.Color().setHSL(h.h, Math.min(1, h.s * 1.15 + .12), h.l * .9, THREE.SRGBColorSpace).getHexString(); }; // les couleurs des cartes, en peinture franche
  function dessus(p, img, c) {
    const x = c.x, s = c.width / BL, k = v => v * s; fond(c);
    rond(x, k(.075), k(.075), k(BL - .15), k(BP - .15), k(.14)); x.fillStyle = franc(p.couleur); x.fill();
    rond(x, k(.075), k(.075), k(BL - .15), k(BP - .15), k(.14)); x.save(); x.clip(); grain(x, c.width, c.height, .5); x.restore();
    const a = k(.145), b = k(.145), w = k(BL - .29), h = k(.93); x.save(); rond(x, a, b, w, h, k(.085)); x.clip();
    if (img) { const e = Math.max(w / img.width, h / img.height), iw = img.width * e, ih = img.height * e; x.drawImage(img, a + (w - iw) / 2, b + (h - ih) * .55, iw, ih); } else { x.fillStyle = '#fff4df'; x.fillRect(a, b, w, h); }
    x.lineWidth = k(.035); x.strokeStyle = '#3a120a55'; x.filter = `blur(${k(.012)}px)`; rond(x, a, b, w, h, k(.085)); x.stroke(); x.filter = 'none'; x.restore();
    x.lineWidth = k(.022); x.strokeStyle = '#fff6e2'; rond(x, a - k(.004), b - k(.004), w + k(.008), h + k(.008), k(.088)); x.stroke();
    x.font = `400 ${k(.27)}px ${POLICE}`; x.textAlign = 'center'; x.fillStyle = '#ffffff88'; x.fillText(p.titre, k(BL / 2) , k(1.337), k(1.6)); x.fillStyle = '#43182a'; x.fillText(p.titre, k(BL / 2), k(1.327), k(1.6));
  }
  function dessous(p) {
    const c = toile(512, 512 * BP / BL), x = c.x, s = c.width / BL, k = v => v * s; fond(c); rond(x, k(.08), k(.08), k(BL - .16), k(BP - .16), k(.14)); x.fillStyle = franc(p.couleur); x.fill(); x.save(); x.clip(); grain(x, c.width, c.height, .5); x.restore();
    let t = k(.185), L; const mots = (p.texte || p.titre).replace(/ ([!?:;…])/g, '\u00a0$1').split(' ');
    do { x.font = `400 ${t}px ${POLICE}`; L = ['']; for (const m of mots) { const e = (L.at(-1) + ' ' + m).trim(); if (x.measureText(e).width > k(1.5)) L.push(m); else L[L.length - 1] = e; } t *= .94; } while (L.length * t * 1.3 > k(1.15));
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#43182a'; L.forEach((l, i) => x.fillText(l, k(BL / 2), k(BP / 2) + (i - (L.length - 1) / 2) * t * 1.32)); return texture(c);
  }
  const gB = new RoundedBoxGeometry(BL, BH, BP, tactile ? 4 : 6, .1), chant = p => { const c = toile(256, 96), x = c.x; fond(c, .6); x.fillStyle = franc(p.couleur); x.fillRect(0, 34, 256, 30); x.save(); x.beginPath(); x.rect(0, 34, 256, 30); x.clip(); grain(x, 256, 96, .6); x.restore(); return texture(c); };
  const verni = m => new THREE.MeshPhysicalMaterial({ map: m, roughness: .5, clearcoat: .24, clearcoatRoughness: .22, specularIntensity: .5 });
  const attente = []; let occupe = false; // une image imprimée par affichage : l'arrivée reste fluide
  function imprimer(f) { attente.push(f); if (occupe) return; occupe = true; const suite = () => { attente.shift()?.(); if (attente.length) setTimeout(suite, 24); else occupe = false; }; setTimeout(suite, 24); }
  function etoile() { // l'étoile du jeu du moment, vissée dans un coin du bloc
    const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .115 : .215, a = Math.PI / 2 + i * Math.PI / 5; f[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } f.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: .05, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 4 }).rotateX(-Math.PI / 2), laque('#ffbf2e', { roughness: .28, emissive: '#ff9a1a', emissiveIntensity: .18 })); m.castShadow = true; m.position.set(BL / 2 - .2, BH / 2 + .03, -BP / 2 + .2); m.rotation.y = .25; return m;
  }
  function bloc(p) {
    const c = toile(tw, Math.round(tw * BP / BL)); dessus(p, null, c); const t = texture(c), cote = verni(chant(p)), haut = verni(t), bas = verni(dessous(p));
    haut.emissive = new THREE.Color('#fff'); haut.emissiveMap = t; haut.emissiveIntensity = .1;
    const m = new THREE.Mesh(gB, [cote, cote, haut, bas, cote, cote]); m.castShadow = m.receiveShadow = true;
    const img = new Image(), pose = () => { dessus(p, img, c); t.needsUpdate = true; m.userData.pret = true; }; img.onload = () => (img.decode?.() ?? Promise.resolve()).catch(() => { }).then(() => imprimer(pose));
    const essais = ['cubes', 'mini'].map(d => p.image.replace(/\/img\/([\w-]+)\.jpg$/, `/img/${d}/$1.webp`)).concat(p.image); // l'image dessinée pour le cube, sinon la miniature, sinon la vignette
    const suivant = () => { const u = essais.shift(); if (u) img.src = u; }; img.onerror = suivant; suivant();
    return { type: 'bloc', p, mesh: m, haut, dim: [BL, BH, BP], forme: P => P.ColliderDesc.roundCuboid(BL / 2 - .08, BH / 2 - .08, BP / 2 - .08, .08), dens: .55, frot: .55, reb: .12, son: 'bois', ton: 0 };
  }

  function lettre(ch, coul, note, t = .95) {
    const c = toile(256, 256), x = c.x; fond(c, .5); x.lineWidth = 19; x.strokeStyle = coul; rond(x, 27, 27, 202, 202, 30); x.stroke(); x.font = `400 ${ch === 'É' ? 158 : 178}px ${POLICE}`; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.fillStyle = '#fff6df'; x.fillText(ch, 131, ch === 'É' ? 203 : 196); x.fillStyle = coul; x.fillText(ch, 128, ch === 'É' ? 199 : 192); x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = .3; x.drawImage(hetre, 0, 0, 200, 200, 0, 0, 256, 256); x.restore();
    const m = new THREE.Mesh(new RoundedBoxGeometry(t, t, t, 5, t * .11), verni(texture(c))); m.castShadow = m.receiveShadow = true;
    return { type: 'lettre', ch, note, coul, mesh: m, dim: [t, t, t], t, e: 1, forme(P) { const d = t * this.e, c = d * .08, k = d / 2 - c; return P.ColliderDesc.roundCuboid(k, k, k, c); }, dens: .5, frot: .55, reb: .16, son: 'bois', ton: 5 };
  }

  function de() {
    const t = .74, pts = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
    const face = n => { const c = toile(128, 128), x = c.x; x.fillStyle = '#e2503c'; x.fillRect(0, 0, 128, 128); for (const [a, b] of pts[n]) { x.fillStyle = '#8f2418'; x.beginPath(); x.arc(64 + a * 31, 63 + b * 31, n === 1 ? 19 : 14, 0, 7); x.fill(); x.fillStyle = '#fff8ea'; x.beginPath(); x.arc(64 + a * 31, 65 + b * 31, n === 1 ? 17 : 12.5, 0, 7); x.fill(); } return laque('#fff', { map: texture(c) }); };
    const m = new THREE.Mesh(new RoundedBoxGeometry(t, t, t, 6, .13), [2, 5, 6, 1, 3, 4].map(face)); m.castShadow = m.receiveShadow = true;
    return { type: 'de', mesh: m, dim: [t, t, t], forme: P => P.ColliderDesc.roundCuboid(t / 2 - .12, t / 2 - .12, t / 2 - .12, .12), dens: .7, frot: .4, reb: .35, son: 'bois', ton: 9 };
  }

  function bille(a, b, r = .25) {
    const c = toile(512, 256), x = c.x, g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, a); g.addColorStop(1, new THREE.Color(a).multiplyScalar(.45).getStyle()); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 3; i++) for (const [co, l] of [['#ffffffcc', 34], [b, 22]]) { x.strokeStyle = co; x.lineWidth = l; x.beginPath(); for (let y = -10; y <= 266; y += 8) x.lineTo((i / 3 + y / 256 * .55) * 512 % 1024 - 60 + Math.sin(y / 30 + i) * 16, y); x.stroke(); }
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), new THREE.MeshPhysicalMaterial({ map: texture(c), roughness: .06, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.7, emissive: a, emissiveIntensity: .12 })); m.castShadow = true; m.receiveShadow = true;
    return { type: 'bille', mesh: m, r, coul: a, dim: [2 * r, 2 * r, 2 * r], forme: P => P.ColliderDesc.ball(r), dens: 2.2, frot: .5, reb: .55, amA: .45, son: 'verre', ton: r > .3 ? -4 : 0 };
  }

  function crayon(coul) {
    const g = new THREE.Group(), r = .135, L = 2.1, cyl = (a, b, h, x, mat, n = 6) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, n, 1).rotateZ(-Math.PI / 2).rotateX(n === 6 ? Math.PI / 6 : 0), mat); m.position.x = x; g.add(m); return m; };
    const nat = new THREE.MeshStandardMaterial({ color: '#f3cf9a', roughness: .7, flatShading: true });
    cyl(r, r, L, -.12, laque(coul, { flatShading: true })); cyl(.05, r, .3, L / 2 + .03, nat); cyl(.004, .052, .13, L / 2 + .245, laque(coul, { roughness: .6, clearcoat: 0 }), 14);
    cyl(r * 1.04, r * 1.04, .16, -L / 2 - .2, new THREE.MeshStandardMaterial({ color: '#e9dcc0', metalness: .95, roughness: .28 }), 22); cyl(r * .93, r * .97, .2, -L / 2 - .37, new THREE.MeshStandardMaterial({ color: '#f58fa8', roughness: .8 }), 22);
    const pts = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, y = Math.cos(a) * r, z = Math.sin(a) * r; pts.push(-L / 2 - .46, y, z, L / 2 - .12, y, z); } pts.push(L / 2 + .31, 0, 0);
    return { type: 'crayon', coul, mesh: ombree(g), pointe: V(L / 2 + .31, 0, 0), dim: [2.85, 2 * r, 2 * r], forme: P => P.ColliderDesc.convexHull(new Float32Array(pts)), dens: .7, frot: .45, reb: .15, amA: .5, son: 'bois', ton: 12 };
  }

  function gomme() {
    const c = toile(256, 128), x = c.x; x.fillStyle = '#f58fb0'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#5b7fd6'; x.fillRect(150, 0, 106, 128); x.fillStyle = '#fff'; x.fillRect(142, 0, 9, 128);
    const m = new THREE.Mesh(new RoundedBoxGeometry(.95, .32, .5, 5, .09), new THREE.MeshStandardMaterial({ map: texture(c), roughness: .85 })); m.castShadow = m.receiveShadow = true;
    return { type: 'gomme', mesh: m, dim: [.95, .32, .5], forme: P => P.ColliderDesc.roundCuboid(.395, .08, .17, .08), dens: .9, frot: .95, reb: .3, son: 'mou', ton: 0 };
  }

  function toupie() {
    const pr = [[.004, -.42], [.05, -.36], [.12, -.27], [.34, -.1], [.43, .03], [.42, .1], [.34, .17], [.15, .23], [.075, .27], [.062, .33], [.062, .55], [.085, .59], [.075, .65], [.004, .67]], pts = pr.map(([a, b]) => new THREE.Vector2(a, b));
    const c = toile(8, 256), x = c.x, B = [[0, '#ffc24a'], [.12, '#e2503c'], [.3, '#fff4df'], [.38, '#2f8f98'], [.52, '#fff4df'], [.58, '#e87a9b'], [.68, '#e2503c'], [.8, '#ffc24a']]; B.forEach(([v, co], i) => { x.fillStyle = co; const e = B[i + 1]?.[0] ?? 1; x.fillRect(0, 256 * (1 - e), 8, 256 * (e - v) + 1); });
    const m = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(48), 48), laque('#fff', { map: texture(c), side: THREE.DoubleSide })), g = new THREE.Group(); g.add(m);
    for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.042, 14, 10), laque(i % 2 ? '#fff4df' : '#ffc24a')); d.position.set(Math.cos(i * 1.047) * .27, .185, Math.sin(i * 1.047) * .27); d.scale.y = .5; g.add(d); }
    const h = []; for (const [a, b] of pr) for (let i = 0; i < 12; i++) h.push(Math.cos(i * .5236) * a, b, Math.sin(i * .5236) * a);
    return { type: 'toupie', mesh: ombree(g), dim: [.86, 1.1, .86], forme: P => P.ColliderDesc.convexHull(new Float32Array(h)), dens: .7, frot: .35, reb: .2, amA: .5, son: 'bois', ton: 7 };
  }

  // L'escargot à roulettes : la coquille tourne quand il roule, ses yeux sont montés sur ressorts
  function escargot() {
    const g = new THREE.Group(), add = (geo, mat, x = 0, y = 0, z = 0, par = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); par.add(m); return m; }, peau = laque('#ffb489', { roughness: .4 }), bas = -.42;
    const socle = add(new RoundedBoxGeometry(1.75, .16, .8, 5, .075), laque('#2f8f98'), 0, bas + .2, 0), roues = [];
    for (const x of [-.55, .55]) for (const z of [-.43, .43]) { const r = add(new THREE.CylinderGeometry(.19, .19, .13, 26).rotateX(Math.PI / 2), laque('#e2503c'), x, bas + .19, z); add(new THREE.SphereGeometry(.07, 14, 10), laque('#ffd27a'), 0, 0, z > 0 ? .06 : -.06, r); for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(.05, .24, .135), laque('#ffd9b8'), 0, 0, 0, r).rotation.z = i * Math.PI / 4; roues.push(r); }
    const corps = add(new THREE.CapsuleGeometry(.3, 1.0, 10, 24).rotateZ(Math.PI / 2), peau, -.08, bas + .44, 0); corps.scale.set(1.08, .78, .95); add(new THREE.ConeGeometry(.17, .5, 20).rotateZ(Math.PI / 2), peau, -.9, bas + .4, 0).scale.y = .8;
    const tete = new THREE.Group(); tete.position.set(.66, bas + .62, 0); g.add(tete); add(new THREE.SphereGeometry(.36, 32, 24), peau, 0, 0, 0, tete);
    for (const z of [-.24, .24]) { const j = add(new THREE.SphereGeometry(.085, 16, 12), laque('#ff7f8f', { roughness: .7, clearcoat: 0 }), .2, .16, z, tete); j.scale.set(1, .5, 1); }
    const bou = add(new THREE.TorusGeometry(.11, .02, 8, 20, Math.PI), new THREE.MeshStandardMaterial({ color: '#7a2a2a', roughness: .5 }), .27, .2, 0, tete); bou.rotation.set(-Math.PI / 2 + .9, 0, -Math.PI / 2, 'YXZ'); bou.rotation.order = 'YXZ'; bou.rotation.set(-1.0, Math.PI / 2, Math.PI);
    const yeux = []; for (const z of [-.19, .19]) {
      const o = new THREE.Group(); o.position.set(-.03, .24, z); tete.add(o); add(new THREE.CylinderGeometry(.052, .07, .3, 14), peau, 0, .13, 0, o);
      const b = new THREE.Group(); b.position.y = .36; o.add(b); add(new THREE.SphereGeometry(.185, 28, 22), laque('#fffdf6', { roughness: .15 }), 0, 0, 0, b);
      const ir = new THREE.Group(); b.add(ir); const pu = add(new THREE.SphereGeometry(.134, 24, 18), laque('#2a1420', { roughness: .08, clearcoat: 1 }), 0, 0, .098, ir); pu.scale.z = .75; add(new THREE.SphereGeometry(.036, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff' }), -.04, .05, .176, ir); add(new THREE.SphereGeometry(.018, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' }), .045, -.035, .175, ir);
      const pau = add(new THREE.SphereGeometry(.197, 24, 14, 0, 6.3, 0, Math.PI / 2), peau, 0, 0, 0, b); yeux.push({ o, ir, pau, vx: 0, vz: 0, x: 0, z: 0 });
    }
    const c = toile(512, 512), x = c.x; x.fillStyle = '#e8648c'; x.fillRect(0, 0, 512, 512); x.lineCap = 'round'; for (const [co, l, d] of [['#fff1dc', 46, 0], ['#8a4fc0', 24, .55]]) { x.strokeStyle = co; x.lineWidth = l; x.beginPath(); for (let a = 0; a < 19; a += .08) { const r = 6 + a * 13.6; x.lineTo(256 + Math.cos(a + d * 5) * r, 256 + Math.sin(a + d * 5) * r); } x.stroke(); }
    const gs = new THREE.SphereGeometry(.56, 44, 26, 0, 6.2832, 0, Math.PI * .56), ps = gs.attributes.position, uv = gs.attributes.uv; for (let i = 0; i < ps.count; i++) { const X = ps.getX(i), Z = ps.getZ(i), Y = ps.getY(i), r = Math.acos(Math.max(-1, Math.min(1, Y / .56))) / (Math.PI * .56) * .49, a = Math.atan2(Z, X); uv.setXY(i, .5 + Math.cos(a) * r, .5 + Math.sin(a) * r); }
    const coq = add(gs, laque('#fff', { map: texture(c), roughness: .22 }), -.24, bas + .5, 0); coq.scale.y = .92; add(new THREE.SphereGeometry(.075, 16, 12), laque('#ffd27a'), 0, .56, 0, coq);
    return { type: 'escargot', mesh: ombree(g), coq, roues, yeux, tete, dim: [1.9, .84, 1.0], forme: P => P.ColliderDesc.roundCuboid(.82, .34, .42, .08), dens: .9, frot: .25, reb: .1, amA: 1.2, son: 'bois', ton: -3 };
  }
  return { etoile, bloc, lettre, de, bille, crayon, gomme, toupie, escargot };
}
