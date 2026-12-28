// Les autres pièces de la table : plaques à retourner, petits cubes des chiffres, jetons des secrets, cœur des favoris, mots brûlés dans le bois.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toile, texture, rond } from './cubes-bois.js';
const POLICE = '"Paytone One", "Arial Rounded MT Bold", sans-serif', ENCRE = '#43182a';

export function creerPieces(hetre, tactile) {
  const verni = m => new THREE.MeshPhysicalMaterial({ map: m, roughness: .5, clearcoat: .24, clearcoatRoughness: .22, specularIntensity: .5 });
  const laque = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .34, clearcoat: .7, clearcoatRoughness: .16, ...o });
  const fond = c => { const n = hetre.width, w = n * .42, h = w * c.height / c.width; c.x.drawImage(hetre, Math.random() * (n - w), Math.random() * Math.max(1, n - h), w, h, 0, 0, c.width, c.height); };
  const grain = (x, w, h, f) => { x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = f; x.drawImage(hetre, 0, 0, hetre.width * .4, hetre.width * .4 * h / w, 0, 0, w, h); x.restore(); };
  // Écrit un texte aussi gros que la place le permet, sans dépasser `max`
  function ecrire(x, texte, cx, cy, l, h, max, inter = 1.16) {
    const mots = texte.replace(/ ([!?:;…])/g, '\u00a0$1').split(' '); let t = max, L;
    for (; t > 8; t *= .95) { x.font = `400 ${t}px ${POLICE}`; L = ['']; for (const m of mots) { const e = (L.at(-1) + ' ' + m).trim(); if (L.at(-1) && x.measureText(e).width > l) L.push(m); else L[L.length - 1] = e; } if (L.length * t * inter <= h && L.every(s => x.measureText(s).width <= l)) break; }
    x.textAlign = 'center'; x.textBaseline = 'middle'; L.forEach((s, i) => { const y = cy + (i - (L.length - 1) / 2) * t * inter; x.fillStyle = '#ffffff88'; x.fillText(s, cx + t * .03, y + t * .05); x.fillStyle = ENCRE; x.fillText(s, cx, y); });
  }
  function face(l, p, coul, titre, sous) {
    const c = toile(Math.round((tactile ? 230 : 330) * l), Math.round((tactile ? 230 : 330) * p)), x = c.x, s = c.width / l, W = c.width, H = c.height; fond(c); const m = .075 * s; rond(x, m, m, W - 2 * m, H - 2 * m, .13 * s); x.fillStyle = coul; x.fill(); x.save(); x.clip(); grain(x, W, H, .42); x.restore();
    if (sous) { ecrire(x, titre, W / 2, H * .4, W - .36 * s, H * .5, .5 * s); ecrire(x, sous, W / 2, H * .75, W - .36 * s, H * .24, .21 * s); } else ecrire(x, titre, W / 2, H * .51, W - .34 * s, H - .3 * s, .5 * s); return verni(texture(c));
  }
  function plaque({ titre, sous, dos, coul, l = 2.6, p = 1.6, h = .42, ton = -2 }) {
    const c = toile(64, 32); fond(c); const cote = verni(texture(c)), haut = face(l, p, coul, titre, sous), bas = face(l, p, coul, dos || titre); haut.emissive = new THREE.Color('#fff'); haut.emissiveMap = haut.map; haut.emissiveIntensity = .1;
    const m = new THREE.Mesh(new RoundedBoxGeometry(l, h, p, 5, .09), [cote, cote, haut, bas, cote, cote]); m.castShadow = m.receiveShadow = true;
    return { type: 'plaque', titre: dos ? titre : [titre, sous].filter(Boolean).join(' '), texte: dos, mesh: m, haut, dim: [l, h, p], forme: P => P.ColliderDesc.roundCuboid(l / 2 - .07, h / 2 - .07, p / 2 - .07, .07), dens: .5, frot: .55, reb: .12, son: 'bois', ton };
  }
  const T = .44, gC = new RoundedBoxGeometry(T, T, T, 3, .06), mats = new Map();
  function petitCube(coul) {
    if (!mats.has(coul)) { const c = toile(96, 96), x = c.x; fond(c); rond(x, 9, 9, 78, 78, 14); x.fillStyle = coul; x.fill(); x.save(); x.clip(); grain(x, 96, 96, .5); x.restore(); mats.set(coul, verni(texture(c))); }
    const m = new THREE.Mesh(gC, mats.get(coul)); m.castShadow = m.receiveShadow = true; return { type: 'petit', coul, mesh: m, dim: [T, T, T], forme: P => P.ColliderDesc.roundCuboid(T / 2 - .05, T / 2 - .05, T / 2 - .05, .05), dens: .6, frot: .6, reb: .15, son: 'bois', ton: 9 };
  }
  const R = .43, gJ = new THREE.LatheGeometry([[0, .1], [R - .05, .1], [R - .015, .085], [R, .05], [R, -.05], [R - .015, -.085], [R - .05, -.1], [0, -.1]].map(([a, b]) => new THREE.Vector2(a, b)).reverse(), 40), gJt = new THREE.CircleGeometry(R - .045, 40).rotateX(-Math.PI / 2);
  function jeton(cle, s, eu) {
    const c = toile(192, 192), x = c.x; fond(c); x.beginPath(); x.arc(96, 96, 80, 0, 7); x.fillStyle = eu ? '#ffc24a' : '#e9cfa2'; x.fill(); x.save(); x.clip(); grain(x, 192, 192, .5); x.restore(); x.lineWidth = 6; x.strokeStyle = eu ? '#fff4d8' : '#c79a63'; x.beginPath(); x.arc(96, 96, 72, 0, 7); x.stroke();
    if (eu) { x.fillStyle = '#8a3a16'; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 22 : 50, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(96 + Math.cos(a) * r, 98 + Math.sin(a) * r); } x.fill(); } else { x.font = `400 92px ${POLICE}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#a06a3a'; x.fillText('?', 96, 102); }
    const g = new THREE.Group(), a = new THREE.Mesh(gJ, laque(eu ? '#f0a92c' : '#d9a86c')), b = new THREE.Mesh(gJt, verni(texture(c))); a.castShadow = a.receiveShadow = b.receiveShadow = true; b.position.y = .102; g.add(a, b);
    const pts = []; for (let i = 0; i < 20; i++) for (const y of [-.1, .1]) pts.push(Math.cos(i * .31416) * R, y, Math.sin(i * .31416) * R);
    return { type: 'jeton', cle, titre: eu ? s.nom : s.ou === 'cubes' ? 'Un secret de la table' : 'Un secret du site simple', texte: s.piste, mesh: g, dim: [2 * R, .2, 2 * R], forme: P => P.ColliderDesc.convexHull(new Float32Array(pts)), dens: .8, frot: .4, reb: .2, amA: .5, son: 'bois', ton: 11 };
  }
  const fC = new THREE.Shape(); fC.moveTo(0, -.2); fC.bezierCurveTo(-.34, .02, -.24, .24, -.1, .22); fC.bezierCurveTo(-.03, .21, 0, .15, 0, .11); fC.bezierCurveTo(0, .15, .03, .21, .1, .22); fC.bezierCurveTo(.24, .24, .34, .02, 0, -.2);
  const gCo = new THREE.ExtrudeGeometry(fC, { depth: .05, bevelEnabled: true, bevelSize: .025, bevelThickness: .03, bevelSegments: 4, curveSegments: 14 }).rotateX(-Math.PI / 2), mCo = laque('#ee3f55', { roughness: .25, emissive: '#c01830', emissiveIntensity: .2 });
  const coeur = (l, h, p) => { const m = new THREE.Mesh(gCo, mCo); m.castShadow = true; m.position.set(-l / 2 + .22, h / 2 + .03, -p / 2 + .22); m.rotation.y = .2; return m; };
  function inscription(texte, taille = .42) { // des mots brûlés à même la table
    const m = toile(8, 8).x; m.font = `400 100px ${POLICE}`; const w = m.measureText(texte).width + 30, c = toile(Math.ceil(w), 140), x = c.x; x.font = `400 100px ${POLICE}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffd9a055'; x.fillText(texte, w / 2 + 2, 76); x.fillStyle = '#4a1c0e'; x.fillText(texte, w / 2, 72); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = .16; for (let i = 0; i < 60; i++) x.fillRect(Math.random() * w, Math.random() * 140, 60, 1.5);
    const e = new THREE.Mesh(new THREE.PlaneGeometry(w / 100 * taille, 1.4 * taille).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: texture(c), transparent: true, depthWrite: false, roughness: .8 })); e.receiveShadow = true; e.position.y = .007; e.renderOrder = 1; e.larg = w / 100 * taille; return e;
  }
  return { plaque, petitCube, jeton, coeur, inscription, T };
}
