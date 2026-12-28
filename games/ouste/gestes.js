// Les gestes du combat, joués comme de petites scènes. Chaque scène est une suite d'étapes : « yield 0.5 » attend, « yield () => … » attend que ce soit vrai.
// c : le théâtre fourni par jeu.js (acteurs, anneau, effets, bruits, frappe) ; h : le héros ; r : sa cible.
const { sin, cos, PI, max, min } = Math, tenir = (y = .95, z = .34, e = .13) => [[-e, y, z], [e, y, z]];
const CREME = ['#fffaf2', '#fff0dc', '#ffd2de'], EAU = ['#8fdcff', '#d6f4ff', '#5cbcf2'], FETE = ['#ff6a5a', '#ffd45a', '#4fd0c0', '#ff8fc0', '#a98aff'];

export const HEROIQUES = {
  // elle court jusqu'au Ronchon et le chatouille avec sa plume
  *guili(c, h, r, agir) {
    c.vue('duo', h, r); c.son.elan(); c.aller(h, r.x - r.b.r - .55, r.z + .22, 6.5); yield () => !h.but; h.cible = r; const a = c.anneau(r, 1.05); const P = c.P.plume; P.visible = true; let u = 0;
    const agite = c.anime(dt => { u += dt; const v = a.fini ? 1 : .4; h.cmd = { mains: [[-.12 + sin(u * 21) * .1 * v, .82 + cos(u * 17) * .08, .5], [.2, .74, .44 + sin(u * 23) * .07 * v]], penche: [0, .1], humeur: a.fini ? 'joie' : 'effort', calme: 1 }; c.main(h, 0, P, .02, .5 + sin(u * 21) * .35 * v); }); r.cmd = { humeur: 'grogne', sq: .96 };
    yield () => a.fini; agir(a.note); r.cmd = { humeur: 'chatouille' }; for (let i = 0; i < 3; i++) { c.fx.jette(7, r.x, r.b.haut * .6, r.z + .3, { c: FETE, f: 1, t: .14, v: 1.8, h: 2.4 }); c.son.rire(i); yield .24; } agite.fin = 1; P.visible = false; h.cmd = {}; c.repos(r); c.rentrer(h); yield () => !h.but;
  },
  // la tarte tourne sur elle-même et finit sur le nez
  *tarte(c, h, r, agir) {
    c.vue('duo', h, r); const P = c.P.tarte; P.visible = true; let u = 0; const D = 1.15, L = .6; const a = c.anneau(r, D), X = r.x - r.b.r * .7, Y = r.b.haut * .5; let s = null; c.son.elan();
    const vol = c.anime(dt => { u += dt; if (u < L) { const k = min(1, u / L); h.cmd = { mains: [[-.2, .8 + k * .75, .3 - k * .5], [.26, .75, .35]], tw: -.5 * k, humeur: 'effort' }; c.main(h, 0, P, .1); P.rotation.set(0, u * 3, 0); } else { s ||= P.position.clone(); const k = min(1, (u - L) / (D - L)); h.cmd = { mains: [[-.05, .95, .62], [.3, .6, .1]], tw: .45, penche: [0, .12] }; P.position.set(s.x + (X - s.x) * k, s.y + (Y - s.y) * k + sin(k * PI) * .9, s.z + (r.z - s.z) * k); P.rotation.set(0, 0, -PI / 2 * k - sin(k * PI) * 6.28); } });
    yield () => a.fini; vol.fin = 1; P.visible = false; agir(a.note); r.cmd = { humeur: 'touche' }; c.son.splatch(); c.fx.jette(34, X, Y, r.z + .15, { c: CREME, t: .22, v: 2.6, h: 2.6, dx: -.8, g: 8, f: 3 }); c.fx.jette(10, X, Y, r.z + .1, { c: ['#e8344e', '#ff8f9a'], t: .13, v: 2, h: 3, g: 8, f: 3 }); c.secoue(.05); yield .35; r.cmd = { humeur: 'etonne' }; h.cmd = {}; yield .6; c.repos(r);
  },
  // un grand seau d'eau fraîche
  *seau(c, h, r, agir) {
    c.vue('duo', h, r); const P = c.P.seau; P.visible = true; let u = 0, jet = 0; const D = 1.1, L = .68; c.aller(h, h.x0 + .7, h.z0 + (r.z - h.z0) * .3, 5); yield () => !h.but; h.cible = r; const a = c.anneau(r, D); c.son.elan();
    const v = c.anime(dt => { u += dt; const k = min(1, u / L), j = max(0, min(1, (u - L) / .18)); h.cmd = { mains: tenir(.72 - k * .08 + j * .4, .36 - k * .34 + j * .56, .17), tw: 0, penche: [0, -.1 * k + .24 * j], humeur: 'effort' }; c.main(h, 2, P, -.16); P.rotation.set(0, h.b.g.rotation.y, 0); P.rotateX(-.35 * k + j * 1.7);
      if (u > L && u < D + .1) { jet += dt; const q = r.x - P.position.x, w = r.z - P.position.z, T = .42; c.fx.jette(5, P.position.x + .1, P.position.y + .3, P.position.z, { c: EAU, f: 3, t: .17, v: .5, dx: q / T, dz: w / T, h: 2.6, g: 8, fr: 0, vie: .5, r: .06 }); } });
    yield () => a.fini; agir(a.note); r.cmd = { humeur: 'touche' }; c.son.plouf(); c.fx.jette(38, r.x - .2, r.b.haut * .6, r.z + .2, { c: EAU, f: 3, t: .15, v: 2.4, h: 3.4, g: 9 }); if (r.d.besoin === 'chaud' || r.d.id === 'bouillotte') c.fx.jette(5, r.x, r.b.haut * .9, r.z - .2, { c: ['#ffffff', '#e8f0ff'], t: .42, v: .6, h: 1.6, g: -.5, vie: 1, gro: .8 }); yield .3; v.fin = 1; P.visible = false; r.cmd = { humeur: 'etonne' }; h.cmd = {}; yield .55; c.repos(r); c.rentrer(h); yield () => !h.but;
  },
  // la grande farce : une pirouette, une pluie de confettis, et tout le monde se tord de rire
  *farce(c, h, r, agir) {
    const L = c.ronchons(); c.vue('large'); c.aller(h, h.x0 + .5, h.z0, 6); yield () => !h.but; h.cible = L[0]; const a = c.anneau(h, 1.2, 'or'); let u = 0; c.son.monte(); const s = c.anime(dt => { u += dt; const k = min(1, u / 1.2); h.saut = sin(k * PI) * 1.7; h.vrille = k * PI * 4; h.cmd = { mains: [[-.45, 1.15, .1], [.45, 1.15, .1]], humeur: 'joie', calme: 1 }; c.fx.jette(1, h.x, 1 + h.saut, h.z, { c: ['#ffe27a', '#fff6c8'], f: 2, t: .22, v: .6, h: .4, g: 1 }); });
    yield () => a.fini; s.fin = 1; h.saut = h.vrille = 0; agir(a.note); c.son.fete(); for (const q of L) q.cmd = { humeur: 'chatouille' }; for (let i = 0; i < 5; i++) { for (const q of L) { c.fx.jette(12, q.x + (Math.random() - .5), 3, q.z, { c: FETE, f: 1, t: .2, v: 1.6, h: .8, g: 3, vie: 1.5, fr: .8 }); } if (i < 4) c.son.rire(i); yield .19; } h.cmd = {}; for (const q of L) c.repos(q); c.rentrer(h); yield () => !h.but;
  },
  // un énorme gâteau partagé : le sourire revient
  *gouter(c, h, r, agir) {
    c.vue('equipe'); const P = c.P.gateau; P.visible = true; const a = c.anneau(h, 1.15, 'or'); let u = 0; c.son.monte(); const s = c.anime(dt => { u += dt; const k = min(1, u / .5); h.cmd = { mains: tenir(1.0 + .72 * k, .3 - .22 * k, .27), humeur: a.fini ? 'joie' : 'effort', calme: 1 }; c.main(h, 2, P, .04); P.scale.setScalar(.4 + .7 * k); P.rotation.y = u * 1.4; c.fx.jette(1, P.position.x, P.position.y + .4, P.position.z, { c: ['#ffe27a', '#ffffff'], f: 2, t: .16, v: 1, h: .8, g: 1 }); });
    yield () => a.fini; agir(a.note); for (const q of c.heros()) { q.cmd = q === h ? q.cmd : { humeur: 'joie' }; c.fx.jette(16, q.x, 1.3, q.z + .2, { c: ['#ff8fb0', '#ffd2de', '#ffe27a'], f: 2, t: .2, v: 1.2, h: 2, g: 1.4, vie: 1.3 }); } yield 1.45; s.fin = 1; P.visible = false; P.scale.setScalar(1); h.cmd = {}; for (const q of c.heros()) c.repos(q);
  },
  // il gonfle les joues, et une bulle se pose autour de chacun
  *bulle(c, h, r, agir) {
    c.vue('equipe'); const a = c.anneau(h, 1.15, 'or'); let u = 0; c.son.souffle(); const s = c.anime(dt => { u += dt; h.cmd = { joues: min(1, u / .5), mains: tenir(1.0, .42, .16), penche: [0, .08] }; if (Math.random() < dt * 26) c.fx.jette(1, h.x + .55, 1.12, h.z + .1, { c: ['#e6fbff', '#bfeaff'], f: 3, t: .24, v: .5, h: 1, g: -.6, dx: 1, vie: 1.2 }); });
    yield () => a.fini; s.fin = 1; h.cmd = {}; agir(a.note); c.heros().forEach(q => { c.fx.onde(q.x, .8, q.z, 2.6, '#bfeaff', 1); c.repos(q); }); yield 1.35;
  },
};

// les Ronchons : ils bousculent, soufflent leur vapeur ou tapent du pied
export const RONCHONNEURS = {
  *foncer(c, r, V, agir) {
    const h = V[0]; c.vue('danger', h, r); r.cmd = { humeur: 'prepare' }; c.son.grogne(r.d.id); yield .55; const a = c.anneau(h, .95, 'rouge'), x0 = r.x, z0 = r.z, X = h.x0 + .85, Z = h.z0; let u = 0; let pas = 0; const s = c.anime(dt => { u += dt; const k = max(0, min(1, (u - .3) / .65)), e = k * k; if (k > pas / 6 && pas < 6) { c.son.galop(pas++); c.fx.jette(3, r.x, .1, r.z, { c: ['#d9c2b0', '#b9a2a0'], t: .26, v: .8, h: .8, g: 1, gro: 1 }); } r.x = x0 + (X - x0) * e; r.z = z0 + (Z - z0) * e; r.cmd = { humeur: 'prepare', vite: k > 0 }; });
    yield () => a.fini; s.fin = 1; const L = agir(a.note); r.cmd = { humeur: L[0].esquive || L[0].bulle ? 'etonne' : 'prepare', sq: .8 }; if (!L[0].esquive) c.secoue(.05); c.nuage(h, L[0].esquive ? 4 : 8); yield 1.05; r.cmd = { humeur: 'grogne', vite: true }; const x1 = r.x, z1 = r.z; u = 0; c.anime(dt => { u += dt; const k = min(1, u / .55); r.x = x1 + (r.x0 - x1) * k; r.z = z1 + (r.z0 - z1) * k; return k >= 1; }); yield .6; c.repos(r);
  },
  *vapeur(c, r, V, agir) {
    const h = V[0]; c.vue('danger', h, r); r.cmd = { humeur: 'prepare' }; c.son.siffle(); const q = c.anime(() => { if (Math.random() < .5) c.fx.jette(1, r.x - .8, 1.05, r.z + .2, { c: ['#ffffff', '#ffe6da'], t: .4, v: .3, h: 1.4, g: -.6, vie: .8, gro: 1 }); }); yield .6; const a = c.anneau(h, .95, 'rouge'); let u = 0, jet = 0; const s = c.anime(dt => { u += dt; if (u > .42 && !jet) { jet = 1; c.son.jet(); } if (u > .42) { const T = .5; c.fx.jette(3, r.x - .9, 1.05, r.z + .15, { c: ['#ffffff', '#ffe0d0', '#ffc9b4'], t: .42, v: .3, dx: (h.x - r.x + .9) / T, dz: (h.z - r.z) / T, h: .1, g: -.2, fr: 0, vie: .55, gro: 1.2 }); } r.cmd = { humeur: 'prepare', sq: 1 + (u > .42 ? -.12 : u * .3) }; });
    yield () => a.fini; const L = agir(a.note); s.fin = q.fin = 1; yield 1.1; c.repos(r);
  },
  *colere(c, r, V, agir, tous) {
    c.vue(tous ? 'colere' : 'danger', V[0], r); r.cmd = { humeur: 'prepare' }; c.son.grogne(r.d.id); if (tous) c.annonce('Grosse colère !'); yield tous ? .95 : .6; const a = c.anneau(tous ? r : V[0], 1.05, 'rouge'); let u = 0, vol = 0; const s = c.anime(dt => { u += dt; const k = max(0, min(1, (u - .35) / .7)); if (k > 0 && !vol) { vol = 1; c.son.envol(); } r.cmd = { humeur: 'prepare', saut: sin(k * PI) * (tous ? 1.5 : .9), sq: k > 0 && k < 1 ? 1.12 : .92 }; });
    yield () => a.fini; s.fin = 1; const L = agir(a.note); r.cmd = { humeur: 'prepare', sq: .74 }; c.son.boum(); c.secoue(.12); for (let i = 0; i < 3; i++) c.fx.onde(r.x - .5 - i * .9, .08, r.z, 4 + i * 2.4, '#ffe2c0'); c.fx.jette(26, r.x - .8, .2, r.z, { c: ['#d9c2b0', '#b9a2a0'], t: .5, v: 4, h: 1.2, g: 1.5, gro: 1 }); L.forEach(o => { if (!o.esquive) c.nuage(c.de(o.a), 7); }); yield 1.2; c.repos(r);
  },
};
export const FACON = { piquou: 'foncer', bougonnet: 'foncer', bouillotte: 'vapeur', ronchon: 'colere' };
