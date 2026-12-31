// « Couic » : le cuisinier, un gros panda roux à la toque trop haute. Il s'applique, il tire la langue, il rate, il boude.
import { THREE, PI, C, V, U, peint, pose, fusion, boule, tour, fut, bloc, tore, fil, nappe, maille, greffe, borne, doux, mou, LISERE, PELAGE, TISSU, BOIS, METAL, EMAIL, Tube, fourrure } from './formes.js';

const ROUX = '#d2541f', CLAIR = '#f0843c', CREME = '#fff0dd', BRUN = '#4a211b', NUIT = '#2a1420';
const brillant = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .12, clearcoat: 1, clearcoatRoughness: .05 });

export function creerCuisinier() {
  const g = new THREE.Group(), body = new THREE.Group(); g.position.set(0, 0, -9.5); g.scale.setScalar(1.18); g.add(body); body.position.y = -1.2;
  const poil = (geo, o) => { const m = maille(geo, PELAGE); m.receiveShadow = true; fourrure(m, o); return m; };

  /* ── Corps en poire, tablier, foulard ── */
  const profil = [[0, -2], [1.5, -1.95], [1.98, -.9], [2.02, .3], [1.86, 1.3], [1.62, 2.2], [1.36, 2.95], [.98, 3.5], [.5, 3.85], [0, 3.95]];
  const tronc = peint(tour(new THREE.CatmullRomCurve3(profil.map(p => V(p[0], p[1], 0))).getPoints(26).map(p => [Math.max(0, p.x), p.y]), 48).scale(1, 1, .84), ROUX, (q, x, y, z) => q.lerp(C(CLAIR), .5 * doux(.5, 3.4, y)).lerp(C(BRUN), doux(.35, .9, z / 1.6) * .9));
  body.add(poil(tronc, { long: .26, dens: 17, grain: (x, y, z) => z > .25 && Math.abs(x) < 1.62 && y < 2.75 ? 0 : 1 }));
  const rayTab = (q, x) => { const r = Math.abs((x * 1.5 % 1 + 1) % 1 - .5); if (r < .07) q.set('#3fa8b0'); };
  const surf = (y, a, plus) => { let i = 1; const P = profil; while (i < P.length - 1 && P[i][1] < y) i++; const t = borne((y - P[i - 1][1]) / (P[i][1] - P[i - 1][1])), r = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t + plus; return [Math.sin(a) * r, y, Math.cos(a) * r * .84]; };
  body.add(maille(fusion([peint(nappe((u, v) => surf(-1.9 + v * 3.1, (u - .5) * 2.7, .16 + .05 * Math.sin(u * 40) * (1 - v)), 44, 10), '#fff6e8', rayTab), peint(nappe((u, v) => surf(1.15 + v * 1.55, (u - .5) * (1.55 - v * .35), .15), 20, 8), '#fff6e8', rayTab), peint(nappe((u, v) => surf(-.55 + v * 1.05, (u - .5) * .85, .2 + .06 * (1 - v)), 14, 6), '#3fa8b0', (q, x, y) => { if (y > .38) q.set('#fff6e8'); }), peint(nappe((u, v) => surf(1.05 + v * .26, (u - .5) * 2.8, .2), 40, 4), '#2f98a2')]), TISSU));
  for (const s of [-1, 1]) body.add(maille(peint(fil([[s * .62, 2.62, 1.42], [s * .8, 3.15, 1.02], [s * .72, 3.62, .5]], .09, 12, 6), '#2f98a2'), TISSU));
  body.add(maille(fusion([peint(pose(tore(.9, .24, 34, 12), 0, 3.42, .1, 0, [1, .8, .92], .14), '#ffc03f'), peint(pose(boule(.22, 14), .12, 3.18, 1.02), '#ffb02f'), peint(pose(boule(1, 16), -.16, 2.86, 1.2, 0, [.2, .36, .08], -.25, -.32), '#ffc03f'), peint(pose(boule(1, 16), .38, 2.84, 1.2, 0, [.2, .38, .08], -.25, .4), '#ffc03f')]), TISSU));

  /* ── Tête ── */
  const head = new THREE.Group(); head.position.set(0, 4.6, .15); body.add(head);
  const ch = (q, x, y, z) => { // le masque : front roux, joues et sourcils crème, larmes foncées
    const X = Math.abs(x), f = doux(.1, .55, z); q.copy(C(ROUX)).lerp(C(CLAIR), .75 * doux(.1, 1.1, y));
    q.lerp(C(CREME), doux(.42, .3, Math.hypot((X - 1.12) * .72, y + .22)) * doux(-.35, .15, z)); q.lerp(C(CREME), doux(.52, .38, Math.hypot(x * .72, (y + .5))) * f);
    q.lerp(C('#8f2f1a'), doux(.17, .1, Math.abs(X - .66 - (y + .1) * -.18)) * doux(.02, -.12, y) * doux(-.95, -.7, y) * f * .9); q.lerp(C(BRUN), doux(-.72, -.98, y) * doux(.5, -.1, z)); };
  const crane = new THREE.SphereGeometry(1.16, 64, 46), cp = crane.attributes.position; for (let i = 0; i < cp.count; i++) { let x = cp.getX(i) * 1.24, y = cp.getY(i) * .98, z = cp.getZ(i) * .96; const j = Math.exp(-(((y + .32) / .5) ** 2)); x *= 1 + .16 * j; z += .1 * Math.exp(-((x / .5) ** 2) - (((y + .4) / .4) ** 2)) * (z > 0 ? 1 : 0); cp.setXYZ(i, x, y, z); } crane.computeVertexNormals();
  head.add(poil(peint(crane, ROUX, ch), { long: .27, dens: 18, grain: (x, y, z) => { const X = Math.abs(x); return z > .5 && Math.hypot(X - .5, (y - .1) * .9) < .37 ? .0 : z > .7 && X < .5 && y < -.1 ? .28 : z > .45 ? .5 + .5 * doux(.6, 1.2, X) : 1; } }));
  // museau : deux bajoues, truffe, bouche qui s'ouvre, langue qui dépasse
  head.add(poil(peint(fusion([-1, 1].map(s => pose(boule(1, 26), s * .21, -.42, 1.13, 0, [.33, .25, .24]))), CREME), { long: .06, dens: 34 }));
  const truffe = new THREE.Mesh(boule(1, 22), brillant('#2a1722')); truffe.scale.set(.2, .135, .14); truffe.position.set(0, -.2, 1.4); head.add(truffe);
  const mouth = new THREE.Mesh(boule(1, 22), new THREE.MeshStandardMaterial({ color: '#7a1f33', roughness: .5 })); mouth.position.set(0, -.66, 1.16); mouth.scale.set(.2, .04, .12); head.add(mouth);
  const langue = new THREE.Mesh(boule(1, 18), new THREE.MeshPhysicalMaterial({ color: '#ff7f93', roughness: .3, clearcoat: .6 })); langue.position.set(.2, -.7, 1.28); langue.scale.set(.1, .15, .06); head.add(langue);
  const moust = maille(fusion([-1, 1].flatMap(s => [-.16, .02, .2].map(a => peint(fil([[s * .36, -.42 + a * .3, 1.26], [s * .85, -.4 + a, 1.32], [s * 1.3, -.46 + a * 1.7, 1.12]], .012, 8, 4), '#fff8ee')))), PELAGE, false, false); head.add(moust);
  // yeux : blanc, grande pupille brillante, paupière rousse
  const blanc = new THREE.MeshPhysicalMaterial({ color: '#fffaf2', roughness: .22, clearcoat: .8 }), noir = brillant('#2b1512'), eclat = new THREE.MeshBasicMaterial({ color: '#fff' }), pau = maille.bind(null);
  const eyes = [-1, 1].map(s => { const o = new THREE.Group(); o.position.set(s * .5, .1, .87); o.rotation.y = s * .3; const w = new THREE.Mesh(boule(.35, 26), blanc); w.scale.set(.94, 1.08, .6); const p = new THREE.Group(), n = new THREE.Mesh(boule(.255, 22), noir), a = new THREE.Mesh(boule(.085, 12), eclat), b = new THREE.Mesh(boule(.045, 10), eclat); n.scale.z = .5; a.position.set(.08, .1, .105); b.position.set(-.09, -.08, .115); p.add(n, a, b); p.position.z = .13;
    const li = new THREE.Group(), pp = pau(peint(new THREE.SphereGeometry(.385, 26, 14, 0, 2 * PI, 0, PI / 2), '#b8431a', (q, x, y) => q.lerp(C(CLAIR), .5 * y / .34)), PELAGE, false); pp.scale.set(.96, 1.1, .68); li.add(pp); o.add(w, p, li); head.add(o); return { o, w, p, li, pp, s, x: s * .5 }; });
  const brows = [-1, 1].map(s => { const b = new THREE.Group(); b.position.set(s * .54, .56, 1.0); b.add(poil(peint(pose(boule(1, 18), 0, 0, 0, s * .35, [.27, .12, .13]), CREME), { long: .11, dens: 26, peigne: [0, .3, 0] })); head.add(b); return b; });
  const joues = [-1, 1].map(s => { const j = new THREE.Mesh(boule(1, 14), new THREE.MeshStandardMaterial({ color: '#ff8f86', transparent: true, opacity: .75, roughness: .9 })); j.position.set(s * .96, -.26, .96); j.scale.set(.2, .13, .07); j.rotation.y = s * .75; head.add(j); return j; });
  // oreilles rondes, bordées de blanc
  const oreilles = [-1, 1].map(s => { const o = new THREE.Group(); o.position.set(s * 1.02, .72, -.1); const e = boule(1, 28).scale(.46, .5, .2).translate(0, .3, 0); o.add(poil(peint(e, CREME, (q, x, y, z) => { if (z > .02) q.lerp(C(BRUN), doux(.34, .2, Math.hypot(x, y - .24))); else q.lerp(C(ROUX), .85); }), { long: .17, dens: 20, peigne: [0, .2, 0] })); head.add(o); return { o, s }; });
  // la toque : un bandeau et un gros nuage de tissu
  const toque = new THREE.Group(); toque.position.set(0, .98, -.08); toque.rotation.z = -.07; head.add(toque); const blancT = { };
  const drap = tour([[.8, 0], [.84, .5], [.98, .66], [1.2, .92], [1.27, 1.2], [1.14, 1.46], [.8, 1.62], [.4, 1.67], [0, 1.68]].flatMap((p, i, a) => i ? [[(p[0] + a[i - 1][0]) / 2, (p[1] + a[i - 1][1]) / 2], p] : [p]), 96); { const p = drap.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .075 * Math.cos(a * 11) * doux(.5, .9, y) * doux(1.75, 1.2, y) + .05 * Math.sin(a * 2 + 1); p.setXYZ(i, x * k, y + .05 * Math.cos(a * 3) * doux(.9, 1.5, y), z * k); } drap.computeVertexNormals(); }
  const nuage = maille(peint(drap, '#fffaf0', (q, x, y, z) => q.multiplyScalar(.97 + .03 * Math.cos(Math.atan2(z, x) * 11))), TISSU); const bandeau = maille(peint(tour([[.845, -.08], [.89, -.06], [.89, .44], [.85, .47]], 60), '#fff4e2', (q, x, y) => { if (y > .3 && y < .4 || y > .0 && y < .08) q.set('#3fa8b0'); }), TISSU); toque.add(nuage, bandeau);

  /* ── Bras et couteaux ── */
  const lame = (() => { const s = new THREE.Shape(); s.moveTo(0, -.4); s.lineTo(2.2, -.4); s.quadraticCurveTo(2.46, -.38, 2.46, -.14); s.quadraticCurveTo(2.44, .3, 2.1, .4); s.lineTo(.12, .42); s.quadraticCurveTo(0, .42, 0, .3); s.closePath(); const h = new THREE.Path(); h.absarc(2.1, .17, .09, 0, 2 * PI, true); s.holes.push(h); return peint(new THREE.ExtrudeGeometry(s, { depth: .035, bevelEnabled: true, bevelSize: .025, bevelThickness: .02, bevelSegments: 3, curveSegments: 12 }).rotateY(-PI / 2).translate(.017, 0, 0), '#cfdcea', (q, x, y) => { q.lerp(C('#ffffff'), doux(-.18, -.3, y)); if (y > -.2 && y < -.17) q.multiplyScalar(.8); }); })();
  const acier = greffe(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .8, roughness: .2, envMapIntensity: 1.5 }), { sortie: 'outgoingLight+=diffuseColor.rgb*.16;' });
  const manche = fusion([peint(pose(new THREE.CapsuleGeometry(.145, .72, 6, 16).rotateX(PI / 2), 0, 0, .22), '#b5632e'), ...[-.05, .3].map(z => peint(pose(new THREE.CylinderGeometry(.045, .045, .31, 10).rotateZ(PI / 2), 0, 0, z), '#ffd98a'))]);
  const arms = [1, -1].map(s => {
    const a = new THREE.Group(); a.position.set(s * 1.5, 3, 0); body.add(a); const cr = V(0, 0, 0);
    const br = tour(new THREE.CatmullRomCurve3([[0, .62], [.42, .5], [.6, .1], [.58, -.5], [.5, -1.3], [.45, -2], [.5, -2.35], [.4, -2.55], [0, -2.6]].map(p => V(p[0], p[1], 0))).getPoints(24).map(p => [Math.max(0, p.x), p.y]).reverse(), 30);
    a.add(poil(peint(br, BRUN, (q, x, y) => q.lerp(C(ROUX), doux(-.75, -.25, y))), { long: .19, dens: 20 }));
    const wrist = new THREE.Group(); wrist.position.y = -2.75; a.add(wrist); wrist.add(poil(peint(fusion([boule(.46, 26), pose(boule(1, 16), 0, .1, .32, 0, [.3, .2, .26]), pose(boule(1, 16), 0, -.18, .3, 0, [.32, .2, .28])]), BRUN), { long: .1, dens: 26 }));
    const k = new THREE.Group(); wrist.add(k); k.add(maille(manche.clone(), BOIS), maille(peint(pose(bloc(.24, .4, .16, .06), 0, 0, .72), '#ffcf6a'), METAL)); const bl = new THREE.Group(); bl.position.z = .76; bl.add(maille(lame.clone(), acier)); k.add(bl); k.visible = s > 0;
    return { a, wrist, k, s, phi: -.8, wr: .8, bl };
  });

  /* ── Queue annelée ── */
  const queue = new Tube(PELAGE, 30, 18, (q, u) => { const r = (u * 6.4) % 1; q.copy(C(ROUX)).lerp(C('#ffcf9a'), doux(.46, .56, r) * doux(1.0, .92, r)); if (u > .93) q.set(BRUN); }); { const a = queue.g.attributes.grain; for (let i = 0; i < a.count; i++) a.setXYZW(i, a.getX(i) * 4, a.getY(i) * 4, a.getZ(i) * 4.6, a.getW(i)); } fourrure(queue.m, { long: .32, dens: 17, peigne: [0, 0, 0] }); body.add(queue.m);

  const E = { clin: 2, lid: .1, sl: 0, bo: .04, la: 0, br: 0, tq: 0, vt: 0, hum: 0, queue: 0 };
  /* e : { regard (où est le tofu, -1..1), arme (0..1, il lève le couteau), coup (1 juste après la frappe), rage (0..1), content, depit, surpris } */
  function vivre(dt, T, e) {
    E.clin -= dt; if (E.clin < 0) E.clin = 1.6 + Math.random() * 3; const k = mou(dt, 14), kk = mou(dt, 7), cl = E.clin < .13 && e.arme < .3;
    const lid = cl ? 1 : e.content > 0 ? .62 : e.surpris > 0 ? -.35 : e.depit > 0 ? .42 : .12 + e.arme * .3 + e.rage * .08, sl = e.content > 0 ? -.3 : e.depit > 0 ? -.32 : e.surpris > 0 ? -.2 : .08 + e.arme * .34 + e.rage * .12;
    E.lid += (lid - E.lid) * mou(dt, cl ? 40 : 16); E.sl += (sl - E.sl) * k;
    for (const y of eyes) { y.li.rotation.set(-1.05 + E.lid * 1.25, 0, y.s * E.sl * .9); y.p.position.x += (borne(e.regard * .13, -.13, .13) - y.p.position.x) * k; y.p.position.y += ((e.surpris > 0 ? .02 : -.035) - y.p.position.y) * k; const z = e.surpris > 0 ? .72 : 1 - e.arme * .12; y.p.scale.setScalar(y.p.scale.x + (z - y.p.scale.x) * k); y.w.scale.y = 1.08 + (e.surpris > 0 ? .12 : 0); }
    E.br += ((e.surpris > 0 ? .16 : e.content > 0 ? .1 : e.depit > 0 ? .05 : -.05 - e.arme * .08) - E.br) * k; brows.forEach((b, i) => { b.position.y = .58 + E.br; b.rotation.z = (i ? 1 : -1) * E.sl * .95; });
    const bo = e.coup > .35 ? .19 : e.content > 0 ? .15 + .03 * Math.sin(T * 16) : e.surpris > 0 ? .13 : .035; E.bo += (bo - E.bo) * mou(dt, 22); mouth.scale.set(e.surpris > 0 ? .13 : e.content > 0 ? .26 : .2, E.bo, .13); mouth.position.y = -.63 - E.bo * .45;
    E.la += ((e.arme > .12 && e.coup < .3 ? 1 : 0) - E.la) * mou(dt, 12); langue.scale.set(.1, .15 * E.la + .001, .06); langue.position.set(.17 + .03 * Math.sin(T * 5), -.66 - .07 * E.la, 1.26); langue.rotation.z = .35; langue.visible = E.la > .06;
    oreilles.forEach(({ o, s }) => { o.rotation.z = -s * (.22 + (e.depit > 0 ? .55 : 0) + e.arme * .14 + .05 * Math.sin(T * 1.9 + s)); o.rotation.x = Math.sin(T * 2.3 + s * 2) > .97 ? -.25 : 0; });
    for (const j of joues) j.material.opacity = .55 + .35 * Math.min(1, e.arme + e.rage * .6 + (e.content > 0 ? .4 : 0));
    // la toque ballotte à retardement
    const vise = borne(-(e.vx || 0) * .035, -.22, .22); E.vt += ((vise - E.tq) * 130 - E.vt * 9) * dt; E.tq = borne(E.tq + E.vt * dt, -.35, .35); toque.rotation.z = -.07 + E.tq; E.hum += ((e.coup > .5 ? -.13 : e.arme * .08) - E.hum) * mou(dt, 18); nuage.scale.set(1 - E.hum * .4, 1 + E.hum, 1 - E.hum * .4);
    // la queue s'enroule derrière lui
    const P = []; const w = 1.6 + e.arme * 2.4; for (let i = 0; i < 8; i++) { const u = i / 7, s = Math.sin(T * w - i * .55) * (.1 + u * .42); P.push([-1.1 - 2.55 * Math.sin(u * 1.75) + s, -.7 + u * 4.5 + .5 * Math.sin(u * PI) * -1, -1.25 - .35 * Math.sin(u * PI) + s * .3, i === 0 ? .1 : i === 7 ? .0 : [.4, .54, .62, .66, .64, .52][i - 1]]); } queue.forme(P);
  }
  // les pattes et la lame se posent sur la planche, elles ne la traversent jamais : le bras se relève juste assez, le poignet compense
  const ep = V(), E1 = 1.18, BRAS = 2.75 * E1, PAUME = .66;
  function poser() {
    body.updateWorldMatrix(true, false); const pen = body.rotation.x;
    for (const m of arms) { ep.copy(m.a.position).applyMatrix4(body.matrixWorld); const voulu = m.phi + pen, th = Math.min(voulu, -Math.acos(borne((ep.y - PAUME) / BRAS, -1, 1))), y = ep.y - BRAS * Math.cos(th); // hauteur du poignet
      const lame = Math.min(voulu + m.wr, Math.asin(borne((y - .04) / E1 / 3.25, -1, 1)) - .136); m.a.rotation.x = th - pen; m.k.rotation.x = lame - th; }
  }
  return { g, body, head, arms, vivre, poser, queue: queue.g, noeuds: { g, body, head, arms: arms.map(({ a, k, bl }) => ({ a, k, bl })), eyes: eyes.map(({ w, p, li }) => ({ w, p, li })), brows, joues, joueM: joues.map(j => j.material), oreilles: oreilles.map(o => o.o), toque, nuage, mouth, langue, queue: queue.m, poils: queue.m.children[0] } };
}
