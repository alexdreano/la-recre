// Le chat cambrioleur : corps souple et dodu, bandeau noué. Il avance vers +z.
import { THREE, Tube, Maquette, matiere, genou, fourrure, PI, C, borne, mel, doux, rnd, toile } from './formes.js';

// Squatteur Black : tout noir, un peu grassouillet. Seule la couleur du bandeau change d'une partie à l'autre.
const BANDEAUX = ['#ff3f6e', '#12b8c4', '#ff8a1f', '#8a5bff', '#2fc46a'], NOIR = '#16141f', DESSOUS = '#2b283e', OEIL = '#ffd83d';
const LPAT = .198;

export function creerChat(k = Math.random() * BANDEAUX.length | 0) {
  const bandeau = BANDEAUX[k % BANDEAUX.length], g = new THREE.Group(), corps = new THREE.Group(), tete = new THREE.Group(), mat = matiere({ vertexColors: true, roughness: .85, lisere: 4, emissive: '#2b2f86', emissiveIntensity: .1 }), dos = C(NOIR), ventre = C(DESSOUS); g.add(corps); corps.add(tete);
  const robe = (q, u, v, h, zone) => {
    q.copy(dos); if (zone === 'corps') q.lerp(ventre, doux(-.2, -.7, h) * .8); if (zone === 'patte') q.lerp(ventre, doux(.7, .9, u));
  };
  const tronc = new Tube(mat, 26, 18, (q, u, v, h) => robe(q, u, v, h, 'corps')), queue = new Tube(mat, 20, 10, (q, u, v, h) => robe(q, u, v, h, 'queue')), pat = [0, 1, 2, 3].map(() => new Tube(mat, 20, 14, (q, u, v, h) => robe(q, u, v, h, 'patte'), [1, 0, 0]));
  corps.add(tronc.m, queue.m, ...pat.map(p => p.m));

  /* ── Tête ── */
  const M = new Maquette(), RT = .27, tx = (q, x, y, z) => { // masque de couleurs sur la tête
    q.copy(dos).lerp(ventre, doux(-.1, -.5, y / RT) * doux(-.1, .5, z / RT)); };
  const MC = new Maquette(); MC.geo(new THREE.SphereGeometry(RT, 40, 30), 0, 0, 0, NOIR, { sx: 1.2, sy: .95, sz: .98, fn: tx });
  for (const s of [-1, 1]) { M.boule(.092, s * .066, -.09, .224, '#4b4670', { sy: .74, sz: .7, n: 26 }); MC.boule(.12, s * .19, -.09, .07, NOIR, { sy: .88, n: 22 }); for (const [i, a] of [.22, 0, -.22].entries()) M.cyl(.0045, .002, .3, s * .15, -.075 + (1 - i) * .02, .25, '#ffffff', { rz: -s * (PI / 2 - a), rx: 0, ry: s * -.35, n: 5 }); }
  M.boule(.06, 0, -.16, .18, DESSOUS); M.boule(.033, 0, -.04, .3, '#ff7f96', { sx: 1.25, sy: .8, sz: .7 }); M.fil([[-.05, -.1, .292], [-.022, -.118, .3], [0, -.098, .305], [.022, -.118, .3], [.05, -.1, .292]], .0075, '#17122e', { n: 14 });
  const mt = M.fini({ mat }), mc = MC.fini({ mat }); tete.add(mt, mc);
  // bandeau de cambrioleur, avec deux pans qui flottent
  const bmat = matiere({ color: bandeau, roughness: .6, lisere: .9, side: 2 }), band = new THREE.Mesh(new THREE.SphereGeometry(RT * 1.045, 40, 8, 0, 2 * PI, 1.13, .66), bmat); band.scale.set(1.2, .95, .98); band.rotation.x = -.05; tete.add(band);
  const noeud = new THREE.Mesh(new THREE.SphereGeometry(.055, 12, 10), bmat); noeud.position.set(0, .06, -.285); tete.add(noeud);
  const pans = [0, 1].map(() => { const t = new Tube(bmat, 10, 6, q => q.set('#fff')); corps.add(t.m); return t; });
  // oreilles
  const oreilles = [-1, 1].map(s => { const o = new THREE.Group(), e = new Maquette(); const f = (r, h, c, z) => e.geo(new THREE.ConeGeometry(r, h, 18, 5), 0, h / 2 - .03, z, c, { sz: .5 }); f(.125, .23, NOIR, 0); f(.082, .168, '#d9789c', .034); o.add(e.fini({ mat })); o.position.set(s * .175, .175, -.02); o.userData.s = s; tete.add(o); return o; });
  // yeux : grande pupille qui s'arrondit quand il a peur
  const iris = toile(256, 256, (c, w) => { const gr = c.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, OEIL); gr.addColorStop(1, '#ff9f1f'); c.fillStyle = gr; c.fillRect(0, 0, w, w); }), ymat = new THREE.MeshBasicMaterial({ map: iris }), noir = new THREE.MeshBasicMaterial({ color: '#150f33' }), blanc = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const yeux = [-1, 1].map(s => { const o = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(.086, 24, 18), ymat), p = new THREE.Mesh(new THREE.SphereGeometry(.05, 16, 12), noir), l = new THREE.Mesh(new THREE.SphereGeometry(.021, 10, 8), blanc), c = new THREE.Mesh(new THREE.SphereGeometry(.096, 24, 16), noir); c.scale.set(1, 1, .3); c.position.z = -.012; b.scale.z = .45; p.scale.z = .4; p.position.z = .024; l.position.set(-.02, .026, .048); o.add(c, b, p, l); o.position.set(s * .124, .035, .24); o.rotation.set(-.08, s * .42, 0); o.userData.p = p; tete.add(o); return o; });
  // pile de biscuits sur le dos
  const pile = new THREE.Group(); corps.add(pile); const bis = [];
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.renderOrder = 2; } }); // dessiné après sa silhouette
  const smat = new THREE.MeshBasicMaterial({ color: '#a9b8ff', depthFunc: THREE.GreaterDepth, depthWrite: false }), fant = []; for (const o of [tronc.m, queue.m, mc.children[0]]) { const f = new THREE.Mesh(o.geometry, smat); f.renderOrder = 1; f.frustumCulled = false; o.parent.add(f); fant.push(f); }

  // le pelage : court sous le bandeau et autour des yeux, long sur les joues et le ventre
  fourrure(tronc.m, { long: .05, dens: 104 }); fourrure(queue.m, { long: .055, dens: 96 }); for (const q of pat) fourrure(q.m, { long: .024, dens: 100 });
  fourrure(mc.children[0], { long: .045, dens: 118, grain: (x, y, z) => (y > -.075 && y < .125 ? .0 : 1) * (z > .2 && y < .1 ? .35 : 1) * (y > .125 ? .62 : 1) });
  const p = { pas: 0, tapi: 0, assis: 1, saut: 0, peur: 0, sommeil: 0, regard: 0, haut: 0, cligne: 2, tq: 0, mou: 0 }; let T = rnd(0, 9), ra = 0, inc = 0;
  // e : { v vitesse, max, saut 0..1 ou -1, assis, tapi, peur, regard, haut, dors, etourdi }
  function pose(dt, e) {
    T += dt; const k = v => 1 - Math.exp(-dt * v), va = Math.min(1, e.v / 4.4); p.pas += dt * (e.v > .05 ? 5 + e.v * 3.1 : 0); for (const [n, v] of [['assis', 9], ['tapi', 9], ['peur', 12], ['regard', 7], ['haut', 7], ['sommeil', 5]]) p[n] += ((e[n] || 0) - p[n]) * k(v); const A = p.assis, B = p.tapi * (1 - A), sj = e.saut >= 0 ? Math.sin(Math.min(1, e.saut) * PI) : 0; p.saut += (sj - p.saut) * k(25); const J = p.saut;
    const trot = va * (1 - J), f = p.pas, rebond = Math.sin(f * 2) * .022 * trot, souffle = Math.sin(T * 2.2) * .006, ballot = Math.sin(f * 2 - 1.1) * .016 * trot, haut = .335 - B * .085 + rebond, ond = Math.sin(f) * .035 * trot, D = p.sommeil;
    // colonne : croupe, reins, épaules, encolure ; assis, la croupe descend et la poitrine se redresse
    const cy = mel(haut, .17, A) + J * .02 - D * .02, ey = mel(haut + .02 - B * .03, .43, A) - D * .22, cz = mel(-.36 - J * .1, -.24, A), ez = mel(.2 + J * .1, .06 + D * .12, A), tan = e.saut >= 0 ? (e.saut - .5) * -.55 : 0; inc += (tan - inc) * k(18);
    tronc.m.scale.x = fant[0].scale.x = 1.1 + A * .16; corps.rotation.x = -inc; corps.position.y = 0;
    tronc.forme([[ond * -.6, cy, cz - .13, 0], [ond * -.6, cy + .012, cz - .115, .15], [-ond, cy + .012 + A * .06, cz + .02, .226 + A * .075], [0, mel((cy + ey) / 2 + J * .03 - B * .006 - .012 + ballot, .275, A) - D * .04, mel(-.06, -.07, A), .243 + souffle * 1.6 + A * .055], [ond, ey, ez, .203 + souffle + A * .02], [ond, ey + .05 + A * .05, ez + .13 - A * .07, .155], [ond * .6, ey + .09 + A * .08, ez + .19 - A * .09, .1], [ond * .6, ey + .1 + A * .09, ez + .2 - A * .09, 0]]);
    // pattes : avant droite et arrière gauche ensemble
    const amp = .1 + va * .11, pied = (i, x, hx, hy, hz) => { const av = i < 2, ph = f + (i === 0 || i === 3 ? 0 : PI), s = Math.sin(ph), c = Math.cos(ph), m = e.v > .05 ? 1 - J : 0; let y = .035 + Math.max(0, c) * (.05 + va * .06) * m, z = hz + s * amp * m; if (J > .02) { const w = av ? mel(.3, .24, e.saut) : mel(-.34, -.06, Math.max(0, e.saut)); z = mel(z, hz + w, J); y = mel(y, av ? .2 + (e.saut < .5 ? .08 : -.08) : .12, J); }
      const P = [x, y, z], G = genou([hx, hy, hz], P, LPAT * (av ? .86 : .98), av ? -1 : 1); pat[i].forme([[hx * .55, hy + .05 - A * .05, hz - A * .1, 0], [hx * .75, hy + .03 - A * .05, hz - A * .06, av ? .095 : .125], [G[0], G[1], G[2], av ? .072 : .086], [P[0], P[1] + .035, P[2] - .01, .062], [P[0], P[1] + .012, P[2] + .045, .068], [P[0], P[1] + .002, P[2] + .095, .046], [P[0], P[1], P[2] + .115, 0]]); };
    pied(0, -.12, -.125, ey - .05, ez - .02 + A * .12); pied(1, .12, .125, ey - .05, ez - .02 + A * .12); pied(2, -.13 - A * .15, -.125 - A * .07, cy - .02 + A * .07, cz + .03 + A * .1); pied(3, .13 + A * .15, .125 + A * .07, cy - .02 + A * .07, cz + .03 + A * .1);
    // queue : basse quand il se faufile, en l'air quand il trotte, en goupillon quand il a peur
    const q = [], gr = .054 * (1 + p.peur * 1.5), leve = mel(mel(.55, .1, B), 1.25, va * (1 - B)) + p.peur * .6 - J * .3; let x = 0, y = cy + .03, z = cz - .1, a1 = PI, a2 = A > .5 ? 0 : leve * .4; for (let i = 0; i < 9; i++) { const u = i / 8, w = Math.sin(T * (2 + p.peur * 9) - i * .75) * (.12 + u * .3) * (1 - p.peur * .5); if (A > .5) { a1 = PI - (.25 + u * 2.1) * 1 + w * .5; y = mel(y, .05, .5); } else { a1 = PI + w * .55; a2 = leve * (.4 + u * .9) + w * .25 - (u > .7 ? .5 : 0) * (1 - B); } q.push([x, y, z, i === 0 ? .04 : i === 8 ? 0 : gr * (i === 7 ? .85 : 1)]); const l = .088, ca = A > .5 ? 1 : Math.cos(a2); x += Math.sin(a1) * l * ca; z += Math.cos(a1) * l * ca; if (A <= .5) y += Math.sin(a2) * l; } q.splice(1, 0, [...q[0]]); q[0][3] = 0; q[1][3] = gr; q[1][2] -= .01; queue.forme(q);
    // tête : elle reste stable pendant la marche, comme un vrai chat
    ra += (e.v > .1 ? 0 : Math.sin(T * .45) * .22 * A * (1 - D) - 0) * k(3) - ra * k(3); const hy = mel(haut + .24 - B * .1 - rebond * .8, .75, A) - D * .36, hz = mel(.42 + J * .08, .13 + D * .18, A); tete.position.set(ond * .4, hy, hz); tete.rotation.set(-p.haut * .5 + inc * .7 + D * .35 + (e.etourdi ? Math.sin(T * 7) * .12 : 0), p.regard + ra, Math.sin(T * .7) * .05 * A + (e.etourdi ? Math.cos(T * 7) * .22 : 0) + D * .12);
    p.cligne -= dt; if (p.cligne < 0) p.cligne = rnd(1.8, 5); const fe = D > .5 ? .06 : e.etourdi ? .5 : p.cligne < .13 ? .08 : e.malin ? .72 : 1; for (const o of yeux) { o.scale.y += (fe - o.scale.y) * k(30); const s = mel(.72, 1.25, borne(p.peur + (e.v < .1 ? .25 : 0))); o.userData.p.scale.set(s * (.75 + p.peur * .25), s * 1.1, .4); }
    for (const o of oreilles) { const s = o.userData.s; o.rotation.set(-.12 - p.peur * .5 - B * .15, s * .35, -s * (.24 + p.peur * .55 + (Math.sin(T * 1.7 + s) > .985 ? .25 : 0))); }
    // pans du bandeau
    p.mou += (e.v - p.mou) * k(5); pans.forEach((t, i) => { const s = i ? 1 : -1, L = []; let x = 0, y = tete.position.y + .06, z = tete.position.z - .28, b = -.9 + Math.min(1, p.mou / 4) * .95 + J * .5; for (let j = 0; j < 5; j++) { L.push([x, y, z, j === 4 ? .034 : .028 + j * .004]); const w = Math.sin(T * (3 + p.mou * 2.4) - j * 1.1 + i) * (.15 + p.mou * .06); x += (s * .035 + w * .05); y += Math.sin(b + w * .6) * .075; z -= Math.cos(b + w * .6) * .075; } t.forme(L); });
    // les biscuits se balancent sur le dos
    pile.position.set(ond, mel((cy + ey) / 2 + .228, .5, A) + J * .03, mel(-.08, -.24, A)); pile.rotation.x = -A * .3; p.tq += (borne(e.virage || 0, -5, 5) - p.tq) * k(5); bis.forEach((b, i) => { b.t = Math.min(1, b.t + dt * 4); const s = b.t * (1 + .3 * Math.sin(b.t * PI)); b.m.scale.setScalar(s); b.m.position.set(p.tq * .0012 * i * i + Math.sin(T * 5 + i * .6) * .004 * i * (.4 + va), .03 + i * .062, -Math.min(.15, va * .006 * i * i)); b.m.rotation.set(Math.sin(i * 2.1) * .07, i * 1.7, Math.cos(i * 1.7) * .07); });
  }
  const poil = m => m.children.find(o => o.userData.poil), corde = t => ({ m: t.m, poil: poil(t.m) }); // pour le relevé
  return { noeuds: { g, corps, tete, tronc: corde(tronc), queue: corde(queue), pat: pat.map(corde), pans: pans.map(t => ({ m: t.m })), oreilles, yeux: yeux.map(o => ({ o, p: o.userData.p })), pile, fant, bmat }, formes: [tronc, queue, ...pat, ...pans].flatMap(t => [t.g, poil(t.m)?.geometry]).filter(Boolean),
    g, corps, tete, pose, p, bandeau, cache(v) { fant.forEach(f => f.visible = v); }, biscuits(n, modele) { while (bis.length > n) pile.remove(bis.pop().m); while (bis.length < n) { const m = modele(); m.scale.setScalar(0); m.traverse(o => { if (o.isMesh) o.renderOrder = 2; }); pile.add(m); bis.push({ m, t: 0 }); } } };
}
