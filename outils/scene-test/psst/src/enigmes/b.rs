//! Énigmes 6 à 10 : la balance, les engrenages, la fontaine, la photo déchirée, les empreintes.
use crate::{base::*, regles::*};
use libm::{atan2, cos, floor, sin};
use std::{f64::consts::PI, sync::Arc};
use vivant::{volumes::Courbe, *};

pub fn monter(c: &mut Ctx) -> Box<dyn Enigme> { match c.id { 5 => Box::new(LaBalance::neuve(c)), 6 => Box::new(LesRoues::neuves(c)), 7 => Box::new(LaFontaine::neuve(c)), 8 => Box::new(LaPhoto::neuve(c)), _ => Box::new(QuiMarche::neuf(c)) } }

/* ── 6. Les poids plume ── */
const PLACES: [[f64; 2]; 5] = [[0., 0.1], [-0.42, -0.15], [0.42, -0.15], [-0.2, -0.5], [0.25, 0.48]];
struct LaBalance { fe: N, pg: N, pd: N, bg: N, b: Bocal, pen: f64, vp: f64 }
impl LaBalance {
    fn neuve(c: &mut Ctx) -> LaBalance { let bg = c.n("b.g"); let b = Bocal::nouveau(c, "b", v(0., 0., 0.), 0.58, 1.1); c.lueurs[b.l].e = 0.62; c.l(b.l).taille(0.62); for (i, n) in c.liste("a").into_iter().enumerate() { c.prise(no("a", i), n, prise(Mode::Pose, 0.62).pied(0.55).haut(1.5)); } c.cadre = Cadre { vue: Vue { h: 7.4, y: 1.05, inc: 0.5, l: 8.7, ..VUE }, obstacles: vec![(0., -0.75, 1.1)], zone: [3.8, 1.3, 3.4], ..Cadre::default() }; LaBalance { fe: c.n("fe"), pg: c.n("pg"), pd: c.n("pd"), bg, b, pen: -0.2, vp: 0. } }
    fn plateau(&self, q: f64) -> V { v(q * cos(self.pen) * 2.05, 1.2 + q * sin(self.pen) * 2.05, -0.75) }
}
impl Enigme for LaBalance {
    fn cibles(&self, c: &Ctx, id: Id) -> Vec<Cible> { let mut l = vec![]; if !etat!(c, Balance).plateau[id.i()] { l.push(Cible { k: mot("plateau"), p: self.plateau(1.) + v(0., 0.12, 0.1), r: 1.15 }); } l.push(Cible { k: mot("pierre"), p: self.plateau(-1.) + v(0., 0.12, 0.1), r: 1. }); l }
    fn chez(&self, c: &Ctx, id: Id) -> Option<V> { let e = etat!(c, Balance); let i = id.i(); if !e.plateau[i] { return None; } let q = PLACES[e.plateau[..i].iter().filter(|p| **p).count()]; Some(self.plateau(1.) + v(q[0], 0.08, q[1])) }
    fn ev(&mut self, c: &mut Ctx, f: &Fait, _: Option<&Coup>) -> bool { if f.e == "pese" || f.e == "trop" { let p = etat!(c, Balance).poids[f.i]; c.son_a("choc", &[3. + p as f64]); self.vp += 0.4; return true; } if f.e == "nonPierre" { let p = c.l(self.b.l).p; c.signe(OH, p + v(0., 1.2, 0.), MONTE); } false }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let d = { let e = etat!(c, Balance); (e.cible - e.somme()) as f64 }; self.vp += (borne(d * 0.045, -0.3, 0.3) - self.pen) * 26. * dt; self.vp *= libm::exp(-dt * 2.9); self.pen += self.vp * dt; c.m[self.fe].r.2 = self.pen; let (g, r) = (self.plateau(-1.), self.plateau(1.)); c.m[self.pg].p = g; c.m[self.pd].p = r; c.m[self.bg].p = g + v(0., 0.06, 0.); if c.phase != Phase::Gagne { c.l(self.b.l).p = g + v(0., 0.56, 0.); }
        let m = &mut c.lueurs[self.b.l].f.mine; if d < 0. { *m = Mine::Peur; } else if *m == Mine::Peur { *m = Mine::Content; }
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { self.b.fin(c, k); let y = self.plateau(-1.).1 + 0.56 + doux(0.35, 1., k) * 1.5; c.l(self.b.l).p.1 = y; }
}

/* ── 7. La mécanique ── */
struct LesRoues { ax: [V; 5], g: Vec<N>, g0: N, g4: N, ma: N, cl: N, l: usize, ang: f64, vit: f64 }
impl LesRoues {
    fn neuves(c: &mut Ctx) -> LesRoues {
        let ax = etat!(c, Engrenages).axes().map(|p| v(p[0], 0.24, p[1] - 0.75)); let larg = ax.iter().map(|p| p.0.abs()).fold(0., f64::max) + 0.95; let l0 = c.m.plus["engrenages"]["larg"].as_f64().unwrap_or(larg); for (n, k) in c.liste("pls").into_iter().zip([larg / l0, (larg * 2. - 0.3) / (l0 * 2. - 0.3)]) { c.m[n].e.0 = k; } for (i, n) in c.liste("clous").into_iter().enumerate() { c.m[n].p.0 = if i < 2 { -1. } else { 1. } * (larg - 0.16); }
        for q in ["pieds", "tiges"] { for (i, n) in c.liste(q).into_iter().enumerate() { let o = &mut c.m[n].p; o.0 = ax[i + 1].0; o.2 = ax[i + 1].2; } } let g = (0..4).map(|i| { let w = c.n(&format!("g.{i}.w")); let r = rayon_roue(i); c.prise(no("g", i), w, prise(Mode::Pose, r).pied(r * 1.02).cy(0.15).haut(0.9)); c.n(&format!("g.{i}.r")) }).collect();
        let (g4, mw, cl) = (c.n("g4"), c.n("mw"), c.n("cl")); c.m[g4].p = ax[4]; c.m[mw].p = ax[0]; c.m[cl].p = ax[4] + v(0., 0.34, 0.); c.prise(mot("manivelle"), mw, Prise { pas: PI / 2., ..prise(Mode::Tourne, 0.8).cy(0.4).raide() }); let l = c.lueur_de(ax[4] + v(0., 0.68, 0.), 0.95, c.teinte);
        c.cadre = Cadre { vue: Vue { h: 7.3, y: 0.2, z: 0.45, l: 8.8, ..VUE }, zone: [3.8, 1.9, 3.4], ..Cadre::default() }; LesRoues { ax, g, g0: c.n("g0"), g4, ma: c.n("ma"), cl, l, ang: 0., vit: 0. }
    }
    /// l'angle de la roue suivante, pour que les dents s'emboîtent
    fn suivant(&self, i: usize, th: f64, ni: f64, nj: f64) -> f64 { let (a, b) = (self.ax[i], self.ax[i + 1]); let f = atan2(b.2 - a.2, b.0 - a.0); let u = (f - th) * ni / (2. * PI); f + PI - (0.5 - u) * 2. * PI / nj }
}
impl Enigme for LesRoues {
    fn cibles(&self, _: &Ctx, id: Id) -> Vec<Cible> { if id.de("g") { (0..3).map(|k| Cible { k: no("x", k), p: self.ax[k + 1], r: 0.8 }).collect() } else { vec![] } }
    fn chez(&self, c: &Ctx, id: Id) -> Option<V> { if !id.de("g") { return None; } etat!(c, Engrenages).axe.iter().position(|a| *a == Some(id.i())).map(|k| self.ax[k + 1]) }
    fn ev(&mut self, c: &mut Ctx, f: &Fait, _: Option<&Coup>) -> bool { if f.e == "marche" { self.vit = 9.; } if f.e == "tourne" { self.vit = 6.5; for i in 0..4 { c.apres(i as f64 * 0.09, 9); } c.apres(0.35, f.n as u32); return true; } if f.e == "nonGros" { c.signe(OH_ROUGE, self.ax[2] + v(0., 1.4, 0.), MONTE); } false }
    fn suite(&mut self, c: &mut Ctx, k: u32) { if k == 9 { c.son("tourne"); } else { c.signe(QUOI, self.ax[k as usize] + v(0.3, 1.1, 0.), MONTE); } }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let (axe, n) = { let e = etat!(c, Engrenages); (e.axe, e.entraine()) }; self.vit = (self.vit - dt * 9.).max(if c.phase == Phase::Gagne { 5. } else { 0. }); self.ang += self.vit * dt; let mut th = self.ang; c.m[self.g0].r.1 = -th; c.m[self.ma].r.1 = -th; let mut d = 14.;
        for i in 0..3 { let Some(g) = axe[i] else { break }; if i >= n { break; } let m = DENTS[g] as f64; th = self.suivant(i, th, d, m); c.m[self.g[g]].r.1 = -th; d = m; } if n == 4 { let a = -self.suivant(3, th, d, 14.); c.m[self.g4].r.1 = a; c.m[self.cl].r.1 = a; } for i in 0..4 { if !axe.contains(&Some(i)) && c.tient(no("g", i)) { c.m[self.g[i]].r.1 += dt * 1.2; } }
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { let y = self.ax[4].1; c.m[self.cl].p.1 = y + 0.34 + doux(0.1, 0.8, k) * 2.2; c.l(self.l).p.1 = y + 0.68 + doux(0.5, 1., k) * 0.7; }
}

/* ── 8. La fontaine ── */
const PU: f64 = 0.27; const SOCLE: V = V(1.15, 0.27, -1.15);
struct Carafe { w: N, e: N, h: f64, n: f64, t: f64 }
struct LaFontaine { v: Vec<Carafe>, eau: N, jet: N, lat: N, tete: N, plv: f64, bois: f64, bal: f64, pr: Coffret }
impl LaFontaine {
    fn neuve(c: &mut Ctx) -> LaFontaine {
        let e = etat!(c, Verres).clone(); let rang = |m: i32| [2, 3, 4, 5, 7].iter().position(|x| *x == m).unwrap(); for k in 0..5 { let w = c.n(&format!("v.{k}.w")); c.m[w].vu = false; }
        let l = (0..2).map(|i| { let k = rang(e.max[i]); let (w, g, eau) = (c.n(&format!("v.{k}.w")), c.n(&format!("v.{k}.g")), c.n(&format!("v.{k}.e"))); let h = e.max[i] as f64 * PU; let o = &mut c.m[w]; o.vu = true; o.p = v(if i > 0 { 1.05 } else { -0.65 }, 0., 1.75); c.m[g].e.0 = if i > 0 { 1. } else { -1. }; c.prise(no("v", i), w, prise(Mode::Pose, 0.62).pied(0.75).cy(h * 0.5).haut(1.).raide()); Carafe { w, e: eau, h, n: 0., t: 9. } }).collect();
        let k = toutes(7).iter().position(|x| matches!(x, Etat::Verres(x) if x.max == e.max && x.but == e.but)).unwrap(); let im = c.m.textures[&format!("verres.ecran{k}")][0]; for m in c.mats("mats.ecran") { c.m.montrer(m, "map", Some(im)); c.m.montrer(m, "emissiveMap", Some(im)); }
        c.cadre = Cadre { vue: Vue { h: 7.2, y: 0.55, ..VUE }, obstacles: vec![(-2.65, -0.75, 1.), (3.15, 1.55, 0.65), (1.15, -1.15, 0.95), (3.05, -1.05, 1.)], ..Cadre::default() }; let pr = Coffret::nouveau(c, "pr", v(3.05, 0., -1.05)); LaFontaine { v: l, eau: c.n("eauF"), jet: c.n("jet"), lat: c.n("lat"), tete: c.n("tete"), plv: 0., bois: 1., bal: 0., pr }
    }
}
impl Enigme for LaFontaine {
    fn garde(&self, _: Id) -> bool { true }
    fn cibles(&self, c: &Ctx, id: Id) -> Vec<Cible> { let j = 1 - id.i(); vec![Cible { k: mot("source"), p: v(-2.65, 0.5, -0.55), r: 0.95 }, Cible { k: mot("plante"), p: v(3.15, 0.8, 1.55), r: 0.75 }, Cible { k: mot("socle"), p: SOCLE, r: 0.85 }, Cible { k: no("v", j), p: c.m[self.v[j].w].p, r: 0.75 }] }
    fn chez(&self, c: &Ctx, id: Id) -> Option<V> { (etat!(c, Verres).bon == Some(id.i())).then_some(SOCLE) }
    fn ev(&mut self, c: &mut Ctx, f: &Fait, k: Option<&Coup>) -> bool {
        let id = k.map_or(no("v", f.i), |k| k.id); let i = f.i; match f.e {
            "remplit" => { self.v[i].t = 0.; c.p(id).fige = true; c.son_a("eau", &[330., 820.]); true } "verse" => { let o = &self.v[1 - i]; let q = c.m[o.w].p; c.verser(id, v(q.0, o.h, q.2), Verse { haut: 0.55, recul: 0.72, penche: 1.15, ..VERSE }); c.apres(0.15, 0); true }
            "arrose" => { c.verser(id, v(3.15, 0.7, 1.55), Verse { recul: 0.8, haut: 0.55, ..VERSE }); c.apres(0.2, 1); self.plv = 1.6; self.bois = (self.bois + 0.1).min(1.5); true } "nonTrop" | "nonPeu" => { self.bal = 1.; c.signe(if f.e == "nonTrop" { BAS } else { HAUT }, SOCLE + v(0., 1.9, 0.3), Monte { taille: 0.9, ..MONTE }); false } _ => false }
    }
    fn suite(&mut self, c: &mut Ctx, k: u32) { if k == 0 { c.son_a("eau", &[500., 700., 0.6]); } else { c.son_a("eau", &[640., 300.]); } }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let t = c.t; let (eau, bon) = { let e = etat!(c, Verres); (e.eau, e.bon) }; let o = &mut c.m[self.jet]; o.e.0 = 1. + 0.15 * sin(t * 17.); o.e.2 = o.e.0; c.m[self.eau].r.1 = t;
        for (i, q) in self.v.iter_mut().enumerate() { suit(&mut q.n, eau[i] as f64, dt, 3.4); let o = &mut c.m[q.e]; o.e.1 = (q.n * PU).max(0.001); o.vu = q.n > 0.03; if q.t < 0.8 { q.t += dt; let o = &mut c.m[q.w]; o.p = o.p.vers(v(-2.65, 0.42, -0.6), amorti(dt, 13.)); o.r.2 *= 0.8; if q.t >= 0.8 { c.p(no("v", i)).fige = false; } } else { c.anime(no("v", i), v(0.55, q.h + 0.32, 0.), dt); } }
        self.plv = (self.plv - dt).max(0.); let o = &mut c.m[self.tete]; let k = mel(o.e.0, self.bois, amorti(dt, 3.)); o.taille(k); o.r.2 = sin(self.plv * 14.) * 0.1 * self.plv; self.bal = (self.bal - dt).max(0.); c.m[self.lat].p.1 = 0.2 - if bon.is_some() { 0.05 } else { 0. } + sin(self.bal * 26.) * 0.03 * self.bal; self.pr.vivre(c, dt);
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { self.pr.fin(c, k); }
}

/* ── 9. La photo déchirée ── */
fn morceau(i: usize) -> V { v(((i % 3) as f64 - 1.) * 1.15, 0.1, 1.55 + ((i / 3) as f64 - 0.5) * 1.15) } fn etagere(i: usize) -> V { v((i as f64 - 1.5) * 1.5, 0.85, -1.75) }
struct LaPhoto { ti: N, w: Vec<(N, f64)>, tetes: Vec<N>, l: usize }
impl LaPhoto {
    fn neuve(c: &mut Ctx) -> LaPhoto {
        let e = etat!(c, Photo).clone(); Self::dessiner(c, &e.ordre); let w = (0..6).map(|i| { let (o, w) = (c.n(&format!("t.{i}.o")), c.n(&format!("t.{i}.w"))); c.m[o].p = morceau(e.t.iter().position(|x| *x == i).unwrap()); let id = no("t", i); c.prise(id, o, prise(Mode::Pose, 0.62).cy(0.05).haut(0.7).tape(touche(id))); (w, e.r[i] as f64) }).collect();
        let tetes = (0..4).map(|i| { let g = c.n(&format!("p.{i}.g")); c.m[g].p = etagere(e.pots.iter().position(|x| *x == i).unwrap()); c.prise(no("p", i), g, prise(Mode::Pose, 0.7).cy(0.6).haut(1.5)); c.n(&format!("p.{i}.t")) }).collect(); let l = c.lueur_de(v(0., 0.6, -1.5), 0.95, c.teinte); c.l(l).vu = false; c.cadre = Cadre { vue: Vue { h: 7.1, y: 0.7, l: 8.2, ..VUE }, ..Cadre::default() }; LaPhoto { ti: c.n("ti"), w, tetes, l }
    }
    /// les quatre pots, posés dans l'ordre sur l'étagère de la photo ; les images du relevé commencent par le bas
    fn dessiner(c: &mut Ctx, ordre: &[usize; 4]) {
        let m = c.mats("mats.photo")[0]; let Some(im) = c.m.matieres[m.0 as usize].images.iter().flatten().copied().find(|i| matches!(c.m.images[*i].points, Points::Octets { l, .. } if l > 1000)) else { return }; let Points::Octets { l, h, srgb, ref o } = c.m.images[im].points else { return }; let nue = c.photo.get_or_insert_with(|| o.clone()).clone(); let mut o = (*nue).clone();
        for (i, k) in ordre.iter().enumerate() { let Points::Octets { l: a, h: b, o: ref p, .. } = c.m.images[c.m.textures[&format!("image.pot{k}")][0]].points else { continue }; let x0 = 60 + i as u32 * 330; for y in 0..b { for x in 0..a { let (de, vers) = (((y * a + x) * 4) as usize, (((168 + y) * l + x0 + x) * 4) as usize); let f = p[de + 3] as f64 / 255.; if f > 0. { for q in 0..3 { o[vers + q] = (o[vers + q] as f64 * (1. - f) + p[de + q] as f64 * f + 0.5) as u8; } } } } }
        c.m.repeindre(im, Points::Octets { l, h, srgb, o: Arc::new(o) });
    }
}
impl Enigme for LaPhoto {
    fn fixe(&self, _: Id) -> bool { true }
    fn cibles(&self, _: &Ctx, id: Id) -> Vec<Cible> { if id.de("t") { (0..6).map(|i| Cible { k: no("s", i), p: morceau(i), r: 0.62 }).collect() } else { (0..4).map(|i| Cible { k: no("q", i), p: etagere(i), r: 0.75 }).collect() } }
    fn chez(&self, c: &Ctx, id: Id) -> Option<V> { let e = etat!(c, Photo); if id.de("t") { e.t.iter().position(|x| *x == id.i()).map(morceau) } else { e.pots.iter().position(|x| *x == id.i()).map(etagere) } }
    fn ev(&mut self, c: &mut Ctx, f: &Fait, _: Option<&Coup>) -> bool { if f.e == "entiere" { c.gerbe(v(0., 0.3, 1.55), 20, &["#ffe2a8", "#ffffff"], Gerbe { force: 2.6, ..GERBE }); } false }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) { let r = etat!(c, Photo).r; for (i, (n, a)) in self.w.iter_mut().enumerate() { let mut d = r[i] as f64 - a.rem_euclid(4.); if d > 2. { d -= 4.; } if d < -2. { d += 4.; } *a += d * amorti(dt, 13.); c.m[*n].r.1 = -*a * PI / 2.; } for (i, n) in self.tetes.iter().enumerate() { c.m[*n].r.2 = sin(c.t * 1.4 + i as f64 * 2.) * 0.03; } }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { c.m[self.ti].p.2 = -1.72 + rebond(b01(k * 1.5)) * 1.1; if k > 0.3 { let u = doux(0.3, 1., k); let l = c.l(self.l); l.vu = true; l.p = v(0., 0.6 + u * 1.4, -0.9 + u * 0.5); l.taille(0.95 * (0.4 + 0.6 * u)); } }
}

/* ── 10. Qui marche là ? ── */
const CHAPEAUX: [[f64; 2]; 5] = [[-3.15, 0.55], [-2.05, -1.65], [0.1, -2.2], [2.2, -1.65], [3.25, 0.55]];
struct QuiMarche { h: Vec<(N, N, f64, Option<usize>)>, l: usize, la: N, s: N, but: N, tr: N, dr: Vec<N>, ver: Vec<Mat>, fo: f64, u: [R; 3] }
impl QuiMarche {
    fn neuf(c: &mut Ctx) -> QuiMarche {
        let h = (0..5).map(|i| { let (w, g) = (c.n(&format!("h.{i}.w")), c.n(&format!("h.{i}.g"))); c.prise(no("h", i), w, prise(Mode::Touche, 0.75).cy(0.4).raide()); (w, g, 0., None) }).collect(); let l = c.lueur_de(v(0., 0.32, 0.), 0.8, c.teinte); c.l(l).vu = false; let (la, pi, tr) = (c.n("la"), c.n("pi"), c.n("tr")); c.prise(mot("lampe"), la, Prise { droite: true, ..prise(Mode::Pose, 0.6).haut(0.55).raide() }); c.prise(mot("pile"), pi, prise(Mode::Pose, 0.42));
        c.cadre = Cadre { vue: Vue { h: 7., y: 0.2, z: 0.45, ..VUE }, lum: Lum { cle: 0.07, hemi: 0.42, chaud: 0.22, env: 0.28, lune: 1.1, fond: 0.45 }, zone: [3.4, -1.6, 3.2], ..Cadre::default() }; let mut q = QuiMarche { h, l, la, s: c.n("S"), but: c.n("but"), tr, dr: c.liste("dr"), ver: c.mats("mats.ver"), fo: 0., u: ["c", "f", "t"].map(|n| c.partage(n)) }; q.traces(c); q
    }
    fn traces(&mut self, c: &mut Ctx) {
        let (k, g) = { let e = etat!(c, Empreintes); (e.k, (e.g + e.n * 17) as f64) }; let h = |b: f64| { let s = sin(g * 12.9898 + b * 78.233) * 43758.5453; s - floor(s) }; let l = Courbe::nouvelle(&[v((h(1.) - 0.5) * 4.5, 0., 3.5), v((h(2.) - 0.5) * 4.6, 0., 1.9), v((h(3.) - 0.5) * 3.6, 0., 0.3), v(CHAPEAUX[k][0], 0., CHAPEAUX[k][1]).vers(v(0., 0., 0.6), 0.17)]);
        let a = c.m[self.tr].maille.as_mut().unwrap(); for i in 0..26 { let u = i as f64 / 25.; let (p, q) = (l.a(u), l.sens(u)); let s = if i % 2 > 0 { 0.13 } else { -0.13 }; a.poser(i, &composer(v(p.0 - q.2 * s, 0.065, p.2 + q.0 * s), euler(v(0., atan2(-q.0, -q.2), 0.), *b"XYZ"), v(1., 1., 1.))); }
    }
}
impl Enigme for QuiMarche {
    fn si(&self, c: &Ctx, id: Id) -> bool { !id.est("pile") || !etat!(c, Empreintes).pile }
    fn cibles(&self, c: &Ctx, id: Id) -> Vec<Cible> { if id.est("pile") { vec![Cible { k: mot("lampe"), p: c.m[self.la].p, r: 0.85 }] } else { vec![] } }
    fn ev(&mut self, c: &mut Ctx, f: &Fait, _: Option<&Coup>) -> bool {
        match f.e { "allume" => { c.g.lumiere(Lum { cle: 0.05, hemi: 0.36, chaud: 0.16, env: 0.24, lune: 1., fond: 0.4 }, false); let p = c.m[self.la].p; c.gerbe(p + v(0., 0.5, -0.7), 12, &["#ffe9c0"], GERBE); }
            "nonChapeau" => { let k = (f.n - 1).rem_euclid(4) as usize; let p = c.m[self.h[f.i].0].p; self.h[f.i].2 = 1.7; self.h[f.i].3 = Some(k); let o = &mut c.m[self.dr[k]]; o.p = p; o.vu = true; c.son(["pouet", "coin", "sourit", "ressort"][k]); c.apres(1.75, f.i as u32); c.apres(0.9, 9); return true; }
            "trouve" => { let q = CHAPEAUX[f.i]; let l = c.l(self.l); l.p = v(q[0], 0.32, q[1]); l.vu = true; self.h[f.i].2 = 9.; } _ => {} } false
    }
    fn suite(&mut self, c: &mut Ctx, k: u32) { if k == 9 { c.son("efface"); self.traces(c); } else if let Some(q) = self.h[k as usize].3.take() { c.m[self.dr[q]].vu = false; } }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let t = c.t; let on = etat!(c, Empreintes).pile; suit(&mut self.fo, on as u8 as f64, dt, 5.); c.regler(&self.ver, "diffuse", &if on { fois(teinte("#ffe9b0"), 3.4) } else { teinte("#4a4458") }); c.m[self.la].p.1 = c.m[self.la].p.1.max(0.); let p = c.m[self.la].p; let b = v(p.0, 0., p.2 - 1.35); for (r, x) in [(self.u[0], vec![b.0, b.1, b.2]), (self.u[1], vec![self.fo]), (self.u[2], vec![t])] { c.m.mettre(r, &x); }
        let s = &mut c.m[self.s]; s.p = v(p.0, 2.3, p.2 - 0.1); if let Some(l) = &mut s.lampe { l.force = 26. * self.fo * (1. + 0.02 * sin(t * 21.)); } c.m[self.but].p = b;
        for (_, g, l, q) in &mut self.h { *l = (*l - dt).max(0.); let o = if *l > 0. { 1. } else { 0. }; let n = &mut c.m[*g]; suit(&mut n.p.1, o, dt, 11.); suit(&mut n.r.2, o * -0.5, dt, 11.); suit(&mut n.p.0, o * 0.5, dt, 11.); if let Some(q) = q { let o = &mut c.m[self.dr[*q]]; o.p.1 = sin(*l * 6.).abs() * 0.3; o.r.1 = sin(*l * 3.) * 0.4; } }
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { c.l(self.l).p.1 = 0.32 + doux(0.3, 1., k) * 0.9; }
}
