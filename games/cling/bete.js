// « Cling » : le petit gourmand de billes, tiré au hasard. Il attend derrière la tasse, suit la bille des yeux, saute de joie ou se cache.
import { teteSculptee } from '../../commun/rendu/tetes.js';
import { THREE, PI, C, V, peint, pose, fusion, boule, tour, fil, maille, borne, doux, mou, PELAGE, TISSU, fourrure } from './formes.js';
import { garder } from '../../commun/rendu/couches.js';

export const ESPECES = {
  hamster: { c: '#f0a04e', b: '#fff3e0', o: 'ronde', oi: '#ffb3a6', echarpe: '#3f9fe6', fn: (q, x, y, z) => { if (z > .1 && Math.abs(x) < .1 + .1 * y && y > .1) q.lerp(C('#fff3e0'), .9); } },
  souris: { c: '#a9afc6', b: '#f6f3fb', o: 'grande', oi: '#ffb6c9', echarpe: '#ee5448' },
  ecureuil: { c: '#cf5a2a', b: '#fff0dc', o: 'pinceau', oi: '#7d3018', echarpe: '#2fb39a', queue: 1 },
  lapin: { c: '#f6ebe6', b: '#ffffff', o: 'longue', oi: '#ffb1c4', echarpe: '#8d72ea' },
  raton: { c: '#8a90ab', b: '#f7f5ff', o: 'ronde', oi: '#e6e4f2', echarpe: '#ff8b3f', fn: (q, x, y, z) => { if (z > .05 && Math.hypot((Math.abs(x) - .25) * .8, y - .02) < .19) q.set('#3c3a55'); } },
};
export function creerBete(nom, leger) {
  const e = ESPECES[nom], g = new THREE.Group(), corps = new THREE.Group(), tete = new THREE.Group(); g.add(corps); corps.add(tete); tete.position.y = 1.08;
  const poil = (geo, o) => { const m = maille(geo, PELAGE); const f = fourrure(m, { long: .1, dens: 30, clair: '#ffe6c8', ...o }); if (leger) garder(f.geometry, 8); return m; };
  const ventre = tour(new THREE.CatmullRomCurve3([[0, 0], [.42, .03], [.58, .3], [.52, .66], [.36, .95], [0, 1.06]].map(p => V(p[0], p[1], 0))).getPoints(20).map(p => [Math.max(0, p.x), p.y]), 36).scale(1, 1, .84);
  corps.add(poil(peint(ventre, e.c, (q, x, y, z) => q.lerp(C(e.b), doux(.12, .3, z) * doux(.42, .3, Math.abs(x)))), { long: .09 }));
  // tête joufflue
  const cr = new THREE.SphereGeometry(.6, 46, 34), p = cr.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i) * 1.12, y = p.getY(i) * .92, z = p.getZ(i) * .92; const j = Math.exp(-(((y + .2) / .22) ** 2)); x *= 1 + .14 * j; z += .07 * j * (z > 0 ? 1 : 0); p.setXYZ(i, x, y, z); } cr.computeVertexNormals();
  tete.add(poil(peint(cr, e.c, (q, x, y, z) => { q.lerp(C(e.b), doux(-.02, -.16, y - .12 * Math.exp(-((x / .22) ** 2))) * doux(-.1, .18, z)); e.fn?.(q, x, y, z); q.lerp(C('#ff7f8c'), .72 * doux(.17, .06, Math.hypot(Math.abs(x) - .47, (y + .13) * 1.35)) * doux(.1, .3, z)); }), { grain: (x, y, z) => z > .3 && Math.hypot(Math.abs(x) - .25, y - .04) < .15 ? 0 : z > .42 && Math.abs(x) < .2 && y < .05 ? .3 : .9 }));
  tete.add(poil(peint(fusion([-1, 1].map(s => pose(boule(1, 20), s * .1, -.15, .55, 0, [.15, .115, .12]))), e.b), { long: .035, dens: 46 }));
  const noir = new THREE.MeshPhysicalMaterial({ color: '#2a1626', roughness: .08, clearcoat: 1 }), blanc = new THREE.MeshBasicMaterial({ color: '#fff' }), nez = new THREE.Mesh(boule(1, 16), new THREE.MeshPhysicalMaterial({ color: '#ff7d93', roughness: .25, clearcoat: 1 })); nez.scale.set(.065, .045, .05); nez.position.set(0, -.07, .665); tete.add(nez);
  const bouche = new THREE.Mesh(boule(1, 18), new THREE.MeshStandardMaterial({ color: '#8a2440', roughness: .5 })); bouche.position.set(0, -.25, .56); bouche.scale.set(.09, .02, .06); tete.add(bouche);
  const dents = maille(peint(fusion([-1, 1].map(s => pose(boule(1, 10), s * .028, -.225, .635, 0, [.026, .04, .015]))), '#fff'), TISSU, false); tete.add(dents);
  const yeux = [-1, 1].map(s => { const o = new THREE.Group(); o.position.set(s * .25, .05, .49); o.rotation.y = s * .32; const n = new THREE.Mesh(boule(.135, 24), noir), a = new THREE.Mesh(boule(.045, 12), blanc), b = new THREE.Mesh(boule(.022, 10), blanc), r = new THREE.Group(); n.scale.set(.92, 1.08, .6); a.position.set(.035, .055, .075); b.position.set(-.045, -.045, .078); r.add(a, b); o.add(n, r); const pa = new THREE.Mesh(new THREE.SphereGeometry(.15, 20, 12, 0, 2 * PI, 0, PI / 2), new THREE.MeshStandardMaterial({ color: C(e.c).multiplyScalar(.9), roughness: .9 })); const ga = new THREE.Group(); ga.scale.set(.98, 1.12, .74); ga.add(pa); o.add(ga); tete.add(o); return { o, n, r, pa }; });
  const mo = maille(fusion([-1, 1].flatMap(s => [-.05, .03, .1].map(k => peint(fil([[s * .16, -.14 + k * .3, .64], [s * .4, -.12 + k, .62], [s * .62, -.16 + k * 1.7, .5]], .006, 8, 4), '#fff6ea')))), TISSU, false, false); tete.add(mo);
  const oreilles = [-1, 1].map(s => { const o = new THREE.Group(); const G = { ronde: [.44, .4, [.2, .2, .09]], grande: [.5, .4, [.32, .33, .08]], longue: [.22, .46, [.14, .5, .08]], pinceau: [.34, .42, [.13, .26, .09]] }[e.o]; o.position.set(s * G[0], G[1], -.05); const geo = boule(1, 22).scale(...G[2]).translate(0, G[2][1] * .75, 0); o.add(poil(peint(geo, e.c, (q, x, y, z) => { if (z > .02) q.lerp(C(e.oi), doux(1, .55, Math.hypot(x / G[2][0], (y - G[2][1] * .75) / G[2][1]) * 1.15)); }), { long: .05, dens: 40, peigne: [0, .3, 0] })); o.rotation.z = -s * (e.o === 'longue' ? .16 : .4); tete.add(o); return { o, s, z: o.rotation.z }; });
  const sculptee = teteSculptee(tete, nom === 'hamster' ? 'tamia' : nom, { taille: .63, leger }); // avec le moteur Rust, la tête de Paf
  corps.add(maille(fusion([peint(pose(new THREE.TorusGeometry(.57, .1, 12, 34).rotateX(PI / 2), 0, .6, .0, 0, [1.05, 1.1, .9]), e.echarpe), peint(pose(boule(1, 14), .2, .36, .6, 0, [.1, .22, .06], .2, .2), e.echarpe), peint(pose(boule(.12, 14), .17, .58, .57), e.echarpe)]), TISSU));
  const bras = [-1, 1].map(s => { const b = new THREE.Group(); b.position.set(s * .5, .62, .16); const m = poil(peint(pose(new THREE.CapsuleGeometry(.11, .44, 6, 16), 0, -.28, 0), e.c, (q, x, y) => q.lerp(C(e.b), doux(-.34, -.46, y))), { long: .05, dens: 40 }); b.add(m); corps.add(b); return { b, s }; });
  corps.add(poil(peint(fusion([-1, 1].map(s => pose(boule(1, 16), s * .27, .06, .36, s * .2, [.15, .1, .22]))), e.b), { long: .04, dens: 40 }));
  let queue = null; if (e.queue) { queue = new THREE.Group(); queue.position.set(.3, .2, -.2); queue.add(poil(peint(fil([[0, 0, 0], [.42, .2, -.05], [.55, .75, -.05], [.4, 1.2, -.05], [.62, 1.42, -.05]], .24, 26, 16), e.c, (q, x, y) => q.lerp(C('#f0a060'), doux(.6, 1.5, y))), { long: .16, dens: 22 })); corps.add(queue); }
  g.scale.setScalar(.82);
  const E = { rx: 0, ry: 0, clin: 1.5, lid: 0, hu: 'attend', t: 0, y: 0, vy: 0, bo: .02, br: 0 };
  return {
    noeuds: { g, corps, tete, bouche, yeux, bras: bras.map(b => b.b), oreilles: oreilles.map(o => o.o), queue }, g, nom, humeur(h) { E.hu = h; E.t = 0; if (h === 'joie') E.vy = 4.6; },
    vivre(dt, t, cx, cy) { // cx, cy : ce qu'il regarde, dans le monde
      E.t += dt; const h = E.hu, dx = cx - g.position.x, dy = cy - g.position.y - 1, k = mou(dt, 9), l = Math.hypot(dx, dy, 2.6), triste = h === 'triste', joie = h === 'joie', peur = h === 'peur';
      const vx = triste ? Math.sin(E.t * 2.2) * .12 : borne(dx / l, -.85, .85), vy = triste ? -.45 : borne(dy / l, -.6, .9); E.ry += (vx * .75 - E.ry) * k; E.rx += (-vy * .5 - E.rx) * k; tete.rotation.set(E.rx, E.ry, joie ? Math.sin(E.t * 11) * .12 : Math.sin(t * .9) * .03);
      E.clin -= dt; if (E.clin < 0) E.clin = 1.4 + Math.random() * 3; const lid = E.clin < .12 ? 1 : joie ? .04 : triste ? .34 : peur ? -.2 : .08; E.lid += (lid - E.lid) * mou(dt, 30); for (const y of yeux) { y.pa.rotation.x = -1.35 + E.lid * 1.5; y.r.position.set(borne(vx * .03, -.03, .03), borne(vy * .03, -.02, .03), 0); y.n.scale.set(.92 * (peur ? 1.12 : 1), 1.08 * (peur ? 1.14 : 1), .6); }
      const bo = joie ? .11 : peur ? .06 : h === 'suit' ? .035 : .018; E.bo += (bo - E.bo) * k; bouche.scale.set(triste ? .05 : .09, E.bo, .06); bouche.position.y = triste ? -.27 : -.25;
      if (joie) { E.vy -= 17 * dt; E.y += E.vy * dt; if (E.y < 0) { E.y = 0; E.vy = E.t < 3.2 ? 3.4 : 0; } } else { E.y = Math.max(0, E.y - dt * 4); } corps.position.y = E.y; const res = 1 + Math.sin(t * 2.4) * .014 - (E.y > 0 ? 0 : joie ? .06 : 0); corps.scale.set(1 / Math.sqrt(res), res, 1 / Math.sqrt(res));
      const br = joie ? 2.05 + Math.sin(E.t * 16) * .25 : triste ? .15 : h === 'suit' ? .9 : .35; E.br += (br - E.br) * k; for (const b of bras) b.b.rotation.set(-.35 - (h === 'suit' ? .4 : 0), 0, b.s * E.br); for (const o of oreilles) o.o.rotation.z = o.z - o.s * (triste ? .55 : 0) + o.s * Math.sin(t * 2 + o.s) * .03 + (joie ? Math.sin(E.t * 18) * .08 : 0); if (queue) queue.rotation.z = Math.sin(t * 1.6) * .06;
      corps.rotation.z = joie ? Math.sin(E.t * 9) * .08 : 0; sculptee?.anime(dt, { humeur: joie || triste || peur ? h : '', saut: E.y }); },
  };
}
