// La grue de « Badaboum », son crochet et ses sangles ; l'estrade, les planchers à ballons et la guirlande du record.
import { THREE, PI, V, C, rnd, toile, pave, boule, rouleau, tourne, tuyau, anneau, decoupe, Etabli, MAT, mergeGeometries, peint } from './formes.js';
import { SOCLE, PALIER } from './catalogue.js';

const barre = (E, a, b, e, c) => { const A = V(...a), B = V(...b), l = A.distanceTo(B), g = new THREE.BoxGeometry(e, l, e); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize())); A.lerp(B, .5); E.mets(g, c, A.x, A.y, A.z); };
const Z = -1.7, MX = -8.4, ROUGE = '#ff5a4a', BLANC = '#fff6ea';

export function creerGrue(S) {
  // le mât : des morceaux répétés autour de la caméra
  const E = new Etabli(), k = .62; for (const [c, y] of [[ROUGE, 0], [BLANC, 2]]) { for (const x of [-k, k]) for (const z of [-k, k]) barre(E, [x, y, z], [x, y + 2, z], .15, c); for (const [a, b] of [[[-k, -k], [k, -k]], [[k, -k], [k, k]], [[k, k], [-k, k]], [[-k, k], [-k, -k]]]) { barre(E, [a[0], y, a[1]], [b[0], y, b[1]], .1, c); barre(E, [a[0], y, a[1]], [b[0], y + 2, b[1]], .075, c); } }
  const mats = Array.from({ length: 9 }, () => { const g = E.groupe(); g.position.set(MX, 0, Z); S.add(g); return g; });
  // la flèche, la cabine, le contrepoids
  const F = new Etabli(), L0 = MX - 4.4, L1 = 8.6, n = 14, pas = (L1 - MX) / n, B = (x0, x1, i) => { const c = i % 4 < 2 ? ROUGE : BLANC; for (const z of [-.42, .42]) { barre(F, [x0, 0, z], [x1, 0, z], .12, c); barre(F, [x0, 0, z], [(x0 + x1) / 2, .8, 0], .07, c); barre(F, [(x0 + x1) / 2, .8, 0], [x1, 0, z], .07, c); } barre(F, [x0, 0, -.42], [x0, 0, .42], .07, c); barre(F, [(x0 + x1) / 2 - pas / 2, .8, 0], [(x0 + x1) / 2 + pas / 2, .8, 0], .1, c); }; for (let i = 0; i < n; i++) B(MX + i * pas, MX + (i + 1) * pas, i); for (let i = 0; i < 3; i++) B(L0 + i * 1.45, L0 + (i + 1) * 1.45, i);
  for (const x of [-k, k]) for (const z of [-k, k]) barre(F, [MX + x, -.6, z], [MX, 3.1, 0], .13, ROUGE); F.avec('metal'); barre(F, [MX, 3.1, 0], [L1 - 1.5, .85, 0], .05, '#c9cede'); barre(F, [MX, 3.1, 0], [MX + 7, .85, 0], .05, '#c9cede'); barre(F, [MX, 3.1, 0], [L0 + .4, .85, 0], .05, '#c9cede');
  F.avec('laque').mets(pave(1.5, 1.4, 1.5, .2), '#2fb7b2', MX + 1.35, -.95, .5).mets(pave(1.1, .8, .08, .03), '#bfeaff', MX + 1.35, -.82, 1.25).mets(pave(.08, .8, 1.1, .03), '#bfeaff', MX + 2.1, -.82, .5).mets(pave(1.3, 1.5, 1.2, .12), '#5b6cf0', L0 + .5, -.75, 0).mets(boule(.17), '#ffcf3e', MX, 3.2, 0);
  const fleche = F.groupe(); fleche.position.z = Z; S.add(fleche);
  // le chariot, le câble, le crochet
  const c = new Etabli().avec('laque'); c.mets(pave(1, .3, 2.5, .08), '#5b6cf0', 0, -.22, .75); c.avec('metal'); for (const x of [-.32, .32]) for (const z of [-.42, .42]) c.mets(rouleau(.13, .1, .13, 16), '#9aa3b8', x, -.02, z, PI / 2); c.mets(rouleau(.2, .16, .2, 20), '#c9cede', 0, -.38, -Z, PI / 2); const chariot = c.groupe(); chariot.position.z = Z; S.add(chariot);
  const q = new Etabli().avec('laque'); q.mets(pave(.44, .42, .3, .1), ROUGE, 0, .28, 0).mets(pave(.46, .1, .32, .04), BLANC, 0, .28, 0); q.avec('metal').mets(tuyau([[0, .1, 0], [0, -.06, 0], [.16, -.18, 0], [.12, -.36, 0], [-.05, -.4, 0], [-.17, -.28, 0]], .05, 24), '#e3e7f1'); const crochet = q.groupe(); S.add(crochet);
  const mc = new THREE.MeshStandardMaterial({ color: '#4b4763', roughness: .6 }), ms = new THREE.MeshStandardMaterial({ color: '#ffb52e', roughness: .7 }), gc = new THREE.CylinderGeometry(1, 1, 1, 8), lien = m => { const o = new THREE.Mesh(gc, m); o.castShadow = true; S.add(o); return o; }, cable = lien(mc), sangles = [0, 1, 2, 3].map(() => lien(ms)), a = V(), b = V(), H = V(0, 1, 0);
  const tendre = (o, e) => { const l = a.distanceTo(b); o.position.copy(a).add(b).multiplyScalar(.5); o.scale.set(e, l, e); o.quaternion.setFromUnitVectors(H, b.sub(a).normalize()); };
  // les pointillés qui montrent où l'objet va tomber
  const tir = new THREE.Mesh(new THREE.PlaneGeometry(.13, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { l: { value: 1 }, o: { value: 1 }, t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float l,o,t; void main(){ vec2 p=vec2((u.x-.5)*.13,mod(u.y*l+t*.5,.36)-.18); float d=length(vec2(p.x,max(0.,abs(p.y)-.07)))-.05; gl_FragColor=vec4(1.,1.,1.,smoothstep(.012,-.012,d)*o*smoothstep(0.,.12,u.y)); }' })); tir.renderOrder = 5; S.add(tir);
  return {
    noeuds: { mats, fleche, chariot, crochet, cable, sangles, tir },
    // Y : hauteur de la flèche ; (x, y) le point d'accroche, t l'angle ; prise : largeur et hauteur de l'objet tenu
    maj(Y, xc, x, y, t, prise, yCam) {
      fleche.position.y = Y; chariot.position.set(xc, Y, Z); crochet.position.set(x, y, 0); crochet.rotation.z = t; a.set(xc, Y - .4, 0); b.set(x, y + .4, 0); tendre(cable, .035);
      mats.forEach((m, i) => { m.position.y = Math.floor((yCam - 16) / 4) * 4 + i * 4; m.visible = m.position.y >= 0 && m.position.y < Y - .5; if (m.visible) m.scale.y = Math.min(1, (Y - .5 - m.position.y) / 4); });
      sangles.forEach((s, i) => { s.visible = !!prise; if (!prise) return; const c = Math.cos(prise.a), n = Math.sin(prise.a), u = (i % 2 ? 1 : -1) * prise.l, v = prise.bas; a.set(x, y - .3, 0); b.set(prise.x + c * u - n * v, prise.y + n * u + c * v, i < 2 ? .5 : -.5); tendre(s, .028); });
    },
    viser(x, y0, y1, o, T) { tir.visible = o > .01 && y1 > y0 + .1; if (!tir.visible) return; tir.position.set(x, (y0 + y1) / 2, .85); tir.scale.y = y1 - y0; tir.material.uniforms.l.value = y1 - y0; tir.material.uniforms.o.value = o; tir.material.uniforms.t.value = T; },
  };
}

// l'estrade de départ, rayée comme un chantier
export function estrade() {
  const E = new Etabli(), { l, h } = SOCLE; E.mets(pave(l * 2, h - .12, 2.6, .07), '#b8683e', 0, h / 2 - .06, 0); for (let i = 0; i < 9; i++) E.mets(pave(l * 2 / 9 - .03, .12, 2.76, .03), i % 2 ? '#e8a868' : '#f2ba7c', -l + l * 2 / 9 * (i + .5), h - .06, 0);
  E.avec('laque').mets(pave(l * 2 - .06, .28, .06, .02), '#ffffff', 0, .27, 1.31); for (let i = 0; i < 9; i++) E.mets(decoupe([[-.2, -.13], [.08, -.13], [.2, .13], [-.08, .13]], .03, 0), '#ff5a4a', -l + .32 + i * .57, .27, 1.345);
  for (const s of [-1, 1]) { const x = s * (l + .75), z = 1.1; E.mets(pave(.52, .06, .52, .02), '#ff7a3c', x, .03, z).mets(tourne([[.2, .05], [.05, .62], [0, .64]], 28), '#ff7a3c', x, 0, z).mets(tourne([[.147, .25], [.108, .4]], 28), '#ffffff', x * 1, .0, z, 0, 0, 0, [1.06, 1, 1.06]); } return E.groupe();
}

const gb = tourne([[.001, -.52], [.07, -.5], [.03, -.44], ...Array.from({ length: 16 }, (_, i) => { const t = (i + 1) / 16 * PI, y = -Math.cos(t); return [Math.max(.001, .4 * Math.sin(t) ** (y < 0 ? 1.25 : .95)), .14 + y * (y < 0 ? .56 : .38)]; })], 32), TEINTES = ['#ff4f6d', '#ffc62e', '#2fa8ff', '#5fd68a', '#a274ff', '#ff8a3c', '#ff7fb5'];
let matB; const ficelle = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .8 });
// un plancher porté par deux bouquets de ballons ; n : 0 les toits, 1 les nuages, 2 et plus les étoiles
export function plancher(n) {
  matB ||= TEINTES.map(c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .22, clearcoat: 1, clearcoatRoughness: .08, transparent: true, opacity: .93 })); const E = new Etabli(), { l, h } = PALIER, g = new THREE.Group();
  if (n === 0) { for (let i = 0; i < 10; i++) E.mets(pave(l * .2 - .03, .16, 2.5, .03), i % 2 ? '#e0733f' : '#ee8650', -l + l * .2 * (i + .5), h - .08, 0); E.mets(pave(l * 2, .2, 2.4, .05), '#fff0dc', 0, .1, 0); for (let i = 0; i < 7; i++) { const x = -2.25 + i * .75; E.mets(boule(.17, .15, .15, 14), '#46b054', x, .16, 1.28).mets(boule(.09, .09, .09, 12), ['#ff4f7b', '#ffffff', '#ffc62e'][i % 3], x + .05, .25, 1.36).mets(boule(.08, .08, .08, 12), ['#ff8747', '#ff4f7b', '#ffffff'][i % 3], x - .1, .22, 1.38); } }
  else if (n === 1) { E.mets(pave(l * 2, h, 2.4, .17), '#ffffff', 0, h / 2, 0); for (let i = 0; i < 26; i++) { const t = i / 26 * 2 * PI, r = rnd(.26, .42); E.mets(boule(r, r * .8, r, 16), '#fff3f7', Math.cos(t) * (l - .1), h - r * .8 - .03, Math.sin(t) * 1.1); } }
  else { E.avec('laque').mets(pave(l * 2, .2, 2.4, .1), '#eceaff', 0, h - .1, 0).mets(tourne([[.001, -.3], [.6, -.26], [1, .1], [.9, .2]], 56), '#8f86ff', 0, 0, 0, 0, 0, 0, [l, 1, 1.2]); for (let i = 0; i < 18; i++) { const t = i / 18 * 2 * PI; E.mets(boule(.1, .1, .1, 12), TEINTES[i % 7], Math.cos(t) * l * .99, .1, Math.sin(t) * 1.2); } }
  g.add(E.groupe()); const ballons = []; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const o = new THREE.Group(), b = new THREE.Mesh(gb, matB[(i + (s > 0 ? 3 : 0)) % 7]); b.castShadow = true; b.renderOrder = 2; const X = s * (l + .55 + Math.cos(i * 2.4) * .5), Y = 1.75 + (i % 4) * .42, zz = -.9 + Math.sin(i * 2.4) * .55; o.position.set(X, Y, zz); o.add(b); const ax = s * (l - .1), A = V(ax - X, h - .1 - Y, -.9 - zz), len = A.length(), f = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, len - .45, 5), ficelle); f.position.copy(A).multiplyScalar(.5 + .22 / len); f.quaternion.setFromUnitVectors(V(0, 1, 0), A.clone().normalize()); o.add(f); o.a = rnd(0, 6); o.teinte = TEINTES[(i + (s > 0 ? 3 : 0)) % 7]; g.add(o); ballons.push(o); }
  return { g, ballons };
}

// la guirlande tendue à la hauteur du record
export function guirlande(texte) {
  const E = new Etabli(), P = Array.from({ length: 25 }, (_, i) => { const x = -10 + i * 20 / 24, u = Math.abs(((x + 10) % 5) / 5 - .5) * 2; return [x, -.3 * (1 - u * u), 0]; }); E.mets(tuyau(P, .025, 96), '#ffffff'); for (let i = 1; i < 40; i++) { const x = -10 + i * .5, u = Math.abs(((x + 10) % 5) / 5 - .5) * 2; if (Math.abs(x) > .4) E.mets(decoupe([[-.17, 0], [.17, 0], [0, -.36]], .03, 0), TEINTES[i % 7], x, -.3 * (1 - u * u), 0); }
  const g = E.groupe(false), t = toile(512, 128, (c, w, h) => { c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(6, 10, w - 12, h - 20, 50); c.fill(); c.fillStyle = '#3b2350'; c.font = '800 62px Grandstander, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texte, w / 2, h / 2 + 6); }), m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .6), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(3.35, .05, .06); g.add(m); return g;
}
