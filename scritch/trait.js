// Le trait : les points du doigt, du stylet ou de la souris deviennent une courbe lisse et continue, puis la matière de l'outil.
import * as THREE from 'three';
const borne = (v, a, b) => Math.max(a, Math.min(b, v)), hasard = (a, b) => a + Math.random() * (b - a), BLANC = '#fbf8f0';
export const TAILLES = [.55, 1, 1.95];
// r : rayon en unités · pas : écart entre deux points, en rayons · genre : recette de encre.js
const OUTILS = {
  crayon: { r: .06, pas: .3, genre: 'crayon' }, feutre: { r: .095, pas: .22, genre: 'feutre' }, craie: { r: .15, pas: .26, genre: 'craie' }, gomme: { r: .27, pas: .22, genre: 'gomme' }, eponge: { r: .52, pas: .16, genre: 'eponge' },
  aquarelle: { r: .2, pas: .28, genre: 'eau' }, paillettes: { r: .42, pas: .5, genre: 'paillette' }, tampon: { r: .55, pas: 1e9, genre: 'tampon' }, brosse: { r: .8, pas: .35, genre: 'goutte' }, pinceau: { r: .17, pas: .5, poils: 1 }, doigt: { r: .2, pas: .34, poils: 1 },
};
export function creerTraits(encre, { tactile, effets, versMonde }) {
  let sup = null; const gestes = new Map(), libres = [7, 6, 5, 4, 3, 2, 1, 0], gouttes = [], lin = h => new THREE.Color(h), etat = { propre: { pinceau: false, aquarelle: false }, motif: 0, seaux: 0, sec: false };
  // comment chaque outil se fond dans le support
  function fonte(o, coul) {
    const c = lin(coul), blanc = coul === BLANC, cv = v => Math.max(v, sup.couvre);
    switch (o) {
      case 'crayon': return { mode: 0, c, couvre: blanc ? .9 : cv(.34), matiere: [-1, 0, .8, .4] };
      case 'feutre': return { mode: 0, c, couvre: blanc ? .94 : cv(.03), matiere: [-1, 0, 0, .8], boit: .06 + sup.buvard };
      case 'craie': return { mode: 0, c, couvre: .93, matiere: [.13, 0, 1, .6] };
      case 'gomme': return { mode: 1, force: .92 };
      case 'eponge': return sup.vitre ? { mode: 1, force: .9 } : { mode: 1, force: .86, c, eau: sup.boire || sup.coule ? .3 : .2, pig: 0 };
      case 'aquarelle': { const p = etat.propre.aquarelle || blanc ? 0 : 1; if (sup.vitre) return { mode: 0, force: 0, c, eau: .8, pig: .75 * p, matiere: [-1, 0, 0, 0] }; if (sup.couvre > .8) return { mode: 1, force: .55, c, eau: .7, pig: 0 }; return { c, eau: .8, pig: .62 * p }; }
      case 'paillettes': return { mode: 2, c };
      case 'tampon': return { mode: 0, c, couvre: blanc ? .95 : cv(.12), matiere: [-1, .25, 0, .8] };
      case 'brosse': return { mode: 0, c, couvre: .97, matiere: [.5, 1, 0, 1] };
    }
  }
  const fini = g => g.longueur < .16 && performance.now() - g.t0 < 420;
  function debut(id, o, coul, taille, x, y, p = null) {
    if (gestes.has(id) || !libres.length) return null; if (!gestes.size) encre.debut(); const k = OUTILS[o], g = { id, o, k, coul, taille, r: k.r * (o === 'tampon' ? [.7, 1, 1.5][taille] : TAILLES[taille]), rang: libres.pop(), x, y, rx: x, ry: y, p0: null, p1: { x, y, t: performance.now() }, m: { x, y }, P: p ?? .62, Pb: p, v: 0, dx: 1, dy: 0, reste: 0, longueur: 0, sortie: [], t0: performance.now(), immobile: 0, graine: Math.random(), charge: 1, neuf: true, dern: { x, y }, taper: 0 };
    if (k.poils) { const vide = o === 'doigt' || etat.propre.pinceau; g.vide = vide; if (vide) encre.charger(g.rang, lin('#fff'), 0, 1, true); else encre.charger(g.rang, lin(coul), 1, etat.sec ? 1 : .84); }
    gestes.set(id, g); if (o === 'tampon') g.dx = Math.cos(g.a = hasard(-.22, .22)), g.dy = Math.sin(g.a); emettre(g, x, y); return g;
  }
  function emettre(g, x, y) { g.sortie.push([x, y, g.P, g.dx, g.dy, g.v]); }
  // un nouveau point d'appui ; p : pression réelle du stylet, sinon elle vient de la vitesse
  function bouge(g, x, y, t, p = null) {
    const d = Math.hypot(x - g.rx, y - g.ry); if (d < .004) return; const dt = Math.max(1, t - g.p1.t) / 1000; g.v += (d / dt - g.v) * Math.min(1, dt * 30); g.rx = x; g.ry = y; g.immobile = 0;
    const but = p ?? borne(1.02 - g.v / 34, .3, 1); g.P += (but - g.P) * (p === null ? .22 : .6); g.x += (x - g.x) * .82; g.y += (y - g.y) * .82; const n = { x: g.x, y: g.y, t }, m = { x: (g.p1.x + n.x) / 2, y: (g.p1.y + n.y) / 2 }; courbe(g, g.m, g.p1, m); g.m = m; g.p1 = n;
  }
  function courbe(g, a, c, b) { // une courbe douce de a à b, tirée vers c, marchée à pas réguliers
    const l = Math.hypot(c.x - a.x, c.y - a.y) + Math.hypot(b.x - c.x, b.y - c.y); if (l < 1e-5) return; const pas = Math.max(.006, g.r * g.k.pas), n = Math.max(2, Math.min(80, Math.ceil(l / pas * 2) + 2)); let px = a.x, py = a.y;
    for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, x = u * u * a.x + 2 * u * t * c.x + t * t * b.x, y = u * u * a.y + 2 * u * t * c.y + t * t * b.y, d = Math.hypot(x - px, y - py); if (d < 1e-6) continue; const dx = (x - px) / d, dy = (y - py) / d; if (g.o !== 'tampon') { g.dx = dx; g.dy = dy; } let s = pas - g.reste; while (s <= d) { emettre(g, px + dx * s, py + dy * s); s += pas; } g.reste = d - (s - pas); g.longueur += d; px = x; py = y; }
  }
  function fin(id, annule) { const g = gestes.get(id); if (!g) return null; if (!annule) courbe(g, g.m, g.p1, { x: g.rx, y: g.ry }); verser(g); gestes.delete(id); libres.push(g.rang); return g; }
  function verser(g) { // ce qui attend devient de la matière
    const l = g.sortie; if (!l.length) return; g.sortie = []; const o = g.o, r = g.r;
    if (g.k.poils) {
      const max = tactile ? 20 : 42, saut = Math.max(1, l.length / max); if (o === 'doigt' && sup.vitre) encre.poser('lisse', l.map(p => [p[0], p[1], r * .86, 1]), { mode: 0, force: 0, matiere: [-1, 0, 0, 0] });
      for (let i = 0; i < l.length; i += saut) { const p = l[Math.min(l.length - 1, Math.floor(i + saut) - 1)]; let tx = p[3], ty = p[4]; if (!g.neuf) { const ps = tx * g.tx + ty * g.ty; const k = ps < -.3 ? 1 : .45; tx = g.tx + (tx - g.tx) * k; ty = g.ty + (ty - g.ty) * k; const n = Math.hypot(tx, ty) || 1; tx /= n; ty /= n; } g.taper = Math.min(1, g.taper + .13); const q = r * (o === 'doigt' ? 1 : (.62 + .5 * p[2]) * (.72 + .28 * g.taper)), d = Math.hypot(p[0] - g.dern.x, p[1] - g.dern.y); g.charge = Math.max(0, g.charge - d / (13 + r * 34) * (etat.sec ? .5 : 1));
        encre.brosser(g.rang, g.dern.x, g.dern.y, p[0], p[1], tx, ty, q, g.vide ? { vide: true, poudre: 1, prend: o === 'doigt' ? .34 : .5, perte: .02, force: .8 } : { prend: etat.sec ? .035 : .2, perte: d / (13 + r * 34) * (etat.sec ? .5 : 1) }); g.tx = tx; g.ty = ty; g.neuf = false; g.dern = { x: p[0], y: p[1] }; }
      encre.frais = 40; if (!g.vide && sup.coule && g.charge > .55 && g.v < 9 && Math.random() < l.length * .006 * sup.coule * (etat.sec ? 0 : 1)) goutter(g.dern.x + hasard(-.5, .5) * r, g.dern.y - r * .5, g.coul, hasard(.035, .06));
    } else if (o === 'brosse') {
      const pts = []; for (const p of l) for (let i = 0, n = 5 + Math.random() * 9; i < n; i++) { const a = Math.random() * 6.283, e = r * Math.sqrt(-Math.log(1 - Math.random() * .97)) * .62, q = .014 + .12 * Math.random() ** 7 * (.6 + g.taille * .5); pts.push([p[0] + Math.cos(a) * e + p[3] * p[5] * .012, p[1] + Math.sin(a) * e + p[4] * p[5] * .012, q, 1, 1, 0, Math.random(), 0]); }
      encre.poser('goutte', pts, fonte(o, g.coul)); encre.frais = 40; if (sup.coule) for (const p of pts) if (p[2] > .075 && Math.random() < (etat.sec ? .12 : .5)) goutter(p[0], p[1], g.coul, p[2] * .5);
    } else {
      const f = fonte(o, g.coul), pts = l.map(p => { const P = p[2]; let q = r; if (o === 'crayon') q = r * (.8 + .5 * P); else if (o === 'feutre') q = r * (.92 + .14 * P); else if (o === 'craie') q = r * (.75 + .4 * P); else if (o === 'aquarelle') q = r * (.6 + .75 * P); return [p[0], p[1], q, P, p[3], p[4], g.graine + (o === 'paillettes' ? Math.random() : 0), etat.motif]; }); encre.poser(OUTILS[o].genre, pts, f);
      const e = pts.at(-1); if (sup.coule && (o === 'eponge' || (o === 'aquarelle' && sup.vitre)) && Math.random() < l.length * .02) goutter(e[0] + hasard(-.6, .6) * r, e[1] - r * .6, o === 'aquarelle' && !etat.propre.aquarelle ? g.coul : null, hasard(.03, .05));
    }
    if (sup.vitre && Math.random() < l.length * .012 && o !== 'feutre' && o !== 'crayon' && !(g.k.poils && !g.vide)) goutter(l.at(-1)[0] + hasard(-.6, .6) * r, l.at(-1)[1] - r * .7, null, hasard(.028, .055));
    const p = l.at(-1), w = () => versMonde(p[0], p[1]); if (o === 'craie' && Math.random() < .55) effets.jet(w(), 1, { c: g.coul, t: .16, d: 1, v: .35, haut: .35 }); else if (o === 'gomme' && Math.random() < l.length * .22) effets.jet(w(), 1, { c: ['#f2789f', '#e9a3ba', '#fbeee2'], t: .05, d: 2.2, v: 1.1, haut: 1.4, genre: 1, sol: w().y + .01 }); else if (o === 'paillettes') { const q = w(); effets.jet(q.clone().setY(q.y + .55), 5, { c: [g.coul, '#fff3cf'], t: .045, d: .5, v: .8, haut: .1, genre: 2, etale: r * .6, sol: q.y + .01 }); } else if (o === 'brosse' && Math.random() < .8) effets.jet(w(), 2, { c: g.coul, t: .055, d: .45, v: 2.4, haut: 2.6, genre: 3, etale: .3 });
  }
  function goutter(x, y, coul, r) { if (gouttes.length < 22) gouttes.push({ x, y, v: 0, r, coul, t: 0, att: Math.random() * .7, phase: Math.random() * 9 }); }
  function couler(dt) {
    for (let i = gouttes.length; i--;) { const g = gouttes[i]; g.t += dt; if (g.t < g.att) continue; const k = Math.sin(g.t * 1.7 + g.phase) + Math.sin(g.t * .6 + g.phase * 2); g.v += ((k > -.4 ? sup.coule * (.7 + r2(g) * 6) : 0) - g.v) * Math.min(1, dt * 3); const d = g.v * dt; g.y -= d; g.x += Math.sin(g.y * 5 + g.phase) * d * .12; g.r -= d * (g.coul ? .012 : .0075); if (g.r < .016 || g.y < -encre.h / 2 || g.t > 14) { gouttes.splice(i, 1); continue; } if (d > .0005) { const n = Math.max(1, Math.ceil(d / (g.r * .5))), pts = []; for (let j = 0; j < n; j++) pts.push([g.x, g.y + d * j / n, g.r * (g.coul ? 1 : .9), 1, 1, 0, g.phase]); encre.poser(g.coul ? 'goutte' : 'lisse', pts, g.coul ? { mode: 0, c: lin(g.coul), couvre: .97, matiere: [.55, 1, 0, 1] } : sup.vitre ? { mode: 0, force: 0, matiere: [-1, 0, 0, 0] } : { mode: 1, force: .35 }); } }
  }
  const r2 = g => g.r * 4;
  return {
    etat, gestes, gouttes, debut, bouge, fin, fini, goutter, regler(s) { sup = s; gouttes.length = 0; },
    rincer() { for (let i = 0; i < 8; i++) encre.charger(i, lin('#fff'), 0, 1, true); },
    vivre(dt) { for (const g of gestes.values()) { g.immobile += dt; if (g.immobile > .05) g.v *= Math.exp(-dt * 14); if (g.immobile > .12) { if (g.o === 'feutre' && sup.buvard > .04) { const k = 1 + sup.buvard * 3.4 * (1 - Math.exp(-(g.immobile - .12) * .8)); encre.poser('feutre', [[g.x, g.y, g.r * k, 1, 1, 0, 0, 0]], fonte('feutre', g.coul)); } else if (['brosse', 'paillettes'].includes(g.o) || (g.o === 'aquarelle' && g.immobile % .3 < dt)) { if (g.o === 'aquarelle') encre.masqueNeuf(); emettre(g, g.x, g.y); } } verser(g); } couler(dt); },
  };
}
