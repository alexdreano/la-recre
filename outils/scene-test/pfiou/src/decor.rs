//! Ce qui pousse dans chaque monde : arbres, sapins, champignons, cristaux, rochers, congères, nuages, étoiles ; la clairière et tout ce qui l'entoure.
use crate::{ambiances::Ambiance, regles::{Clairiere, LARG}, tas::*}; use libm::{atan2, cos, hypot, sin, sqrt}; use std::f64::consts::PI; use vivant::{volumes::Courbe, *};
/// le côté d'une case
pub const COTE: f64 = 1.4;
/// le milieu d'une case, dans une clairière de `h` rangs
pub fn lieu(i: usize, h: usize) -> V { V(((i % LARG) as f64 - (LARG - 1) as f64 / 2.) * COTE, 0., ((i / LARG) as f64 - (h - 1) as f64 / 2.) * COTE) }
pub struct Kit { pub t: Tas, pub f: Feuilles, pub r: Alea, a: &'static Ambiance, dens: f64, nuages: &'static [&'static str] }
use mat::*; type S = &'static str;
impl Kit {
    pub fn nouveau(a: &'static Ambiance, dens: f64) -> Kit { Kit { t: Tas::default(), f: Feuilles::default(), r: Alea::semer(1), a, dens, nuages: a.nuages } }
    fn rnd(&mut self, a: f64, b: f64) -> f64 { self.r.entre(a, b) }
    // e : l'échelle, 1 pour la clairière, plus grand autour
    fn arbre(&mut self, x: f64, z: f64, e: f64) {
        let t = self.r.choix(self.a.feuillages); let (h, r) = (0.62 * e, 0.62 * e); let p = self.rnd(-0.1, 0.1) * e; self.t.tronc(&[[x, -0.06, z], [x + p * 0.4, h * 0.5, z + p * 0.2], [x + p, h + 0.15 * e, z]], 0.12 * e, 0.12 * e * 0.55, self.a.ecorce, 10, 9, BOIS);
        let m = if e > 1.4 { 9 } else { 6 }; let mut l: Vec<[f64; 4]> = (0..m).map(|k| { let a = k as f64 * 2.4 + self.rnd(-0.3, 0.3); let u = sqrt((k as f64 + 0.5) / m as f64); [x + p + cos(a) * u * r * 0.72, h + r * (0.58 + (1. - u) * 0.75) + self.rnd(-0.1, 0.1) * r, z + sin(a) * u * r * 0.72, r * self.rnd(0.42, 0.54)] }).collect(); l.push([x + p, h + r * 0.74, z, r * 0.62]);
        self.f.boules(&mut self.r, &l, if e > 1.4 { 330. } else { 190. } * self.dens, 0.31 * sqrt(e), t, dessin::FEUILLE, 0.035);
    }
    fn sapin(&mut self, x: f64, z: f64, e: f64) {
        let (h, r0) = (1.5 * e, 0.56 * e); let et = if e > 1.5 { 8 } else { 5 }; let (a, b, bl) = (teinte(self.a.sapin[0]), teinte(self.a.sapin[1]), teinte("#f3f8ff")); self.t.tronc(&[[x, -0.05, z], [x, h * 0.4, z], [x, h * 0.8, z]], 0.09 * e, 0.03 * e, self.a.ecorce, 6, 8, BOIS);
        for k in 0..et { let t = k as f64 / (et - 1) as f64; let y = h * mel(0.2, 0.9, t); let r = r0 * (1. - t * 0.84) * (1. + (k % 2) as f64 * 0.06); let m = libm::floor(mel(16., 8., t) * (0.55 + 0.45 * self.dens) + 0.5);
            for (rr, dy, sc) in [(0.6, 0., 1.), (0.34, 0.16, 0.85)] { for j in 0..m as usize {
                let g = j as f64 / m * 2. * PI + k as f64 * 1.3 + self.rnd(-0.12, 0.12); let p = V(x + cos(g) * r * rr, y + dy * h * 0.1 - r * rr * 0.42, z + sin(g) * r * rr); self.r.un(); self.r.un(); let d = V(cos(g) * 0.75, 0.72, sin(g) * 0.75).unit(); let mut q = melc(a, b, b01(0.25 + t * 0.45 + self.rnd(-0.2, 0.3) + if rr > 0.5 { 0.15 } else { -0.1 })); if self.r.un() < 0.6 { q = melc(q, bl, self.rnd(0.6, 1.)); }
                let l = (0.28 * e).max(7.4 * r / m) * self.rnd(0.9, 1.2); let n = r * self.rnd(0.9, 1.15) * sc; self.f.carte(p, d, q, dessin::AIGUILLE, l.max(n) * 0.54, 0.012 + t * 0.02, 0);
            } } }
        self.f.boules(&mut self.r, &[[x, h * 0.97, z, 0.13 * e]], 9., 0.22 * e, [self.a.sapin[1], "#ffffff"], dessin::AIGUILLE, 0.03);
    }
    fn rocher(&mut self, x: f64, z: f64, e: f64, cols: &[S]) { let n = 2 + (self.r.un() * 2.) as usize; for k in 0..n { let s = if k > 0 { self.rnd(0.22, 0.34) } else { self.rnd(0.42, 0.5) } * e; let a = self.rnd(0., 6.); let d = if k > 0 { 0.42 * e } else { 0. }; let c = self.r.choix(cols); let o = Pose { s: [s * self.rnd(0.9, 1.15), s * self.rnd(0.8, 1.1), s * self.rnd(0.8, 1.)], ry: a, rz: self.rnd(-0.2, 0.2), tw: self.rnd(0., 30.), ..POSE }; self.t.met(&boule(14), PIERRE, c, x + cos(a) * d, s * 0.42, z + sin(a) * d, o); } }
    /// ses pois éclairent la nuit
    pub fn champignon(&mut self, x: f64, z: f64, s: f64, col: S, lueur: S) {
        let inc = self.rnd(-0.12, 0.12); self.t.met(&tour(0, &[[0.17, 0.], [0.2, 0.06], [0.15, 0.3], [0.13, 0.6], [0.16, 0.75]], 16), PEINT, "#fff0de", x, -0.02, z, Pose { rz: inc, ..grand(s) }); let dessous = teinte("#ffe9d2"); let chapeau = tour(1, &[[0.001, 0.52], [0.2, 0.5], [0.42, 0.4], [0.6, 0.2], [0.66, 0.02], [0.6, -0.05], [0.4, -0.02], [0.2, 0.02], [0.12, 0.03]], 26); self.t.peint(&chapeau, EMAIL, col, x - inc * s * 0.7, s * 0.66, z, Pose { rz: inc, ..grand(s) }, |q, p, _| if p.1 < 0. { *q = dessous; });
        for e in 0..if s > 0.6 { 9 } else { 5 } { let a = e as f64 * 2.4 + x; let t = if e > 0 { 0.25 + 0.62 * sqrt(e as f64 / 9.) } else { 0. }; let (rr, hh) = (0.62 * t, 0.52 - 0.42 * t * t); let o = Pose { s: [0.085 * s * self.rnd(0.8, 1.3), 0.035 * s, 0.085 * s * self.rnd(0.8, 1.3)], rz: -cos(a) * t * 0.8, rx: sin(a) * t * 0.8, ..POSE }; self.t.met(&boule(9), LUEUR, lueur, x - inc * s * 0.7 + cos(a) * rr * s, s * (0.66 + hh) - 0.012 * s, z + sin(a) * rr * s, o); }
    }
    fn souche(&mut self, x: f64, z: f64) { let ec = self.a.ecorce; self.t.met(&fut(0.42, 0.34, 0.5, 18), BOIS, ec, x, -0.03, z, Pose { fil: Some('y'), ..POSE }); self.t.peint(&disque(0.335, 20), BOIS, "#f0c890", x, 0.475, z, POSE, |q, p, _| *q = fois(*q, 0.82 + 0.22 * sin(hypot(p.0, p.2) * 46.).abs())); for k in 0..5 { let a = k as f64 * 1.26 + x; let p = |d: f64, y: f64| [x + cos(a) * d, y, z + sin(a) * d]; self.t.tronc(&[p(0.26, 0.16), p(0.46, 0.05), p(0.6, -0.03)], 0.09, 0.04, ec, 5, 6, BOIS); } self.champignon(x + 0.32, z + 0.36, 0.3, "#ff7a6a", "#fff2c8"); }
    fn cristal(&mut self, x: f64, z: f64, e: f64, n: usize) {
        let c = self.r.choix(self.a.cristaux); for k in 0..n { let a = k as f64 * 2.4 + self.rnd(-0.3, 0.3); let d = if k > 0 { self.rnd(0.16, 0.36) * e } else { 0. }; let h = if k > 0 { self.rnd(0.4, 0.85) } else { self.rnd(1.05, 1.3) } * e; let r = if k > 0 { self.rnd(0.09, 0.14) } else { 0.19 } * e; let inc = if k > 0 { 0.38 } else { 0.06 }; self.t.peint(&taille6(), CRISTAL, c, x + cos(a) * d, -0.05, z + sin(a) * d, Pose { s: [r, h, r], rz: -cos(a) * inc, rx: sin(a) * inc, ry: a, tw: k as f64 + x, fil: None }, |q, p, _| *q = melc(*q, [1.; 3], b01(p.1 - 0.55) * 0.9)); }
        self.rocher(x + 0.1, z + 0.12, 0.62 * e, self.a.roche);
    }
    fn stalagmite(&mut self, x: f64, z: f64, e: f64) { let g = tour(2, &[[1., 0.], [0.72, 0.12], [0.55, 0.3], [0.36, 0.52], [0.24, 0.76], [0.1, 0.95], [0.001, 1.]], 12); for k in 0..4 { let a = k as f64 * 2.2 + x; let d = if k > 0 { 0.32 * e } else { 0. }; let h = if k > 0 { self.rnd(0.35, 0.7) } else { 1.25 } * e; let r = if k > 0 { 0.17 } else { 0.32 } * e; let c = self.r.choix(self.a.roche); self.t.met(&g, PIERRE, c, x + cos(a) * d, -0.04, z + sin(a) * d, Pose { s: [r, h, r], tw: k as f64 * 3. + x, ry: a, ..POSE }); } }
    fn congere(&mut self, x: f64, z: f64, e: f64) { for k in 0..4 { let a = k as f64 * 1.9 + z; let d = if k > 0 { 0.3 * e } else { 0. }; let s = if k > 0 { 0.26 } else { 0.42 } * e; self.t.met(&boule(16), NEIGE, if k % 2 == 1 { "#e6eeff" } else { "#ffffff" }, x + cos(a) * d, s * 0.18, z + sin(a) * d, etire([s, s * 0.62, s * 0.9])); } }
    fn bonhomme(&mut self, x: f64, z: f64) {
        let t = &mut self.t; let w = "#ffffff"; t.met(&boule(20), NEIGE, w, x, 0.32, z, etire([0.42, 0.38, 0.4])); t.met(&boule(20), NEIGE, w, x, 0.86, z, grand(0.29)); for s in [-1., 1.] { t.met(&boule(8), EMAIL, "#2a1a3a", x + s * 0.1, 0.92, z + 0.26, grand(0.038)); t.met(&boule(8), PEINT, "#ffb0b8", x + s * 0.17, 0.82, z + 0.23, etire([0.05, 0.03, 0.02])); t.tronc(&[[x + s * 0.36, 0.45, z], [x + s * 0.6, 0.66, z + 0.05], [x + s * 0.7, 0.82, z]], 0.028, 0.014, "#7a4a3a", 5, 5, BOIS); }
        t.met(&cone(0.045, 0.24, 8), PEINT, "#ff8a3a", x, 0.85, z + 0.27, Pose { rx: PI / 2., ..POSE }); t.met(&tore(0.25, 0.062, 24, 8), TISSU, "#e8505a", x, 0.64, z, Pose { rx: PI / 2., ..POSE }); t.met(&bloc(0.13, 0.34, 0.06, 0.03), TISSU, "#e8505a", x + 0.14, 0.48, z + 0.3, Pose { rz: 0.16, ..POSE }); t.met(&fut(0.27, 0.27, 0.03, 20), TISSU, "#3a3f7a", x, 1.08, z, POSE); t.met(&fut(0.18, 0.16, 0.2, 18), TISSU, "#3a3f7a", x, 1.1, z, POSE);
    }
    fn nuee(&mut self, x: f64, z: f64, e: f64, haut: f64) { let q = boule(if e > 1.15 { 11 } else { 15 }); for k in 0..7 { let a = k as f64 * 2.4; let d = if k > 0 { self.rnd(0.22, 0.4) * e } else { 0. }; let s = if k > 0 { self.rnd(0.26, 0.36) } else { 0.46 } * e; let c = self.r.choix(self.nuages); let y = if k > 0 { self.rnd(0.14, 0.5) * haut } else { 0.42 * haut } * e; self.t.met(&q, NUAGE, c, x + cos(a) * d, y, z + sin(a) * d, etire([s, s * 0.92, s])); } }
    fn moulinet(&mut self, x: f64, z: f64) { let c = self.r.choix(self.a.etoile); self.t.tronc(&[[x, -0.05, z], [x + 0.02, 0.5, z], [x, 0.98, z]], 0.05, 0.035, "#ffffff", 6, 8, EMAIL); self.nuee(x, z, 0.55, 0.7); self.t.etoile(x, 1.2, z + 0.04, 0.34, c); }
    fn touffe(&mut self, x: f64, z: f64, n: usize, h: f64) { let (a, b) = (teinte(self.a.herbe[0]), teinte(self.a.herbe[1])); for _ in 0..n { let q = melc(a, b, self.r.un()); let p = V(x + self.rnd(-0.16, 0.16), -0.01, z + self.rnd(-0.16, 0.16)); let l = self.rnd(0.26, 0.4); let h = h * self.rnd(0.7, 1.2); self.f.brin(&mut self.r, p, q, dessin::HERBE, l, h, 0.06); } }
    fn fleur(&mut self, x: f64, z: f64) { let h = self.rnd(0.2, 0.34); let c = self.r.choix(self.a.fleurs); self.f.brin(&mut self.r, V(x, -0.01, z), teinte(self.a.herbe[0]), dessin::PLEIN, 0.022, h, 0.04); let l = self.rnd(0.17, 0.24); self.f.plat(&mut self.r, V(x, h, z), teinte(c), dessin::MARGUERITE, l, 0.04); if self.r.un() < 0.3 { self.t.met(&boule(7), LUEUR, c, x, h + 0.02, z, grand(0.028)); } }
    /// à part : elle s'en va quand on la traverse
    pub fn ronce(&mut self, x: f64, z: f64) {
        for k in 0..6 { let a = k as f64 * 1.05 + x; let r = self.rnd(0.3, 0.46); let h = self.rnd(0.34, 0.58); let p = [[x - cos(a) * r, -0.03, z - sin(a) * r], [x - cos(a + 0.5) * r * 0.4, h, z - sin(a + 0.5) * r * 0.4], [x + cos(a) * r * 0.5, h * 0.8, z + sin(a) * r * 0.5], [x + cos(a + 0.3) * r, -0.02, z + sin(a + 0.3) * r]]; self.t.tronc(&p, 0.042, 0.026, if k % 2 == 1 { "#8a3f6e" } else { "#6a3a78" }, 12, 6, PEINT);
            let cr = Courbe::nouvelle(&p.map(V::from)); for j in 1..8 { let p = cr.a(j as f64 / 8.); let o = Pose { rx: self.rnd(-1.4, 1.4), rz: self.rnd(-1.4, 1.4), ..POSE }; self.t.met(&cone(0.022, 0.09, 5), PEINT, "#ffc9d8", p.0, p.1, p.2, o); if j % 3 == 1 { self.f.plat(&mut self.r, V(p.0, p.1 + 0.04, p.2), teinte("#5f9a5a"), dessin::FEUILLE, 0.22, 0.02); } if j % 3 == 2 { for e in 0..4 { let f = e as f64 * 2.; self.t.met(&boule(7), EMAIL, "#5a2f9a", p.0 + cos(f) * 0.03, p.1 + 0.05 + (e % 2) as f64 * 0.035, p.2 + sin(f) * 0.03, grand(0.034)); } } } }
    }
    fn mur(&mut self, x: f64, z: f64) {
        match self.a.nom {
            "foret" => { let t = self.r.un(); if t < 0.55 { let e = self.rnd(0.95, 1.1); self.arbre(x, z, e); } else if t < 0.72 { self.rocher(x, z, 1.05, self.a.roche); } else if t < 0.88 { let s = self.rnd(0.82, 0.95); let c = self.r.choix(&["#ff6f7f", "#8a6af0", "#ff9a4a", "#4ab8d8"]); self.champignon(x - 0.06, z - 0.04, s, c, "#fff2c8"); self.champignon(x + 0.4, z + 0.34, 0.38, "#ff9ac0", "#fff2c8"); } else { self.souche(x, z); } }
            "grotte" => { let t = self.r.un(); if t < 0.45 { let e = self.rnd(0.9, 1.05); self.cristal(x, z, e, 6); } else if t < 0.75 { self.stalagmite(x, z, 1.); } else if t < 0.9 { self.rocher(x, z, 1.1, self.a.roche); } else { self.champignon(x, z, 0.95, "#4fd0d8", "#c8fff4"); } }
            "neige" => { let t = self.r.un(); if t < 0.62 { let e = self.rnd(0.9, 1.05); self.sapin(x, z, e); } else if t < 0.82 { self.rocher(x, z, 1., &["#8a9cc8", "#a4b4dc"]); self.congere(x, z + 0.12, 0.7); } else { self.bonhomme(x, z); } }
            _ => if self.r.un() < 0.6 { let e = self.rnd(1., 1.12); self.nuee(x, z, e, 1.); } else { self.moulinet(x, z); }
        }
    }
    // de plus en plus grand vers le fond, bas devant pour ne rien cacher
    fn autour(&mut self, x: f64, z: f64, e: f64, bas: bool) {
        match (self.a.nom, bas) {
            ("foret", true) => { if self.r.un() < 0.5 { self.rocher(x, z, 0.8, self.a.roche); } else { let s = self.rnd(0.3, 0.5); let c = self.r.choix(&["#ff6f7f", "#8a6af0", "#4ab8d8"]); self.champignon(x, z, s, c, "#fff2c8"); } self.touffe(x + 0.4, z, 6, 0.4); }
            ("foret", _) => self.arbre(x, z, e),
            ("grotte", true) => if self.r.un() < 0.5 { self.rocher(x, z, 0.8, self.a.roche); } else { self.cristal(x, z, 0.5, 4); },
            ("grotte", _) => if self.r.un() < 0.4 { self.cristal(x, z, e * 0.95, 7); } else { self.stalagmite(x, z, e * 1.35); },
            ("neige", true) => self.congere(x, z, 1.), ("neige", _) => self.sapin(x, z, e * 1.05),
            _ => { self.nuee(x, z, if bas { 0.9 } else { e * 1.05 }, if bas { 0.5 } else { 0.9 }); if !bas && self.r.un() < 0.16 { let c = self.r.choix(self.a.etoile); self.t.etoile(x, e * 1.25, z, 0.26, c); } }
        }
    }
}
/// tout le décor d'une clairière, et ses cases vraiment vides
pub fn clairiere(c: &Clairiere, a: &'static Ambiance, leger: bool) -> (Kit, Vec<usize>) {
    let mut k = Kit::nouveau(a, if leger { 0.6 } else { 1. }); let mut libres = vec![]; let (g, n, h) = (c.graine as u64, c.n as u64, c.h); let esprit: Vec<usize> = c.etres.iter().filter(|e| e.k == "vent").map(|e| e.i).collect();
    for i in 0..c.sol.len() { let (V(x, _, z), s) = (lieu(i, h), c.sol[i]); k.r = Alea::semer(g * 11 + n * 53 + i as u64 * 31);
        if s == b'#' && !esprit.contains(&i) { let x = x + k.rnd(-0.06, 0.06); let z = z + k.rnd(-0.06, 0.06); k.mur(x, z); } else if esprit.contains(&i) { k.nuages = &["#e8efff", "#cfdcff"]; k.nuee(x, z, 0.62, 0.4); k.nuages = a.nuages; } else if s == b'f' && a.nom == "neige" { k.congere(x, z, 0.82); }
        else if s == b'.' || s == b'f' { for q in 0..4 { let u = ((q % 2) as f64 - 0.5) * 1.06; let v = ((q >> 1) as f64 - 0.5) * 1.06; if k.r.un() < 0.5 { k.touffe(x + u, z + v, 3, 0.2); } else if k.r.un() < 0.45 { k.fleur(x + u * 1.02, z + v * 1.02); } } if s == b'.' && !c.objets.a(i) { libres.push(i); } } }
    // la lisière et la profondeur : un semis en quinconce autour du plateau
    k.r = Alea::semer(g * 7 + n * 13 + 3); let (bx, bz) = (LARG as f64 / 2. * COTE, h as f64 / 2. * COTE); let mut z = -bz - 13.;
    while z < bz + 4.5 { let mut x = -bx - 9.; while x < bx + 9. { let xx = x + k.rnd(-0.45, 0.45); let zz = z + k.rnd(-0.45, 0.45); x += 1.55; let d = hypot((xx.abs() - bx).max(0.), (zz.abs() - bz).max(0.)); if d < 0.62 || (zz < -bz && c.gardien.is_some() && xx.abs() < 2.6 && d < 4.) || (zz < -bz && c.lune && xx.abs() < 3.4 && d < 5.) { continue; }
        let devant = zz > bz - 0.6; if d > 4.2 && !devant && k.r.un() < 0.25 { continue; } let e = if devant { 1. } else { (1.05 + d * 0.16).clamp(1., 2.3) * if zz > 0. { 0.82 } else { 1. } * k.rnd(0.85, 1.15) }; if devant && d > 1.7 && k.r.un() < 0.6 { k.touffe(xx, zz, 6, 0.34); continue; } k.autour(xx, zz, e, devant && xx.abs() < bx + 3.); } z += 1.55; }
    for _ in 0..if leger { 60 } else { 130 } { let a = k.rnd(0., 2. * PI); let x = cos(a) * (bx + k.rnd(0.3, 2.4)); let z = sin(a) * (bz + k.rnd(0.3, 2.)); if x.abs() < bx + 0.2 && z.abs() < bz + 0.2 { continue; } if k.r.un() < 0.6 { k.touffe(x, z, 4, 0.3); } else { k.fleur(x, z); } }
    (k, libres)
}
/// l'angle d'une direction vue de haut
pub fn cap(d: V) -> f64 { atan2(d.0, d.2) }
