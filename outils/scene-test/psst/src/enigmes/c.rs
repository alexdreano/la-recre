//! Énigmes 11 à 15 : la graine de lune, la bille, le caméléon, l'heure de l'ombre, les ficelles.
use crate::{base::*, regles::*};
use libm::{cos, sin};
use std::f64::consts::PI;
use vivant::*;

pub fn monter(c: &mut Ctx) -> Box<dyn Enigme> { match c.id { 10 => Box::new(LaGraine::neuve(c)), 11 => Box::new(LaBille::neuve(c)), 12 => Box::new(LeCameleon::neuf(c)), 13 => Box::new(LeCadran::neuf(c)), _ => Box::new(LesFicelles::neuves(c)) } }

/* ── 11. La graine de lune ── */
const HAUTEUR: f64 = 3.05;
struct LaGraine { s: f64, r: V, b: N, pv: N, pt: N, eau_f: N, jet: N, ar: N, eau: N, a: Vec<N>, tige: N, n: u32, f: Vec<N>, terre: Vec<Mat>, brun: [f64; 3], u: R, l: usize, po: f64, son: f64, remplit: f64 }
impl LaGraine {
    fn neuve(c: &mut Ctx) -> LaGraine {
        let e = etat!(c, Pousse).clone(); let s = if e.cote > 0 { 1. } else { -1. }; let r = v(s * 1.7, 0., -0.7); let (b, pt, ar, tige) = (c.n("b"), c.n("pt"), c.n("ar"), c.n("tige")); for (n, p) in [(c.n("cone"), r + v(0., 0.07, 0.)), (c.n("L"), r + v(0., 9., 0.)), (c.n("but"), r), (b, r + v(0., HAUTEUR, 0.)), (pt, v(-s * 0.2, 0., 0.95)), (c.n("fo"), v(-s * 2.7, 0., -1.)), (ar, v(-s * 3., 0., 1.45))] { c.m[n].p = p; } c.m[ar].e.0 = s;
        let l = c.lueur_de(r + v(0., HAUTEUR + 0.42, 0.), 0.85, c.teinte); let id = mot("pot"); c.prise(id, pt, Prise { droite: true, ..prise(Mode::Pose, 0.75).pied(0.7).cy(0.5).haut(0.6).tape(touche(id)) }); c.prise(mot("arrosoir"), ar, prise(Mode::Pose, 0.65).haut(0.9).raide()); for i in 0..3 { let w = c.n(&format!("s.{}", e.sacs[i])); c.m[w].p = v((i as f64 - 1.) * 1.35 + s * 0.7, 0., 2.95); c.prise(no("s", i), w, prise(Mode::Pose, 0.55).cy(0.4)); }
        let a = c.liste("a"); for n in &a { c.m[*n].vu = false; } let n = c.m.forme_de(tige).indices.len() as u32;
        c.cadre = Cadre { vue: Vue { h: 8.4, y: 1.6, inc: 0.5, l: 8.6, ..VUE }, lum: Lum { cle: 0.62, hemi: 0.95, lune: 1.4, fond: 0.8, ..LUM }, obstacles: vec![(-s * 2.7, -1., 0.95), (r.0, r.2, 0.75)], ..Cadre::default() };
        LaGraine { s, r, b, pv: c.n("cg.pv"), pt, eau_f: c.n("eauF"), jet: c.n("jet"), ar, eau: c.n("eau"), a, tige, n, f: c.liste("f"), terre: c.mats("mats.terre"), brun: teinte("#5a3428"), u: c.partage("t"), l, po: 0., son: 0., remplit: 9. }
    }
}
impl Enigme for LaGraine {
    fn cibles(&self, c: &Ctx, id: Id) -> Vec<Cible> { let q = c.m[self.pt].p; let mut l = vec![]; let mut aj = |oui: bool, n: &'static str, p: V, r: f64| if oui { l.push(Cible { k: mot(n), p, r }); }; let pot = id.est("pot"); aj(!pot, "pot", v(q.0, 0.8, q.2), 0.85); aj(id.est("arrosoir"), "fontaine", v(-self.s * 2.7, 0.4, -0.8), 1.); aj(pot && !etat!(c, Pousse).rayon, "rayon", self.r, 1.05); aj(!pot, "lueur", self.r + v(0., HAUTEUR, 0.), 0.7); l }
    fn chez(&self, c: &Ctx, id: Id) -> Option<V> { (id.est("pot") && etat!(c, Pousse).rayon).then_some(self.r) }
    fn ev(&mut self, c: &mut Ctx, f: &Fait, k: Option<&Coup>) -> bool {
        let q = c.m[self.pt].p; let id = k.map_or(mot("arrosoir"), |k| k.id); let pot = v(q.0, 0.85, q.2); let x = Verse { cote: self.s, recul: 1.15, haut: 0.75, ..VERSE }; let haut = c.m[self.b].p;
        match f.e {
            "remplit" => { self.remplit = 0.; c.p(id).fige = true; } "arrose" | "nonTrempe" => { c.verser(id, pot, x); c.son_a("eau", &[640., 320.]); return f.e == "arrose"; }
            "nonSec" => { let l = k.and_then(|k| k.ou).is_some_and(|o| o.est("lueur")); c.verser(id, if l { haut } else { pot }, Verse { couleur: "#d8d0c0", ..x }); let p = c.m[self.ar].p; c.signe(QUOI_BLEU, p + v(0., 1.6, 0.), MONTE); }
            "nonDouche" => { c.verser(id, haut, Verse { recul: 1.1, haut: 1.2, ..x }); c.apres(0.5, 0); c.apres(1.8, 1); return true; } "seme" => c.gerbe(v(q.0, 1.1, q.2), 6, &["#8a5a3a"], Gerbe { force: 0.5, haut: 1., ..GERBE }),
            "nonPetit" => { c.signe(QUOI, v(q.0, 2.1, q.2), MONTE); c.son("pouet"); return true; } "vide" => c.gerbe(v(q.0, 1., q.2), 14, &["#8a5a3a", "#58b456"], Gerbe { force: 1.6, ..GERBE }), _ => {} } false
    }
    fn suite(&mut self, c: &mut Ctx, k: u32) { let m = &mut c.lueurs[self.l].f.mine; if k == 0 { *m = Mine::Peur; c.son("atchoum"); } else { *m = Mine::Content; } }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let e = etat!(c, Pousse).clone(); let t = c.t; c.m.mettre(self.u, &[t]); let o = &mut c.m[self.jet]; o.e.0 = 1. + 0.15 * sin(t * 17.); o.e.2 = o.e.0; c.m[self.eau_f].r.1 = t; c.m[self.eau].vu = e.plein;
        if self.remplit < 0.8 { self.remplit += dt; let o = &mut c.m[self.ar]; o.p = o.p.vers(v(-self.s * 2.7, 0.45, -0.75), amorti(dt, 13.)); o.r.2 *= 0.8; if self.remplit >= 0.8 { c.p(mot("arrosoir")).fige = false; } } else { c.anime(mot("arrosoir"), v(1.05 * self.s, 0.9, 0.), dt); }
        self.brun = melc(self.brun, teinte(if e.eau { "#3a1f1a" } else { "#7a4c38" }), amorti(dt, 3.)); c.regler(&self.terre, "diffuse", &self.brun); let y = HAUTEUR + sin(t * 1.1) * 0.06; c.m[self.b].p.1 = y; c.m[self.b].r.2 = sin(t * 0.8) * 0.04; if c.phase != Phase::Gagne { c.l(self.l).p.1 = y + 0.42; }
        suit(&mut self.po, e.pousse, dt, 7.); if e.pousse > 0. && e.pousse < 1. { self.son -= dt; if self.son < 0. { self.son = 0.3; c.son_a("lame", &[(1. + e.pousse * 12.).floor(), 0.09]); } } let po = self.po;
        for (i, a) in self.a.iter().enumerate() { let vu = e.graine == Some(i) && po > 0.02; c.m[*a].vu = vu; if !vu { continue; } if i == HARICOT { c.m.forme_de(self.tige).tire = (0, Some((self.n as f64 * po / 60.) as u32 * 60)); for (i, f) in self.f.iter().enumerate() { c.m[*f].taille(rebond(b01((po * 17. - i as f64 - 0.6) / 1.8)).max(0.001)); } c.m[*a].r.1 = (1. - po) * 2.; } else { c.m[*a].taille(rebond(po).max(0.001)); } }
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { c.m[self.pv].r.1 = -rebond(k) * 2.; let z = self.r.2 + doux(0.3, 1., k) * 1.4; c.l(self.l).p.2 = z; c.m[self.b].p.1 = HAUTEUR; }
}

/* ── 12. La bille qui descend ── */
const U: f64 = 1.3; fn px(i: usize, k: usize) -> f64 { (k as f64 - i as f64 / 2.) * U } fn py(i: usize) -> f64 { 3.95 - i as f64 * 0.82 } const HAUT_BILLE: V = V(0., 4.62, 0.4);
struct Roule { t: f64, n: usize, bon: bool, k: usize, l: [usize; 4] }
struct LaBille { b: Vec<N>, cl: N, co: Bocal, wb: N, bi: N, roule: Option<Roule>, retour: bool }
impl LaBille {
    fn neuve(c: &mut Ctx) -> LaBille {
        let e = etat!(c, Toboggan).clone(); let sorte = |i: usize, k: usize| if e.vis[planche(i, k)] { 4 } else { i }; for n in c.liste("autres") { c.m[n].vu = false; } let mut b = vec![N(0); 10];
        for q in 0..5 { let l: Vec<(usize, usize)> = (0..4).flat_map(|i| (0..=i).map(move |k| (i, k))).filter(|(i, k)| sorte(*i, *k) == q).collect(); let mut n = vec![c.n(&format!("w.{q}.w"))]; c.reserve(&mut n, l.len()); for ((i, k), w) in l.into_iter().zip(n) { let j = planche(i, k); b[j] = c.m[w].enfants[0]; c.m[w].p = v(px(i, k), py(i), 0.36); c.m[b[j]].r.2 = if e.o[j] > 0 { -0.42 } else { 0.42 }; c.prise(no("p", j), w, Prise { discret: e.vis[j], ..prise(Mode::Touche, 0.5).cy(0.) }); } }
        for (k, n) in c.liste("pan5").into_iter().enumerate() { c.m[n].vu = k != e.but; } let bx = (e.but as f64 - 2.) * U; let cl = c.n("cl"); c.m[cl].p = v(bx, 0.3, 0.4); let co = Bocal::nouveau(c, "co", v(bx, 0.02, 0.05), 0.42, 0.92); c.lueurs[co.l].e = 0.74; let l = c.l(co.l); l.taille(0.74); l.p = v(bx, 0.3, 0.05); let wb = c.n("wb"); c.m[wb].p = HAUT_BILLE; c.prise(mot("bille"), wb, prise(Mode::Touche, 0.42).cy(0.));
        c.cadre = Cadre { vue: Vue { h: 6.7, y: 2.3, inc: 0.3, l: 8.2, z: -0.8, ..VUE }, ..Cadre::default() }; LaBille { b, cl, co, wb, bi: c.n("bi"), roule: None, retour: false }
    }
    /// où est la bille au temps `t` : sa place, les planches touchées, et si elle est arrivée
    fn place(r: &Roule, o: &[usize; 10]) -> (V, usize, bool) {
        let mut t = r.t; if t < 0.3 { return (v(0., mel(HAUT_BILLE.1, py(0) + 0.27, (t / 0.3) * (t / 0.3)), 0.4), 0, false); } t -= 0.3; let fin = (r.k as f64 - 2.) * U;
        for q in 0..4 { let k = r.l[q]; let s = if o[planche(q, k)] > 0 { 1. } else { -1. }; let (x0, y0) = (px(q, k), py(q) + 0.27); let (fx, fy) = if q < 3 { (px(q + 1, r.l[q + 1]), py(q + 1) + 0.27) } else { (fin, 0.75) }; if t < 0.5 { let u = t / 0.5; let e = u * u * 0.7 + u * 0.3; let x = x0 + (fx - x0) * e; if x * s < (x0 + s * 0.47) * s { return (v(x, y0 - (x - x0).abs() * 0.45, 0.4), q + 1, false); } let ue = 0.47 / (fx - x0).abs(); let w = b01((e - ue) / (1. - ue)); return (v(x, mel(y0 - 0.21, fy, w * w), 0.4), q + 1, false); } t -= 0.5; }
        let u = b01(t / 0.5); (v(fin, 0.75 + sin(u * PI * 2.).abs() * 0.22 * (1. - u), 0.4 + u * 0.12), 5, t > 0.55)
    }
}
impl Enigme for LaBille {
    fn si(&self, _: &Ctx, _: Id) -> bool { self.roule.is_none() } fn occupe(&self) -> bool { self.roule.is_some() } fn retarde(&self, f: &Fait) -> bool { f.e == "part" }
    fn ev(&mut self, c: &mut Ctx, f: &Fait, _: Option<&Coup>) -> bool { if f.e == "part" { let l = etat!(c, Toboggan).trajet().0; self.roule = Some(Roule { t: 0., n: 0, bon: f.bien, k: f.n as usize, l }); c.son("roule"); return true; } if f.e == "nonVis" { let p = c.lieu(self.b[f.i]); c.signe(QUOI, p + v(0., 0.5, 0.4), MONTE); } false }
    fn suite(&mut self, c: &mut Ctx, k: u32) { if k == 0 { c.son("rire"); } else if c.phase == Phase::Jeu { c.lueurs[self.co.l].f.mine = Mine::Content; } }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let o = etat!(c, Toboggan).o; let t = c.t; for (i, b) in self.b.iter().enumerate() { suit(&mut c.m[*b].r.2, if o[i] > 0 { -0.42 } else { 0.42 }, dt, 14.); }
        if let Some(r) = &mut self.roule { r.t += dt; let (p, n, fin) = Self::place(r, &o); if n > r.n { r.n = n; c.son_a("choc", &[if n < 5 { 3. + n as f64 * 2. } else { 1. }]); } let x = c.m[self.wb].p.0; c.m[self.bi].r.2 -= (p.0 - x) * 5.; c.m[self.wb].p = p; if fin { let bon = r.bon; self.roule = None; if bon { c.son("loquet"); c.gagne = true; } else { c.son("non"); c.apres(0.35, 0); c.lueurs[self.co.l].f.mine = Mine::Rit; c.apres(1.1, 1); self.retour = true; } } }
        else if c.phase != Phase::Gagne { let k = if self.retour { 6. } else { 20. }; let w = &mut c.m[self.wb]; if (w.p - HAUT_BILLE).long() > 0.02 { w.p = w.p.vers(HAUT_BILLE, amorti(dt, k)); } c.m[self.bi].r.2 = sin(t * 2.) * 0.1; } c.m[self.cl].r.2 = sin(t * 2.) * 0.03;
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { self.co.fin(c, k); c.l(self.co.l).p.1 = 0.3 + doux(0.4, 1., k) * 1.2; c.m[self.cl].r.2 = sin(k * 40.) * 0.3 * (1. - k); }
}

/* ── 13. Le caméléon caché ── */
const ENCRES: [&str; 3] = ["#ff4056", "#ffcf24", "#2f86ff"]; const COINS: [&str; 8] = ["#ffffff", "#3f8cff", "#ffd02f", "#3fb45a", "#ff3f55", "#8f4fd8", "#ff8a2a", "#6a4434"]; const BASSINE: V = V(-0.75, 0., 0.15);
/// le mélange de tant de gouttes de rouge, de jaune et de bleu, comme avec de la vraie peinture
fn melange(q: [usize; 3]) -> [f64; 3] { let n = q.iter().copied().max().unwrap().max(1) as f64; let [r, j, b] = q.map(|v| v as f64 / n); let mut o = [0.; 3]; for (i, c) in COINS.iter().enumerate() { let w = if i & 4 > 0 { r } else { 1. - r } * if i & 2 > 0 { j } else { 1. - j } * if i & 1 > 0 { b } else { 1. - b }; for (o, c) in o.iter_mut().zip(teinte(c)) { *o += c * w; } } o }
struct LeCameleon { ea: N, ca: N, corps: N, te: N, ye: Vec<(N, N)>, pois: Vec<N>, b: Bocal, la: N, bt: N, me: Vec<Mat>, mp: Vec<Mat>, ms: Vec<Vec<Mat>>, eau: [f64; 3], cible: [f64; 3], vu: f64, mont: f64, et: f64 }
impl LeCameleon {
    fn neuf(c: &mut Ctx) -> LeCameleon {
        let e = etat!(c, Cameleon).clone(); let (ea, bon, ca, la, bt) = (c.n("ea"), c.n("bon"), c.n("ca"), c.n("la"), c.n("bt")); c.prise(mot("bonde"), bon, prise(Mode::Touche, 0.4).cy(0.05)); for (i, k) in e.ordre.iter().enumerate() { let w = c.n(&format!("f.{k}")); c.m[w].p = v((i as f64 - 1.) * 1.25 - 0.75, 0., 2.6); c.prise(no("f", *k), w, prise(Mode::Pose, 0.5).cy(0.45)); }
        let mut pois = vec![]; for k in 0..3 { let mut l = vec![c.n(&format!("pois.{k}"))]; c.reserve(&mut l, e.but[k]); l.truncate(e.but[k]); for n in l { c.m[n].p.0 = -0.3 + pois.len() as f64 * 0.44; pois.push(n); } } c.prise(mot("cameleon"), ca, prise(Mode::Touche, 1.1).cy(0.8)); c.m[la].vu = false; c.m[bt].vu = false; c.m[ea].e = v(0.75, 0.001, 0.75); let b = Bocal::nouveau(c, "b", v(-0.75, 0., -2.05), 0.6, 1.25);
        c.cadre = Cadre { vue: Vue { h: 7., y: 0.55, l: 8.2, ..VUE }, obstacles: vec![(BASSINE.0, BASSINE.2, 1.3), (2.15, -0.75, 1.2), (-0.75, -2., 0.7)], ..Cadre::default() }; let ye = (0..2).map(|i| (c.n(&format!("ye.{i}.o")), c.n(&format!("ye.{i}.n")))).collect();
        LeCameleon { ea, ca, corps: c.n("corps"), te: c.n("te"), ye, pois, b, la, bt, me: c.mats("mats.me"), mp: c.mats("mats.mp"), ms: (0..3).map(|i| c.mats(&format!("mats.ms.{i}"))).collect(), eau: [1.; 3], cible: melange(e.but), vu: 0., mont: 0., et: 0. }
    }
}
impl Enigme for LeCameleon {
    fn cibles(&self, _: &Ctx, _: Id) -> Vec<Cible> { vec![Cible { k: mot("bassine"), p: v(BASSINE.0, 0.7, BASSINE.2), r: 1.2 }, Cible { k: mot("cameleon"), p: v(1.6, 0.8, -0.3), r: 0.9 }] }
    fn ev(&mut self, c: &mut Ctx, f: &Fait, k: Option<&Coup>) -> bool {
        let p = c.m[self.ca].p; match f.e {
            "montre" => { self.vu = 6.; let une = etat!(c, Cameleon).vu == 1; c.son(if une { "pouet" } else { "survol" }); if une { c.signe(OH, p + v(-0.8, 2.1, 0.3), MONTE); c.gerbe(p + v(0., 1., 0.5), 16, &["#e8b98a"], Gerbe { force: 2., ..GERBE }); } true }
            "goutte" => { c.verser(k.map_or(no("f", f.i), |k| k.id), v(BASSINE.0, 0.8, BASSINE.2), Verse { cote: -1., recul: 0.15, haut: 0.75, penche: 1.5, couleur: ENCRES[f.i], duree: 0.7, ..VERSE }); c.apres(0.25, 10 + f.i as u32); if f.rate { c.apres(1., 1); c.apres(1.45, 2); c.apres(1.9, 3); } true }
            "nonGoutte" => { self.et = 1.; c.son("atchoum"); true } _ => false }
    }
    fn suite(&mut self, c: &mut Ctx, k: u32) { match k { 1 => { self.et = 1.3; self.vu = self.vu.max(3.); c.son("atchoum"); } 2 => { let p = c.m[self.ca].p; c.gerbe(p + v(-1.3, 1.1, 0.4), 16, &["#cfe8ff"], Gerbe { force: 2.4, ..GERBE }); } 3 => if etat!(c, Cameleon).mix.iter().sum::<usize>() >= 3 && c.phase == Phase::Jeu { c.coups.push(touche(mot("bonde"))); }, _ => c.son_a("goutte", &[5. + (k - 10) as f64 * 2.]) } }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let t = c.t; for k in 0..3 { c.anime(no("f", k), v(-0.1, 1.02, 0.), dt); } self.vu = (self.vu - dt).max(0.); self.et = (self.et - dt).max(0.); suit(&mut self.mont, if self.vu > 0. || c.phase == Phase::Gagne { 1. } else { 0. }, dt, 3.); c.regler(&self.mp, "diffuse", &melc(teinte("#9c5f3c"), self.cible, self.mont)); let a = b01(self.mont * 1.3 - 0.2); for m in &self.ms { c.regler(m, "opacity", &[a]); } for n in &self.pois { c.m[*n].vu = a > 0.02; }
        let mix = etat!(c, Cameleon).mix; let q = mix.iter().sum::<usize>(); let o = &mut c.m[self.ea]; suit(&mut o.e.1, (q as f64 * 0.16).max(0.001), dt, 5.); o.e.0 = (0.74 + o.e.1 * 0.75).min(1.06); o.e.2 = o.e.0; o.vu = o.e.1 > 0.01; if q > 0 { self.eau = melc(self.eau, melange(mix), amorti(dt, 4.)); } c.regler(&self.me, "diffuse", &self.eau);
        for (i, (o, n)) in self.ye.iter().enumerate() { let i = i as f64; c.m[*o].e.1 = if (t + i * 0.1) % 3.4 < 0.12 || self.et > 0.4 { 0.15 } else { 1. }; let r = &mut c.m[*n].r; r.1 = sin(t * 0.9 + i * 2.) * 0.35; r.0 = sin(t * 0.6 + i) * 0.25; } let e = self.et; c.m[self.te].r.2 = if e > 0.45 { 0.35 * sin((e - 0.45) * 4.) } else if e > 0. { -0.6 * e } else { sin(t * 1.1) * 0.03 }; c.m[self.corps].e.1 = 1. + sin(t * 2.) * 0.015;
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { let de = c.m.du_monde(self.te, v(-0.5, -0.12, 0.15)); let u = sin((k * 2.2).min(1.) * PI); let vu = u > 0.02; let q = de.vers(v(-0.75, 1.55, -2.05), u); let d = q - de; let o = &mut c.m[self.la]; o.vu = vu; o.p = de; o.e.1 = d.long().max(0.01); o.q = Some(qvers(v(0., 1., 0.), d.unit())); let o = &mut c.m[self.bt]; o.vu = vu; o.p = q; if k > 0.22 { self.b.fin(c, b01((k - 0.22) / 0.78)); } }
}

/* ── 14. L'heure de l'ombre ── */
const CX: f64 = 0.55; const CZ: f64 = -1.35; fn an(i: i32) -> f64 { (-72. + 24. * i as f64) * PI / 180. }
struct LeCadran { ai: N, pr: Coffret, mp: Vec<Vec<Mat>>, ha: f64, bril: f64, muets: Vec<N> }
impl LeCadran {
    fn neuf(c: &mut Ctx) -> LeCadran {
        let h = etat!(c, Cadran).h; let ho = c.n("ho"); c.prise(mot("horloge"), ho, Prise { pas: PI / 6., ..prise(Mode::Tourne, 1.05).cy(0.2).raide() }); let pr = Coffret::nouveau(c, "pr", v(3.4, 0., 2.75)); c.cadre = Cadre { vue: Vue { h: 7.4, y: 0.15, z: 0.35, l: 9.3, ..VUE }, ..Cadre::default() };
        // seule l'aiguille compte : la fenêtre et le grenier ne font plus d'ombre sur le cadran
        let s = c.m.scene("lieu"); let l = c.m[c.m.scenes[s].racine].enfants.clone(); let muets: Vec<N> = l.into_iter().filter(|n| Some(*n) != c.groupe).flat_map(|n| c.m.descendants(n)).filter(|n| c.m[*n].maille.is_some() && c.m[*n].ombre).collect(); for n in &muets { c.m[*n].ombre = false; }
        let q = LeCadran { ai: c.n("ai"), pr, mp: (0..7).map(|i| c.mats(&format!("mats.pr.{i}"))).collect(), ha: h as f64, bril: 0., muets }; q.regler(c); q
    }
    fn regler(&self, c: &mut Ctx) {
        let h = etat!(c, Cadran).h; if nuit(h) { c.g.soleil(Some(v(-3., 12., 5.)), Some(teinte("#8fa8ff"))); c.g.lumiere(Lum { cle: 0.2, hemi: 0.55, chaud: 0.35, env: 0.35, lune: 1.5, fond: 0.6 }, false); c.jour = Some(0.); return; }
        let a = an(h - 1); let m = (h - 4).abs() as f64 / 3.; c.g.soleil(Some(v(CX - sin(a) * 11., 9.6, CZ - cos(a) * 11.)), Some(melc(teinte("#fff0d4"), teinte("#ff9a5c"), m * m * 0.85))); c.g.lumiere(Lum { cle: 1.25, hemi: 1., chaud: 0.1, env: 1.05, lune: 0.3, fond: 1. }, false); c.jour = Some(1.);
    }
}
impl Enigme for LeCadran {
    fn ev(&mut self, c: &mut Ctx, f: &Fait, _: Option<&Coup>) -> bool { if f.e == "heure" { self.regler(c); c.son("heure"); return true; } if f.e == "juste" { c.son("loquet"); return true; } false }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let e = etat!(c, Cadran).clone(); let mut d = e.h as f64 - self.ha; while d > 6. { d -= 12.; } while d < -6. { d += 12.; } self.ha += d * amorti(dt, 10.); c.m[self.ai].r.1 = -self.ha * PI / 6.; let n = nuit(e.h); suit(&mut self.bril, n as u8 as f64, dt, 2.5);
        for (i, m) in self.mp.iter().enumerate() { let k = if i as i32 == e.but { self.bril * (1.5 + 0.4 * sin(c.t * 3.)) + if e.h == e.but + 1 { e.tient * 1.4 } else { 0. } } else { 0. }; c.regler(m, "emissive", &fois(teinte("#5fffd0"), k)); }
        if n && self.bril > 0.5 && c.chance(dt * 5.) { let a = an(e.but); c.gerbe(v(CX + sin(a) * 2.75 * 0.985, 0.37, CZ + cos(a) * 2.75 * 0.985), 1, &["#7fffd8"], Gerbe { force: 0.3, haut: 0.8, g: 0., taille: 0.14, ..GERBE }); } self.pr.vivre(c, dt);
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { self.pr.fin(c, k); }
    fn finir(&mut self, c: &mut Ctx) { c.jour = Some(0.); for n in &self.muets { c.m[*n].ombre = true; } }
}

/* ── 15. Les ficelles ── */
const BOUTS: [f64; 5] = [-0.85, 0.35, -3., 1.85, 3.05];
/// l'ordre des ficelles, de l'avant vers l'arrière : le tri au hasard de la première version, geste pour geste
pub(crate) fn melee(r: &mut Graine) -> [usize; 5] { let mut l = [0, 1, 2, 3, 4]; let mut avant = || r.un() - 0.5 < 0.; let mut n = 2; let descend = avant(); while n < 5 && avant() == descend { n += 1; } if descend { l[..n].reverse(); } for i in n..5 { let (mut a, mut b) = (0, i); while a < b { let m = a + (b - a) / 2; if avant() { b = m; } else { a = m + 1; } } l[a..=i].rotate_right(1); } l }
struct LesFicelles { pv: N, lo: Vec<(N, bool)>, cw: N, ca: N, cf: N, cc: N, rs: N, ga: N, f: Vec<(N, N, f64)>, l: usize, ct: f64, cn: f64, gn: f64 }
impl LesFicelles {
    fn neuves(c: &mut Ctx) -> LesFicelles {
        let e = etat!(c, Ficelles).clone(); let mut r = Graine::de(e.g as u32 + 3); let rang = melee(&mut r); let g = c.n("g"); let l = c.lueur_de(v(-0.25, 3.6, 0.62), 0.8, c.teinte); let n = c.lueurs[l].g; c.m.donner(n, g);
        let f = (0..5).map(|i| { let (m, an) = (c.n(&format!("fi.{i}.m")), c.n(&format!("fi.{i}.an"))); let z = 0.24 + rang[i] as f64 * 0.085; let (a, b) = ((i as f64 - 2.) * 1.45, BOUTS[e.p[i]]); let mut h = |k: f64| (r.un() - 0.5) * k; let pts = [v(a, 0.78, z), v(a + h(0.3), 1.15, z), v(borne(mel(a, b, 0.2) + h(2.4), -3.3, 3.3), 1.65, z), v(borne(mel(a, b, 0.75) + h(2.2), -3.3, 3.3), 2.35, z), v(b, 2.8, z), v(b, 3., z + 0.05)]; c.tube(m, &pts, 0.042, 110, 8); c.prise(no("f", i), an, prise(Mode::Touche, 0.45).cy(-0.25)); (m, an, 0.) }).collect();
        c.cadre = Cadre { vue: Vue { h: 6.9, y: 2.35, inc: 0.28, l: 8.5, z: -0.8, ..VUE }, ..Cadre::default() }; LesFicelles { pv: c.n("cg.pv"), lo: c.liste("lo").into_iter().map(|n| (n, false)).collect(), cw: c.n("cw"), ca: c.n("ca"), cf: c.n("cf"), cc: c.n("cc"), rs: c.n("rs"), ga: c.n("ga"), f, l, ct: 0., cn: 0., gn: 0. }
    }
}
impl Enigme for LesFicelles {
    fn ev(&mut self, c: &mut Ctx, f: &Fait, _: Option<&Coup>) -> bool {
        self.f[f.i].2 = 1.; c.son("ficelle"); match f.e { "loquet" => c.apres(0.18, f.n as u32), "nonCanard" => { self.ct = 1.; c.son("coin"); let p = c.lieu(self.cw); c.signe(COIN, p + v(0., 1.2, 0.3), Monte { taille: 0.9, ..MONTE }); } "nonConfettis" => { self.cn = 1.6; c.son("confettis"); let p = c.lieu(self.cf); c.gerbe(p + v(0., 0.9, 0.3), 46, &TEINTES, Gerbe { force: 2.8, haut: 5., duree: 1.7, taille: 0.22, ..GERBE }); } "nonGant" => { self.gn = 1.; c.son("ressort"); } _ => {} } true
    }
    fn suite(&mut self, c: &mut Ctx, k: u32) { let q = &mut self.lo[k as usize]; q.1 = true; let n = q.0; c.son("loquet"); let p = c.lieu(n); c.gerbe(p, 10, &["#ffe2a8"], GERBE); c.lueurs[self.l].saute = 1.; }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let t = c.t; for (i, (m, an, k)) in self.f.iter_mut().enumerate() { *k = (*k - dt * 2.2).max(0.); let d = sin(*k * PI) * 0.34; c.m[*an].p.1 = 0.76 - d; c.m[*m].p.1 = -d * 0.5; c.m[*an].r.2 = sin(t * 1.4 + i as f64) * 0.06; } for (n, o) in &self.lo { suit(&mut c.m[*n].r.2, if *o { 1.9 } else { 0. }, dt, 9.); }
        self.ct = (self.ct - dt).max(0.); let o = &mut c.m[self.ca]; o.p.1 = sin(self.ct * 12.).abs() * 0.25 * self.ct; o.r.2 = sin(self.ct * 25.) * 0.2 * self.ct; self.cn = (self.cn - dt).max(0.); suit(&mut c.m[self.cc].r.0, if self.cn > 0. { -1.7 } else { 0. }, dt, 14.); self.gn = (self.gn - dt * 0.7).max(0.); let g = self.gn; let l = 0.05 + if g > 0. { 1.5 * ((1. - g) * 9.).min(1.) * doux(0., 0.5, g) * (1. + 0.12 * sin(g * 60.)) } else { 0. }; c.m[self.rs].e.2 = l; c.m[self.ga].p.2 = 0.25 + l;
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { c.m[self.pv].r.1 = -rebond(k) * 2.; c.l(self.l).p.2 = 0.62 + doux(0.3, 1., k) * 1.3; }
}
#[cfg(test)] #[test] fn melee_pareille() { for (s, l) in [(3, [4, 2, 0, 3, 1]), (4, [2, 3, 4, 0, 1]), (7, [4, 2, 1, 0, 3]), (12, [2, 1, 4, 3, 0]), (13, [3, 4, 2, 0, 1])] { assert_eq!(melee(&mut Graine::de(s)), l); } }
