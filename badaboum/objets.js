// Les objets de « Badaboum », modelés à la main. Le pied est en y = 0 ; les mesures suivent les « formes » de catalogue.js.
import { THREE, PI, rnd, V, C, graine, toile, pave, boule, rouleau, tourne, tuyau, anneau, decoupe, Etabli, MAT } from './formes.js';

const noir = '#1d1a2b', creme = '#fff4e2', or = '#f4b63f', bois = '#a8623a';
const blancOeil = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .15, clearcoat: 1 }), pupille = new THREE.MeshPhysicalMaterial({ color: noir, roughness: .12, clearcoat: 1 }), eclat = new THREE.MeshBasicMaterial({ color: '#ffffff' }), GB = boule(1, 1, 1, 20);
const maille = (m, x, y, z, sx, sy = sx, sz = sx) => { const o = new THREE.Mesh(GB, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o; };
// deux yeux tournés vers +z, à poser sur une tête ; ils clignent et s'écarquillent
function regard(o, tete, e, y, z, r) { const l = []; for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * e, y, z); const p = new THREE.Group(); p.add(maille(pupille, 0, 0, r * .42, r * .7, r * .78, r * .66), maille(eclat, r * .2, r * .26, r * .98, r * .2)); g.add(maille(blancOeil, 0, 0, 0, r, r * 1.12, r * .7), p); tete.add(g); l.push({ g, p }); } o.yeux = l; }
const tete = (o, E, x, y, z, ry) => { const g = E.groupe(); g.position.set(x, y, z); g.rotation.y = ry; o.g.add(g); o.tete = g; o.ry = ry; return g; };
const mou = (o, E, x, y, z) => { const g = E.groupe(); g.position.set(x, y, z); o.g.add(g); (o.mous ||= []).push(g); return g; }; // partie souple : elle s'écrase sous l'objet suivant
const fini = (o, E) => { o.g.add(E.groupe()); return o; };
const pattes = (E, xs, z, h, r, c, sabot) => { for (const x of xs) for (const s of [-1, 1]) { E.mets(rouleau(r * .92, h, r, 24), c, x, h / 2 + .06, s * z); E.mets(rouleau(r * 1.04, .16, r * 1.1, 24), sabot, x, .08, s * z); } };

const F = {
  canape(o) {
    const E = new Etabli(), c = '#e63e6d', d = '#ff6d8f'; for (const x of [-1.23, 1.23]) for (const z of [-.55, .55]) E.mets(rouleau(.11, .26, .07, 16), bois, x, .13, z);
    E.mets(pave(2.7, .34, 1.4, .08), c, 0, .36, 0); for (const s of [-1, 1]) { E.mets(pave(.42, 1.05, 1.5, .19), c, s * 1.29, .725, 0); E.mets(boule(.12, .12, .03), d, s * 1.29, 1.02, .745); E.mets(pave(1.06, .32, 1.06, .13), d, s * .54, .62, .16); }
    E.mets(pave(2.4, .98, .42, .18), c, 0, .76, -.52); for (const x of [-.8, -.27, .27, .8]) E.mets(boule(.045, .045, .03, 12), or, x, 1, -.3);
    E.mets(pave(.5, .5, .2, .1), '#27c3c0', -.72, .98, -.12, -.3, .25, .12).mets(pave(.44, .44, .2, .1), '#ffc93c', .76, .96, -.1, -.3, -.2, -.2); return fini(o, E);
  },
  piano(o) {
    const E = new Etabli().avec('laque'), c = '#2c3aa0', f = '#1f2a78'; E.mets(pave(2.24, 1.6, .76, .05), c, 0, .84, -.3).mets(pave(2.4, .14, .92, .05), f, 0, 1.68, -.3).mets(pave(2.24, .12, .86, .04), f, 0, .06, -.2).mets(pave(2.24, .15, .72, .05), c, 0, .72, .3);
    for (const s of [-1, 1]) E.mets(pave(.2, .3, .7, .06), c, s * 1.02, .9, .3).mets(rouleau(.08, .66, .06, 20), c, s * 1, .33, .54).mets(boule(.1), c, s * 1, .62, .54);
    E.mets(pave(1.84, .05, .42, .015), '#fffdf6', 0, .82, .4); for (let i = 1; i < 14; i++) { E.mets(pave(.008, .02, .42, .003), '#8d8aa0', -.92 + i * 1.84 / 14, .842, .402); if (![3, 7, 10].includes(i)) E.mets(pave(.07, .07, .25, .015), noir, -.92 + i * 1.84 / 14, .87, .32); }
    E.mets(pave(1.7, .5, .04, .015), f, 0, 1.28, .09); E.avec('metal'); for (const x of [-.12, .06, .24]) E.mets(pave(.08, .04, .22, .015), or, x - .06, .13, .28); E.mets(pave(1.72, .03, .05, .01), or, 0, 1.55, .1).mets(pave(1.72, .03, .05, .01), or, 0, 1.01, .1);
    E.avec('mat'); for (const s of [-1, 1]) { E.mets(pave(.4, .48, .02, .008), creme, s * .21, 1.27, .15, -.12, s * .1); for (let k = 0; k < 4; k++) E.mets(pave(.3, .012, .01, .003), '#a7a2b8', s * .21, 1.12 + k * .1, .172 - k * .012); } return fini(o, E);
  },
  vache(o) {
    const E = new Etabli(), t = '#5b3426';
    pattes(E, [-.77, .63], .4, .78, .17, '#fffaf0', t); E.avec('vache').mets(pave(2.12, 1.02, 1.3, .36, 1, 7), '#fffaf0', -.06, 1.19, 0).avec('mat'); E.mets(boule(.27, .19, .26), '#ff9fb0', -.35, .68, .1); for (const s of [-1, 1]) E.mets(rouleau(.04, .12, .03, 10), '#ff8aa0', -.35 + s * .1, .52, .28);
    E.mets(tuyau([[-1.05, 1.5, 0], [-1.22, 1.3, .1], [-1.2, .95, .16]], .035), '#fffaf0').mets(boule(.09, .15, .09), t, -1.2, .86, .17);
    const H = new Etabli(); H.mets(pave(.62, .62, .56, .22, 6), '#fffaf0', 0, 0, 0, 0, 0, 0, 1, (x, y) => x > .1 && y > -.12 ? t : 0).mets(pave(.6, .3, .32, .14), '#ffb3bf', 0, -.19, .24); for (const s of [-1, 1]) H.mets(boule(.045, .06, .03, 12), '#c9596f', s * .13, -.13, .4).mets(boule(.17, .09, .06), s > 0 ? t : '#fffaf0', s * .4, .12, -.02, 0, 0, -s * .3).mets(tourne([[0, .16], [.03, .12], [.06, 0]], 14), '#f1d9a8', s * .17, .27, 0, 0, 0, -s * .5);
    H.mets(tuyau([[-.12, -.25, .39], [0, -.29, .41], [.12, -.25, .39]], .014, 10), '#a33f57').mets(rouleau(.33, .07, .33, 28), '#2f7de0', 0, -.33, -.02); H.avec('metal').mets(tourne([[0, .1], [.05, .09], [.08, -.04], [.1, -.07], [0, -.07]], 20), or, 0, -.44, .3);
    regard(o, tete(o, H, 1.28, 1.34, .24, .42), .16, .1, .25, .095); return fini(o, E);
  },
  gateau(o) {
    const E = new Etabli().avec('laque'), R = graine(7); E.mets(tourne([[0, 0], [.7, 0], [1.1, .05], [1.14, .1], [0, .1]], 48), '#ffffff'); let y = .08;
    for (const [r, h, c, g] of [[1.04, .58, '#ff8fb8', '#fff4e6'], [.75, .5, '#fff1d6', '#6fd8c4'], [.49, .46, '#ff8fb8', '#7a3f2a']]) {
      E.avec('mat').mets(tourne([[0, 0], [r - .04, 0], [r, .05], [r, h - .08], [r - .06, h], [0, h]], 56), c, 0, y, 0); for (let k = 0; k < 2; k++) E.mets(anneau(r + .004, .018, 56), g, 0, y + .12 + k * .1, 0, PI / 2);
      E.avec('laque').mets(tourne([[0, .02], [r - .03, .02], [r + .035, -.03], [r + .04, -.09], [r, -.12]], 56), g, 0, y + h, 0); for (let i = 0, n = Math.round(r * 20); i < n; i++) { const a = i / n * 2 * PI, l = .05 + R() * .2; E.mets(new THREE.CapsuleGeometry(.055, l, 5, 10), g, Math.sin(a) * (r + .005), y + h - .1 - l / 2, Math.cos(a) * (r + .005)); } y += h;
      if (r > .6) for (let i = 0, n = r > .9 ? 12 : 9; i < n; i++) { const a = (i + .5) / n * 2 * PI, q = r - .13; E.mets(boule(.1, .1, .1, 16), '#f0263f', Math.sin(a) * q, y + .09, Math.cos(a) * q).mets(boule(.1, .05, .1, 12), '#fffaf4', Math.sin(a) * q, y + .02, Math.cos(a) * q); }
    }
    const B = new Etabli(); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + .3; B.mets(rouleau(.03, .28, .03, 12), ['#36b3ff', '#ffd24a', '#b57bff', '#5fdc8a', '#ff7a4a'][i], Math.sin(a) * .28, .14, Math.cos(a) * .28).mets(boule(.03, .06, .03, 10), '#fff0a0', Math.sin(a) * .28, .35, Math.cos(a) * .28); } mou(o, B, 0, y, 0); return fini(o, E);
  },
  baignoire(o) {
    const E = new Etabli().avec('double'), pr = [[.02, .24], [.7, .24], [.92, .32], [1.06, .6], [1.24, .98], [1.36, 1.1], [1.4, 1.15], [1.38, 1.2], [1.3, 1.2], [1.2, 1.12], [1.1, 1.0]]; E.mets(tourne(pr, 56), '#1fb9c4', 0, 0, 0, 0, 0, 0, [1, 1, .56], (x, y) => y > 1.06 ? '#ffffff' : 0);
    E.avec('metal'); for (const s of [-1, 1]) for (const z of [-.3, .3]) E.mets(boule(.14, .11, .12), or, s * .75, .11, z).mets(rouleau(.12, .22, .06, 14), or, s * .74, .23, z); E.mets(tuyau([[-1.16, 1.12, -.1], [-1.16, 1.2, -.1], [-1.1, 1.2, 0]], .03, 8), or);
    E.avec('mat'); const R = graine(11); for (let i = 0; i < 70; i++) { const a = R() * 7, q = Math.sqrt(R()), r = .1 + R() * .1; E.mets(boule(r, r, r, 12), i % 5 ? '#ffffff' : '#d9f3ff', Math.cos(a) * q * 1.12, 1.19 - r, Math.sin(a) * q * .58); } for (let i = 0; i < 9; i++) E.mets(boule(.07 + R() * .06, undefined, undefined, 12), '#ffffff', -.6 + R() * .9, 1.0 - R() * .3 * (i % 3), .66 - i % 3 * .03);
    const D = new Etabli().avec('laque'); D.mets(boule(.24, .17, .2), '#ffd21f', 0, .06, 0).mets(boule(.14), '#ffd21f', .12, .27, .03).mets(boule(.09, .03, .06), '#ff7a2b', .27, .25, .05).mets(boule(.09, .1, .04), '#ffc107', -.2, .16, 0, 0, 0, .6); for (const z of [-.06, .1]) D.mets(boule(.025, .03, .02, 10), noir, .19, .31, z + .04); mou(o, D, .35, 1.16, .2); return fini(o, E);
  },
  frigo(o) {
    const E = new Etabli().avec('laque'), c = '#5fd3ae'; E.mets(pave(1.32, 2.12, 1.2, .16), c, 0, 1.14, -.08).mets(pave(1.26, .56, .16, .07), '#74e2bf', 0, 1.86, .54).mets(pave(1.26, 1.4, .16, .07), '#74e2bf', 0, .82, .54); for (const x of [-.5, .5]) for (const z of [-.5, .4]) E.mets(rouleau(.07, .1), noir, x, .05, z);
    E.avec('metal').mets(new THREE.CapsuleGeometry(.035, .26, 6, 12), '#e8edf5', -.47, 1.84, .68).mets(new THREE.CapsuleGeometry(.035, .5, 6, 12), '#e8edf5', -.47, 1.12, .68).mets(pave(.4, .07, .03, .012), '#e8edf5', .3, 2.0, .63);
    E.avec('laque'); [['#ff5470', .1, 1.25], ['#ffc93c', .32, 1.1], ['#4a7dff', .42, 1.32]].forEach(([k, x, y]) => E.mets(boule(.06, .06, .025, 14), k, x, y, .63)); E.avec('mat').mets(pave(.34, .42, .012, .004), '#fffdf4', .26, .8, .628, 0, 0, .08).mets(boule(.09, .09, .006), '#ffb02e', .22, .86, .636).mets(pave(.26, .05, .008, .003), '#5cc46a', .27, .66, .638, 0, 0, .08).mets(boule(.04, .04, .02, 12), '#b57bff', .24, 1.0, .635); return fini(o, E);
  },
  laveuse(o) {
    const E = new Etabli().avec('laque'); E.mets(pave(1.56, 1.42, 1.4, .1), '#fdfdff', 0, .78, 0).mets(pave(1.5, .3, .06, .025), '#ff7a59', 0, 1.29, .69); for (const x of [-.6, .6]) for (const z of [-.5, .5]) E.mets(rouleau(.08, .1), noir, x, .05, z);
    E.avec('metal').mets(anneau(.44, .065, 48), '#dfe6f2', 0, .66, .7); E.avec('laque').mets(boule(.42, .42, .1, 36), '#3f9df0', 0, .66, .69); for (const [k, x, y, a] of [['#ffd23f', -.16, .5, .4], ['#ff5c7c', .1, .46, -.3], ['#7be0a4', .22, .58, .9]]) E.mets(boule(.17, .09, .03, 16), k, x, y, .77, 0, 0, a); for (const [x, y, r] of [[-.12, .78, .05], [.05, .86, .035], [.16, .78, .045], [-.2, .68, .03]]) E.mets(boule(r, r, .02, 12), '#d8f1ff', x, y, .785);
    E.mets(rouleau(.09, .07, .1, 24), '#ffffff', .52, 1.29, .74, PI / 2).mets(pave(.02, .09, .02, .006), noir, .52, 1.32, .785).mets(pave(.44, .14, .03, .012), '#ffffff', -.44, 1.29, .72); for (const [i, k] of ['#5fdc8a', '#ffd24a', '#4a9dff'].entries()) E.mets(boule(.035, .035, .02, 12), k, -.02 + i * .13, 1.29, .725); return fini(o, E);
  },
  elephant(o) {
    const E = new Etabli(), c = '#7d9bea', f = '#6483d6'; pattes(E, [-.84, .54], .42, .9, .27, c, f); for (const x of [-.84, .54]) for (const k of [-1, 0, 1]) E.mets(boule(.06, .06, .04, 12), '#f3ecff', x + k * .14, .07, .7 - Math.abs(k) * .04);
    E.mets(pave(2.24, 1.28, 1.5, .5, 4, 7), c, -.14, 1.39, 0); E.avec('tapis').mets(pave(1.16, .92, 1.6, .38, 1, 7), '#e6325a', -.22, 1.61, 0).avec('mat'); for (let i = 0; i < 6; i++) E.mets(boule(.05, .07, .05, 12), '#ffd24a', -.7 + i * .19, 1.14, .8);
    E.mets(tuyau([[-1.2, 1.5, 0], [-1.36, 1.2, .08], [-1.32, .9, .12]], .04), c).mets(boule(.07, .11, .07), f, -1.32, .84, .12);
    const H = new Etabli(); H.mets(boule(.44, .5, .44, 32), c); for (const s of [-1, 1]) H.mets(boule(.38, .44, .09, 28), c, s * .46, .04, -.12, 0, -s * .5).mets(boule(.27, .33, .07, 24), '#ffb0c8', s * .47, .03, -.06, 0, -s * .5).mets(tuyau([[s * .2, -.2, .32], [s * .24, -.38, .46], [s * .22, -.42, .6]], .045, 10), '#fff6e4').mets(boule(.08, .05, .03, 12), '#ff9fbd', s * .26, -.09, .36);
    H.mets(tuyau([[0, -.05, .34], [0, -.2, .56], [0, -.5, .6], [0, -.78, .55], [0, -.9, .68], [0, -.82, .8]], .11, 40), c).mets(boule(.12, .12, .1), f, 0, -.8, .82); regard(o, tete(o, H, 1.12, 1.5, .32, .62), .17, .1, .38, .085); return fini(o, E);
  },
  voiture(o) {
    const E = new Etabli().avec('laque'), c = '#f2553f'; E.mets(pave(2.92, .6, 1.4, .22), c, 0, .62, 0).mets(pave(2.96, .14, 1.44, .06), '#fff4e2', 0, .4, 0); E.mets(decoupe([[-1.02, .86], [.92, .86], [.62, 1.52], [-.74, 1.52]], 1.16, .12), '#fff4e2');
    for (const s of [-1, 1]) { E.mets(decoupe([[-.86, .94], [-.1, .94], [-.1, 1.38], [-.68, 1.38]], .05, .02), '#7fd0ff', 0, 0, s * .575).mets(decoupe([[.0, .94], [.76, .94], [.56, 1.38], [0, 1.38]], .05, .02), '#7fd0ff', 0, 0, s * .575); E.mets(pave(.03, .5, .02, .008), '#b8352a', -.06, .66, s * .7); for (const x of [-.9, .9]) { E.mets(rouleau(.35, .26, .35, 36), '#2a2738', x, .35, s * .6, PI / 2); E.mets(rouleau(.21, .28, .21, 28), '#ffffff', x, .35, s * .6, PI / 2); E.avec('metal').mets(boule(.12, .12, .05), '#e8edf5', x, .35, s * .74); for (let k = 0; k < 5; k++) E.mets(boule(.025, .025, .015, 8), '#9aa3b5', x + Math.cos(k * 1.257) * .16, .35 + Math.sin(k * 1.257) * .16, s * .742); E.avec('laque').mets(anneau(.4, .06, 24, PI), c, x, .36, s * .66); } E.mets(boule(.06, .13, .13), '#fff6c8', 1.44, .66, s * .45).mets(boule(.05, .1, .1), '#ff2f3f', -1.45, .66, s * .48); }
    E.avec('metal').mets(pave(.1, .1, 1.3, .045), '#e8edf5', 1.46, .4, 0).mets(pave(.1, .1, 1.3, .045), '#e8edf5', -1.46, .4, 0).mets(new THREE.CapsuleGeometry(.022, .12, 4, 8), '#e8edf5', -.2, .78, .715, 0, 0, PI / 2); return fini(o, E);
  },
  tortue(o) {
    const E = new Etabli(), v = '#7fd05a'; for (const x of [-.63, .63]) for (const s of [-1, 1]) E.mets(pave(.4, .42, .42, .17), v, x, .21, s * .48); E.mets(boule(.2, .08, .08), v, -1.1, .38, 0, 0, 0, .3);
    const S = [[0, 0]]; E.mets(tourne([[0, .3], [.98, .3], [1.06, .36], [1.08, .46], [1.0, .52], [0, .52]], 56), '#ffd58a', 0, 0, 0, 0, 0, 0, [1, 1, .82]); for (let i = 0; i < 6; i++) S.push([Math.cos(i * PI / 3 + .52) * .62, Math.sin(i * PI / 3 + .52) * .62]);
    const dome = (r, n = 40) => { const q = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * PI / 2; q.push([Math.cos(t) ** .72 * r, .46 + Math.sin(t) ** .8 * .62]); } return tourne(q.map(([a, b]) => [Math.max(a, .001), b]), 72); }; const g = dome(1.0); E.avec('laque').mets(g, '#1c9a7c', 0, .02, 0, 0, 0, 0, [1, 1, .82]);
    for (const [i, [x, z]] of S.entries()) { const l = Math.hypot(x, z), y = i ? .965 : 1.09, n = i ? .5 : 0, a = Math.atan2(x, z); const p = new THREE.CylinderGeometry(i ? .2 : .3, i ? .25 : .33, .07, 6); p.rotateX(n); p.rotateY(a); E.mets(p, i % 2 ? '#48cf9a' : i ? '#2fb98d' : '#7be8b4', x * 1.14, y - .01, z * .95 + .0); }
    const H = new Etabli(); H.mets(boule(.29, .28, .3, 28), v); for (const s of [-1, 1]) H.mets(boule(.07, .04, .03, 12), '#ff9d8a', s * .19, -.07, .22); H.mets(tuyau([[-.1, -.08, .275], [0, -.13, .285], [.1, -.08, .275]], .014, 10), '#2f6b35'); regard(o, tete(o, H, 1.27, .68, .1, .75), .12, .08, .22, .08); return fini(o, E);
  },
  lit(o) {
    const E = new Etabli(), c = '#c9743f'; for (const s of [-1, 1]) { E.avec('laque').mets(pave(.18, .86, 1.56, .08), c, s * 1.41, .66, 0).mets(pave(.22, .14, 1.64, .07), '#e08d50', s * 1.41, 1.03, 0); for (const z of [-.7, .7]) E.mets(pave(.2, 1.02, .2, .07), c, s * 1.41, .51, z); }
    E.mets(pave(2.7, .2, 1.4, .05), c, 0, .34, 0); E.avec('mat').mets(pave(2.62, .3, 1.42, .12), '#fffaf0', 0, .56, 0).mets(pave(.52, .24, 1.1, .11), '#ffffff', -1.0, .78, 0, 0, 0, .14);
    E.avec('couette').mets(pave(1.86, .4, 1.52, .13, 1, 6), '#5b6cf0', .36, .57, 0).avec('mat'); return fini(o, E);
  },
  hamburger(o) {
    const E = new Etabli(), pain = '#e8963e', R = graine(3); E.mets(tourne([[0, 0], [.86, 0], [.98, .06], [1.02, .18], [.98, .3], [0, .3]], 48), pain, 0, 0, 0, 0, 0, 0, 1, (x, y, z, q) => { if (y > .26) return '#fbe0ae'; }); E.avec('laque').mets(tourne([[0, 0], [.98, 0], [1.05, .06], [1.05, .15], [.98, .21], [0, .21]], 48), '#7a3b22', 0, .34, 0);
    { const p = [], ix = [], n = 120; for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, w = Math.sin(a * 13) * .05; for (const [r, y] of [[.7, .32], [1.0, .32 + w * .5], [1.1, .29 + w]]) p.push(Math.sin(a) * r, y, Math.cos(a) * r); } for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; ix.push(a, a + 1, a + 3, a + 3, a + 1, a + 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); E.avec('double').mets(g, '#63c94a', 0, 0, 0).mets(g.clone(), '#7edb58', 0, .38, 0, 0, .3); }
    E.avec('laque').mets(pave(1.52, .06, 1.52, .025), '#ffc02e', 0, .585, 0, 0, PI / 4); for (const a of [0, 1, 2, 3]) E.mets(decoupe([[-.24, 0], [.24, 0], [0, -.26]], .05, .02), '#ffc02e', Math.sin(a * PI / 2) * 1.06, .59, Math.cos(a * PI / 2) * 1.06, -.12, a * PI / 2); for (const a of [.5, 1.6, 2.7, 3.7, 4.8, 5.8]) E.mets(rouleau(.38, .08, .38, 28), '#ee3b34', Math.sin(a) * .62, .68, Math.cos(a) * .62);
    E.mets(tourne([[0, 0], [.96, 0], [1.04, .07], [1.03, .22], [.93, .4], [.76, .52], [.52, .59], [.001, .6]], 56), pain, 0, .76, 0); for (let i = 0; i < 70; i++) { const a = R() * 7, q = Math.sqrt(R()) * .9, y = q < .5 ? 1.36 : 1.36 - (q - .5) ** 2 * 1.7; E.mets(boule(.045, .018, .028, 8), '#fff0c4', Math.cos(a) * q, y, Math.sin(a) * q, Math.sin(a) * q * .7, R() * 6, -Math.cos(a) * q * .7); } return fini(o, E);
  },
  theiere(o) {
    const E = new Etabli().avec('laque'), c = '#3f7bf2'; E.mets(tourne([[0, 0], [.58, 0], [.62, .05], [.8, .2], [.94, .42], [.97, .64], [.88, .9], [.7, 1.1], [.5, 1.22], [0, 1.22]], 56), c).mets(tourne([[0, 0], [.52, 0], [.54, .04], [.44, .13], [.36, .16], [0, .16]], 40), '#5c93ff', 0, 1.22, 0).mets(tuyau([[.8, .5, 0], [1.08, .62, 0], [1.24, .92, 0], [1.46, 1.12, 0]], .12, 30), c).mets(tourne([[.1, 0], [.17, .08], [.13, .09], [.08, 0]], 24), '#ffffff', 1.4, 1.05, 0, 0, 0, -.75).mets(tuyau([[-.7, .98, 0], [-1.14, 1.0, 0], [-1.34, .68, 0], [-1.12, .38, 0], [-.8, .36, 0]], .085, 40), '#ffffff');
    E.avec('metal').mets(anneau(.53, .03, 40), or, 0, 1.235, 0, PI / 2).mets(anneau(.6, .03, 40), or, 0, .03, 0, PI / 2).mets(rouleau(.12, .06, .16), or, 0, 1.39, 0); E.avec('laque');
    const r = (y => y < .64 ? .8 + (y - .2) * .4 : .97 - (y - .64) ** 1.4 * .52); for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI, y = .6, R0 = .965; for (let k = 0; k < 5; k++) { const b = k * 1.257; E.mets(boule(.075, .075, .02, 12), '#ffffff', Math.sin(a + Math.cos(b) * .1) * R0, y + Math.sin(b) * .1, Math.cos(a + Math.cos(b) * .1) * R0, 0, a); } E.mets(boule(.05, .05, .035, 12), '#ffd24a', Math.sin(a) * .975, y, Math.cos(a) * .975, 0, a); } return fini(o, E);
  },
  livres(o) {
    const E = new Etabli(); for (const [x, y, w, h, d, c, k, a] of [[0, 0, 2.2, .3, 1.5, '#8a4be0', '#ffd24a', 0], [.04, .3, 1.96, .24, 1.36, '#12b0a0', '#fff4e2', .05], [-.1, .54, 1.88, .28, 1.4, '#ff6a3d', '#fff4e2', -.05], [.03, .82, 1.74, .22, 1.26, '#ff4f86', '#ffd24a', .03]]) {
      const M = (g, q, X, Y, Z) => E.mets(g.translate(X, Y, Z), q, x, y, 0, 0, a, 0); E.avec('mat'); M(pave(w - .08, h - .07, d - .1, .01), '#fff6e0', 0, h / 2, -.03); for (let i = 1; i < 5; i++) for (const s of [-1, 1]) M(pave(.006, .004, d - .12, .001), '#d9c8a4', s * (w / 2 - .04), h * i / 5, -.03); E.avec('laque'); M(pave(w, .045, d, .018), c, 0, .0225, 0); M(pave(w, .045, d, .018), c, 0, h - .0225, 0); M(pave(w, h, .07, .03), c, 0, h / 2, d / 2 - .02); for (const s of [-1, 1]) M(pave(.07, h + .004, .076, .006), k, s * w * .38, h / 2, d / 2 - .018); M(pave(w * .42, h * .3, .076, .006), k, 0, h / 2, d / 2 - .017);
    } return fini(o, E);
  },
  tele(o) {
    const E = new Etabli().avec('laque'), c = '#ff8a2a'; E.mets(pave(2, 1.24, 1.16, .2), c, 0, .88, 0).mets(pave(1.84, 1.08, .1, .05), '#fff4e2', 0, .88, .56); for (const x of [-.64, .64]) for (const z of [-.35, .35]) E.mets(rouleau(.07, .36, .045, 14), bois, x, .17, z, z * .3, 0, -x * .2);
    for (const y of [1.14, .88]) E.mets(rouleau(.09, .06, .1, 22), y > 1 ? '#e6325a' : '#27b8b4', .74, y, .63, PI / 2).mets(pave(.02, .1, .02, .006), '#fff', .74, y + .02, .665); for (let i = 0; i < 5; i++) E.mets(pave(.2, .025, .02, .008), '#6b5a4a', .74, .56 + i * .05, .615); E.mets(pave(1.36, .96, .08, .035), noir, -.18, .88, .59); fini(o, E);
    const t = toile(256, 180, (g, W, H) => { ['#ff5c7c', '#ffb23e', '#ffe45c', '#5fdc8a', '#43b7ff', '#a07bff'].forEach((k, i) => { g.fillStyle = k; g.fillRect(i * W / 6, 0, W / 6 + 1, H); }); g.fillStyle = '#fff'; g.beginPath(); g.arc(W / 2, H / 2, 62, 0, 7); g.fill(); g.fillStyle = noir; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(W / 2 + s * 22, H / 2 - 12, 8, 12, 0, 0, 7); g.fill(); } g.strokeStyle = noir; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(W / 2, H / 2 + 6, 28, .35, PI - .35); g.stroke(); }), e = new THREE.PlaneGeometry(1.24, .84, 16, 10), p = e.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .05 * (1 - (p.getX(i) / .62) ** 2) * (1 - (p.getY(i) / .42) ** 2)); e.computeVertexNormals(); const m = new THREE.Mesh(e, new THREE.MeshPhysicalMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: .45, roughness: .2, clearcoat: 1 })); m.position.set(-.18, .88, .632); o.g.add(m);
    const A = new Etabli().avec('metal'); for (const s of [-1, 1]) A.mets(rouleau(.015, .7, .02, 8), '#dfe5ef', s * .22, .3, 0, 0, 0, -s * .62).mets(boule(.05), '#ff5470', s * .43, .6, 0); A.mets(boule(.13, .08, .13), '#dfe5ef'); mou(o, A, -.1, 1.49, -.1); return o;
  },
  tambour(o) {
    const E = new Etabli().avec('laque'); E.mets(rouleau(.86, .84, .86, 56), '#e2303f', 0, .53, 0); E.avec('metal').mets(rouleau(.92, .16, .92, 56), or, 0, .09, 0).mets(rouleau(.92, .16, .92, 56), or, 0, .95, 0); E.avec('mat').mets(rouleau(.87, .03, .87, 48), '#fffaf0', 0, 1.045, 0); const n = 14, P = i => { const a = i / n * PI; return [Math.sin(a) * .89, i % 2 ? .88 : .17, Math.cos(a) * .89]; }; for (let i = 0; i < 2 * n; i++) { const a = V(...P(i)), b = V(...P(i + 1)), m = a.clone().lerp(b, .5), l = a.distanceTo(b), g = rouleau(.022, l, .022, 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.sub(a).normalize())); E.mets(g, '#fff4e2', m.x, m.y, m.z); if (i % 2) E.mets(boule(.06, .09, .05, 12), '#2f6fe0', a.x * 1.02, .74, a.z * 1.02); } return fini(o, E);
  },
  fromage(o) {
    const E = new Etabli(), j = '#ffc845', a0 = .5, L = 2 * PI - 1.0; const S = tourne([[.001, 0], [1.06, 0], [1.12, .07], [1.12, .77], [1.06, .84], [.001, .84]], 64, a0, L); E.mets(S, '#f29a2e', 0, 0, 0, 0, 0, 0, 1, (x, y, z) => Math.hypot(x, z) < 1.075 ? j : 0);
    for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(1.1, .82, .02); g.translate(.55, .42, 0); E.mets(g, '#ffdc78', 0, 0, 0, 0, -PI / 2 + s * a0, 0); for (const [x, y, r] of [[.3, .55, .09], [.62, .25, .12], [.86, .6, .1], [.52, .66, .05], [.9, .22, .05]]) { const h = boule(r, r, .02, 18); h.translate(x, y, -s * .012); E.mets(h, '#e59a2a', 0, 0, 0, 0, -PI / 2 + s * a0, 0); } }
    const R = graine(9); for (let i = 0; i < 12; i++) { const a = a0 + .4 + i * .44, r = .06 + R() * .07; E.mets(boule(r, r, .02, 14), '#d97f1e', Math.sin(a) * 1.118, .2 + R() * .46, Math.cos(a) * 1.118, 0, a); }
    const H = new Etabli(), g = '#b9b3cc'; H.mets(boule(.24, .23, .25, 24), g).mets(boule(.035, .03, .03, 10), '#ff7f9c', 0, -.03, .26); for (const s of [-1, 1]) H.mets(boule(.14, .14, .04, 20), g, s * .19, .19, -.02).mets(boule(.095, .095, .03, 18), '#ffb3c6', s * .19, .19, .015); H.mets(boule(.26, .2, .24, 20), g, 0, -.24, -.12).mets(boule(.05, .1, .02, 8), '#ffffff', 0, -.13, .22); regard(o, tete(o, H, 0, .34, .72, 0), .085, .05, .2, .055); return fini(o, E);
  },
  mouton(o) {
    const E = new Etabli(), l = '#fff3ea', n = '#4a3b57', R = graine(21); pattes(E, [-.5, .42], .32, .5, .13, n, '#2f2540'); E.mets(pave(1.7, .92, 1.1, .32), l, -.04, .93, 0); const p = V(), q = V(); for (let i = 0; i < 150; i++) { const y = 1 - 2 * (i + .5) / 150, a = i * 2.4, k = Math.sqrt(1 - y * y); p.set(Math.cos(a) * k, y, Math.sin(a) * k); const m = Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)); p.multiplyScalar((.75 + .25 * m) / m); q.set(borne3(p.x) * .82, borne3(p.y) * .38, borne3(p.z) * .52); const r = .13 + R() * .035; E.mets(boule(r, r, r, 12), l, q.x - .04, .93 + q.y, q.z); } E.mets(boule(.14), l, -.95, 1.02, 0);
    const H = new Etabli(); H.mets(boule(.27, .32, .28, 26), n); for (const s of [-1, 1]) H.mets(boule(.17, .075, .06, 16), n, s * .32, .05, -.02, 0, 0, -s * .35).mets(boule(.05, .03, .02, 10), '#ff9fbd', s * .15, -.1, .23); for (let i = 0; i < 9; i++) H.mets(boule(.11, .1, .11, 12), l, Math.cos(i * 2.4) * .14, .24, Math.sin(i * 2.4) * .14); H.mets(tuyau([[-.06, -.14, .26], [0, -.17, .27], [.06, -.14, .26]], .012, 8), '#ffb8c8'); regard(o, tete(o, H, 1.04, 1.03, .24, .5), .115, .05, .22, .075); return fini(o, E);
  },
};
const borne3 = v => Math.max(-1, Math.min(1, v));

const moules = {};
// un exemplaire de l'objet : { g (à placer), yeux, tete, mous }
export function fabriquer(nom, miroir) {
  const m = moules[nom] ||= F[nom]({ g: new THREE.Group() }), g = m.g.clone(true), chemin = o => { const l = []; for (; o !== m.g; o = o.parent) l.unshift(o.parent.children.indexOf(o)); return l; }, suivre = l => l.reduce((o, i) => o.children[i], g), copie = o => suivre(chemin(o)), ext = new THREE.Group(); if (miroir) g.scale.x = -1; ext.add(g);
  return { g: ext, corps: g, yeux: m.yeux?.map(y => ({ g: copie(y.g), p: copie(y.p) })), tete: m.tete && copie(m.tete), ry: m.ry, mous: m.mous?.map(copie), alea: rnd(0, 9) };
}
