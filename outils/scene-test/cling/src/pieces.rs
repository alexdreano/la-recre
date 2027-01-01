//! Les objets à poser, ce qu'ils font aux billes, et le déroulement d'un essai. Sans affichage.
use crate::niveaux::Niveau;
use crate::physique::*;

#[derive(Clone, Copy, PartialEq, Eq, Debug, Hash)]
#[rustfmt::skip]
pub enum Genre { Rail, Regle, Livre, Coude, Tremplin, Tube, Coussin, Tambour, Ressort, Entonnoir, Bascule, Moulin, Cuillere, Dominos, Aimant, Ventilo, Tapis, Aiguillage, /* fixés au panneau par le niveau : */ Etagere, Bloc, Bouton, Porte }
use Genre::*;
/// ce que l'enfant peut poser, dans l'ordre du plateau
pub const GENRES: [Genre; 18] = [Rail, Regle, Livre, Coude, Tremplin, Tube, Coussin, Tambour, Ressort, Entonnoir, Bascule, Moulin, Cuillere, Dominos, Aimant, Ventilo, Tapis, Aiguillage];
const NOMS: [&str; 22] = ["rail", "regle", "livre", "coude", "tremplin", "tube", "coussin", "tambour", "ressort", "entonnoir", "bascule", "moulin", "cuillere", "dominos", "aimant", "ventilo", "tapis", "aiguillage", "etagere", "bloc", "bouton", "porte"];
impl Genre {
    pub fn nom(self) -> &'static str { NOMS[self as usize] }
    pub fn de(nom: &str) -> Option<Genre> { let i = NOMS.iter().position(|n| *n == nom)?; GENRES.into_iter().chain([Etagere, Bloc, Bouton, Porte]).nth(i) }
    /// il ne se tourne pas
    pub fn droit(self) -> bool { matches!(self, Entonnoir | Bascule | Dominos | Aiguillage) }
    /// il se retourne
    pub fn flip(self) -> bool { matches!(self, Coude | Tremplin | Bascule | Cuillere | Ventilo | Tapis | Aiguillage) }
}

/// un objet posé : centre, angle en degrés, `m` = -1 s'il est retourné ; `w`, `h` : tailles des éléments fixes. `id` le suit tant qu'il existe
#[derive(Clone, Copy, PartialEq, Debug)]
pub struct Pose { pub k: Genre, pub x: f64, pub y: f64, pub a: f64, pub m: f64, pub w: f64, pub h: f64, pub id: u32 }
pub const fn pose(k: Genre, x: f64, y: f64, a: f64, m: f64) -> Pose { Pose { k, x, y, a, m, w: 0., h: 0., id: 0 } }
impl Pose {
    pub fn angle(&self) -> f64 { if self.k.droit() || self.k == Moulin { 0. } else { rad(self.a) } }
    pub fn large(&self) -> f64 { if self.w > 0. { self.w } else if self.k == Etagere { 2. } else { 1. } }
    pub fn haut(&self) -> f64 { if self.h > 0. { self.h } else if self.k == Porte { 1.6 } else { 1. } }
}

/// ce que la bille touche
fn formes(p: &Pose) -> Vec<Forme> {
    use Mat::{Bois, Carton, Gomme, Metal, Peau, Peint, Velours}; let b = |w, h, m, x, y| boite(w, h, m, x, y, 0., 0.02); let r = |w, h, m, x, y, r| boite(w, h, m, x, y, 0., r);
    match p.k {
        Rail => vec![b(3., 0.16, Bois, 0., 0.)], Regle => vec![b(4.4, 0.1, Mat::Regle, 0., 0.)], Livre => vec![r(2., 0.5, Mat::Livre, 0., 0., 0.04)],
        Coude => vec![arc(0.45, 0.45, 1.25, 180., 270., Bois, 0.07), b(0.14, 0.5, Bois, -0.8, 0.68), b(0.5, 0.14, Bois, 0.68, -0.8)],
        Tremplin => vec![arc(0., 1.6, 1.95, 236., 318., Peint, 0.07)], Tube => vec![b(2.8, 0.08, Carton, 0., 0.41), b(2.8, 0.08, Carton, 0., -0.41)],
        Coussin => vec![r(2., 0.62, Mat::Coussin, 0., 0., 0.24)], Tambour => vec![r(1.6, 0.4, Peint, 0., -0.12, 0.06), r(1.5, 0.16, Peau, 0., 0.12, 0.06)], Ressort => vec![b(1.2, 0.22, Bois, 0., -0.34), r(1.1, 0.16, Peint, 0., 0.02, 0.06)],
        Entonnoir => vec![boite(1.16, 0.1, Metal, -0.78, 0.12, -rad(48.), 0.02), boite(1.16, 0.1, Metal, 0.78, 0.12, rad(48.), 0.02), b(0.1, 0.5, Metal, -0.38, -0.52), b(0.1, 0.5, Metal, 0.38, -0.52)],
        Bascule => vec![poly(&[[-0.32, -0.62], [0.32, -0.62], [0., -0.1]], Peint, 0.03)], Moulin | Aiguillage => vec![], Cuillere => vec![b(0.9, 0.24, Bois, 0.55, -0.52), b(0.22, 0.5, Bois, 0.55, -0.3)], Dominos => vec![b(3.3, 0.14, Bois, 0., -0.57)],
        Aimant => vec![arc(0., 0., 0.42, 180., 360., Metal, 0.17), b(0.34, 0.4, Metal, -0.42, 0.2), b(0.34, 0.4, Metal, 0.42, 0.2)], Ventilo => vec![r(0.62, 1.3, Peint, -0.1, 0., 0.28), b(0.3, 0.5, Bois, -0.1, -0.8)],
        Tapis => { let mut f = r(3., 0.52, Velours, 0., 0., 0.25); f.surf = 3.6; vec![f] }
        Etagere => vec![b(p.large(), 0.18, Peint, 0., 0.)], Bloc => vec![r(p.large(), p.haut(), Peint, 0., 0., 0.06)], Bouton => vec![b(0.9, 0.16, Peint, 0., -0.02), r(0.6, 0.16, Gomme, 0., 0.1, 0.06)], Porte => vec![b(0.22, p.haut(), Metal, 0., 0.)],
    }
}
/// extrémités qui s'aimantent
fn aimants(k: Genre) -> &'static [[f64; 2]] { match k { Rail => &[[-1.5, 0.08], [1.5, 0.08]], Regle => &[[-2.2, 0.05], [2.2, 0.05]], Livre => &[[-1., 0.25], [1., 0.25]], Coude => &[[-0.73, 0.9], [0.9, -0.73]], Tremplin => &[[-1.05, 0.04], [1.4, 0.34]], Tube => &[[-1.4, -0.37], [1.4, -0.37]], Dominos => &[[-1.65, -0.5], [1.65, -0.5]], Tapis => &[[-1.3, 0.26], [1.3, 0.26]], _ => &[] } }

/* ── Ce que font les objets à chaque pas ── */
pub enum Crochet {
    Entonnoir { i: usize, x: f64, y: f64 }, Bascule { b: usize, i: usize, lim: f64 }, Aiguillage { b: usize, i: usize, lim: f64 }, Moulin { b: usize, i: usize, cran: Option<f64> },
    Cuillere { b: usize, i: usize, k: f64, a: f64, th: f64, et: u8, t: f64 }, Aimant { i: usize, x: f64, y: f64 },
    /// `vu` : les billes dans le souffle, et si rien ne les en cache
    Ventilo { b: usize, x: f64, y: f64, c: f64, s: f64, k: f64, n: u32, vu: Vec<(u32, bool)> }, Porte { b: usize, haut: f64 },
}
impl Crochet {
    pub fn agir(&mut self, m: &mut Monde, h: f64) {
        match self {
            Crochet::Entonnoir { i, x, y } => entonnoir(m, h, *i, *x, *y),
            Crochet::Bascule { b, i, lim } | Crochet::Aiguillage { b, i, lim } => {
                let bascule = *lim < 0.4; let (frein, bruit, rebond) = if bascule { (0.5, 0.8, 0.12) } else { (2.2, 0.5, 0.1) }; let c = &mut m.corps[*b]; c.w *= 1. - frein * h;
                if c.a > *lim && c.w > 0. || c.a < -*lim && c.w < 0. { let (w, x, y) = (c.w, c.x, c.y); c.w *= -rebond; if w.abs() > bruit { m.dire(Fait::Toc, None, Some(*i), w.abs(), x, if bascule { y } else { y + 0.3 }); } }
            }
            Crochet::Moulin { b, i, cran } => { let c = &mut m.corps[*b]; c.w *= 1. - 1.1 * h; if c.w.abs() < 0.002 { c.w = 0.; } let q = (c.a / rad(45.)).floor(); if Some(q) != *cran { let (w, x, y) = (c.w.abs(), c.x, c.y); if cran.is_some() && w > 0.4 { m.dire(Fait::Cran, None, Some(*i), w, x, y); } *cran = Some(q); } }
            Crochet::Cuillere { b, i, k, a, th, et, t } => {
                let (ar, fin) = (rad(8.), rad(-46.)); let c = &mut m.corps[*b]; let (px, py) = (c.x - 1.98 * *k * c.c - 0.33 * c.s, c.y - 1.98 * *k * c.s + 0.33 * c.c);
                match *et {
                    0 => { let mut q = None; for (j, o) in m.billes.iter().enumerate() { if o.mode == Mode::Libre && (o.x - px) * (o.x - px) + (o.y - py) * (o.y - py) < 0.1 && o.vx * o.vx + o.vy * o.vy < 2.5 { q = Some(j); } } *t = if q.is_some() { *t + h } else { 0. }; c.w = 0.; if *t > 0.32 { *et = 1; *t = 0.; m.dire_la(Fait::Cuillere, q.unwrap(), Some(*i), 0.); } }
                    1 => { *t += h; let w = (45. * *t).min(6.1); c.w = -w * *k; *th -= w * h; if *th < fin { *et = 2; *t = 0.; c.w = 0.; } }
                    2 => { c.w = 0.; *t += h; if *t > 0.5 { *et = 3; } }
                    _ => { c.w = 1.3 * *k; *th += 1.3 * h; if *th >= ar { *th = ar; *et = 0; *t = 0.; c.w = 0.; c.a = rad(*a) + *k * ar; c.placer(); } }
                }
                m.corps[*b].etat = *et;
            }
            Crochet::Aimant { i, x, y } => for j in 0..m.billes.len() {
                let b = &mut m.billes[j]; if b.genre != Matiere::Acier || b.dort || b.mode != Mode::Libre { continue; } let (dx, dy) = (*x - b.x, *y - b.y); let q = dx * dx + dy * dy; if q > 11.6 { continue; }
                let d = q.sqrt(); let f = 110. / (q + 0.5) * (1. - d / 3.4) * h; b.vx += dx / d * f; b.vy += dy / d * f; if d < 0.95 { b.vx *= 1. - 3. * h; b.vy *= 1. - 3. * h; b.w *= 1. - 3. * h; } if !b.attire && d < 2.6 { b.attire = true; m.dire_la(Fait::Aimant, j, Some(*i), 0.); }
            },
            Crochet::Ventilo { b, x, y, c, s, k, n, vu } => { let (x, y, c, s, k) = (*x, *y, *c, *s, *k); *n += 1; for j in 0..m.billes.len() {
                let o = &m.billes[j]; if o.dort || o.mode != Mode::Libre { continue; } let (dx, dy, id) = (o.x - x, o.y - y, o.id); let (u, v) = ((dx * c + dy * s) * k, -dx * s + dy * c); if u < 0.2 || u > 4.6 || v.abs() > 0.95 { vu.retain(|q| q.0 != id); continue; }
                let ici = vu.iter().position(|q| q.0 == id); if *n % 12 == 0 || ici.is_none() { let clair = m.libre(x + c * k * 0.4, y + s * k * 0.4, o.x, o.y, *b); match ici { Some(i) => vu[i].1 = clair, None => vu.push((id, clair)) } }
                if !vu.iter().any(|q| q.0 == id && q.1) { continue; } let o = &mut m.billes[j]; let f = 33. * (1. - u / 4.9) * (1. - 0.55 * v.abs()) * o.im * h; o.vx += c * k * f; o.vy += s * k * f;
            } }
            Crochet::Porte { b, haut } => { let ouvert = m.ouvert.is_some(); let c = &mut m.corps[*b]; c.vy = if ouvert && c.y < *haut { 3.6 } else { 0. }; }
        }
    }
}
/// la bille tourne vraiment dans le cône, en trois dimensions
fn entonnoir(m: &mut Monde, h: f64, i: usize, px: f64, py: f64) {
    let k = 1.02; let haut = (1. + k * k as f64).sqrt() * R; let y0 = py - 0.33;
    for j in 0..m.billes.len() {
        if m.billes[j].dort { continue; }
        match m.billes[j].mode {
            Mode::Libre => { let b = &mut m.billes[j]; let dx = b.x - px; let d = dx.abs(); if d < 0.95 && b.vy < 0. && b.y < y0 + k * d + haut && b.y > py - 0.1 { let v = (b.vx * b.vx + b.vy * b.vy).sqrt(); b.mode = Mode::Cone(i); b.cx = dx; b.cz = 0.02; b.cv = borne(b.vx * 0.55, -4., 4.); b.cw = borne(1.6 + v * 0.28, 0., 4.4); b.ct = 0.; m.dire_la(Fait::Cone, j, Some(i), v); } }
            Mode::Cone(q) if q == i => {
                let mut b = m.billes[j].clone(); let ou = |v: f64| if v == 0. { 1e-6 } else { v };
                let d = ou((b.cx * b.cx + b.cz * b.cz).sqrt()); let g = G * k / (1. + k * k) * 0.714; b.ct += h; b.cv -= b.cx / d * g * h; b.cw -= b.cz / d * g * h; let q = 1. - (0.62 + b.ct * 0.22) * h; b.cv *= q; b.cw *= q; b.cx += b.cv * h; b.cz += b.cw * h;
                for (n, o) in m.billes.iter_mut().enumerate() { if n != j && o.mode == Mode::Cone(i) {
                    let (u, w) = (b.cx - o.cx, b.cz - o.cz); let q = ou((u * u + w * w).sqrt()); let t = R * 1.7 - q;
                    if t > 0. { let (x, z) = (u / q, w / q); let n = (b.cv - o.cv) * x + (b.cw - o.cw) * z; b.cx += x * t * 0.5; b.cz += z * t * 0.5; o.cx -= x * t * 0.5; o.cz -= z * t * 0.5; if n < 0. { b.cv -= n * x * 0.9; b.cw -= n * z * 0.9; o.cv += n * x * 0.9; o.cw += n * z * 0.9; } }
                } }
                let e = (b.cx * b.cx + b.cz * b.cz).sqrt(); if e > 0.95 { let (u, w) = (b.cx / e, b.cz / e); let n = b.cv * u + b.cw * w; b.cx = u * 0.95; b.cz = w * 0.95; if n > 0. { b.cv -= 1.4 * n * u; b.cw -= 1.4 * n * w; } }
                let v = (b.cv * b.cv + b.cw * b.cw).sqrt(); b.vit = v; b.sur = Some(Mat::Metal); b.x = px + b.cx; b.z = b.cz; b.y = y0 + k * e + haut; b.a -= b.cv / R * h; if e < 0.16 && v < 2.1 || b.ct > 7. { b.mode = Mode::Cou(i); b.vx = 0.; b.vy = 0.; }
                m.billes[j] = b;
            }
            Mode::Cou(q) if q == i => { let b = &mut m.billes[j]; b.vy -= G * h; b.y += b.vy * h; b.x += (px - b.x) * 14. * h; b.z += (0. - b.z) * 14. * h; b.vit = -b.vy; if b.y < py - 0.72 { b.mode = Mode::Libre; b.x = px; b.z = 0.; b.vx = 0.; b.w = 0.; } }
            _ => {}
        }
    }
}
/// pose un objet dans le monde ; `i` : son rang, éléments du niveau d'abord
fn ajouter(m: &mut Monde, p: &Pose, i: usize) {
    let f = formes(p); let (px, py) = (p.x, p.y); let mut b = Corps::neuf(px, py, p.angle(), p.m, f); b.piece = Some(i); b.toucher = match p.k { Ressort => Toucher::Ressort { libre: 0. }, Bouton => Toucher::Bouton, _ => Toucher::Rien };
    let ici = if b.formes.is_empty() { usize::MAX } else if p.k == Porte { m.mobile(b) } else { m.fixe(b) };
    let mut mobile = |x: f64, y: f64, a: f64, k: f64, f: Vec<Forme>, im: f64, ii: f64, dort: bool| { let mut b = Corps::neuf(x, y, a, k, f); b.piece = Some(i); b.im = im; b.ii = ii; b.dort = dort; m.mobile(b) }; let bo = |w, h, mat, x, y| boite(w, h, mat, x, y, 0., 0.02);
    let c = match p.k {
        Entonnoir => Crochet::Entonnoir { i, x: px, y: py },
        Bascule => { let lim = rad(15.); Crochet::Bascule { b: mobile(px, py, p.m * lim, 1., vec![bo(3.8, 0.12, Mat::Bois, 0., 0.)], 0., 0.75, false), i, lim } }
        Aiguillage => { let lim = rad(33.); Crochet::Aiguillage { b: mobile(px, py - 0.3, p.m * lim, 1., vec![bo(1.9, 0.11, Mat::Bois, 0., 0.), bo(0.11, 1.15, Mat::Bois, 0., 0.58)], 0., 2.2, false), i, lim } }
        Moulin => Crochet::Moulin { b: mobile(px, py, rad(p.a), 1., vec![bo(2.44, 0.1, Mat::Peint, 0., 0.), bo(0.1, 2.44, Mat::Peint, 0., 0.), boite(0.36, 0.36, Mat::Bois, 0., 0., 0., 0.12)], 0., 1.5, false), i, cran: None },
        Cuillere => { let (k, c, s, ar) = (p.m, cos(rad(p.a)), sin(rad(p.a)), rad(8.)); Crochet::Cuillere { b: mobile(px + 0.55 * k * c + 0.06 * s, py + 0.55 * k * s - 0.06 * c, rad(p.a) + k * ar, k, vec![bo(1.75, 0.1, Mat::Metal, -0.72, 0.), arc(-1.98, 0.4, 0.44, 196., 344., Mat::Metal, 0.05)], 0., 0., false), i, k, a: p.a, th: ar, et: 0, t: 0. } }
        Dominos => { for n in 0..5 { mobile(px - 1.24 + n as f64 * 0.62, py, 0., 1., vec![boite(0.2, 1., Mat::Domino, 0., 0., 0., 0.001)], 1. / 0.3, 12. / (0.3 * 1.04), true); } return; }
        Aimant => Crochet::Aimant { i, x: px - 0.3 * sin(rad(p.a)), y: py + 0.3 * cos(rad(p.a)) },
        Ventilo => Crochet::Ventilo { b: ici, x: px, y: py, c: cos(rad(p.a)), s: sin(rad(p.a)), k: p.m, n: 0, vu: vec![] },
        Porte => Crochet::Porte { b: ici, haut: py + p.haut() * 0.96 },
        _ => return,
    };
    m.crochets.push(c);
}

/* ── Place occupée : sert à empêcher les objets de se traverser ── */
pub type Quad = [f64; 8];
/// milieu, largeur, hauteur, angle en degrés
fn rectangles(p: &Pose) -> Vec<[f64; 5]> {
    let z = |l: &[[f64; 4]]| l.iter().map(|q| [q[0], q[1], q[2], q[3], 0.]).collect();
    match p.k {
        Tube => z(&[[0., 0., 2.8, 0.9]]), Ressort => z(&[[0., -0.17, 1.2, 0.56]]), Entonnoir => z(&[[0., 0.3, 2.3, 0.5], [0., -0.42, 0.9, 0.7]]), Bascule => z(&[[0., 0., 3.7, 1.15]]), Moulin => vec![[0., 0., 2.5, 1.04, 0.], [0., 0., 1.04, 2.5, 0.], [0., 0., 1.8, 1.8, 45.]],
        Cuillere => z(&[[-0.45, -0.1, 2.9, 0.95]]), Dominos => z(&[[0., -0.04, 3.3, 1.1]]), Aimant => z(&[[0., -0.08, 1.2, 1.]]), Ventilo => z(&[[-0.1, -0.2, 0.7, 1.6]]), Aiguillage => z(&[[0., 0.15, 1.9, 1.5]]),
        Etagere => z(&[[0., 0., p.large(), 0.18]]), Bloc => z(&[[0., 0., p.large(), p.haut()]]), Porte => z(&[[0., 0., 0.22, p.haut()]]),
        _ => { let mut l = vec![]; for f in formes(p) { match &f.t {
            Trace::Poly { l: pts, .. } => { let (mut a, mut b, mut c, mut d) = (1e9f64, -1e9f64, 1e9f64, -1e9f64); for [x, y] in pts { a = a.min(*x); b = b.max(*x); c = c.min(*y); d = d.max(*y); } l.push([(a + b) / 2., (c + d) / 2., b - a + 2. * f.r, d - c + 2. * f.r, 0.]); }
            Trace::Arc { c, ray, u, ch, .. } => { let n = 7.; let (a0, h) = (libm::atan2(u[1], u[0]), libm::acos(*ch)); for i in 0..7 { let t = a0 - h + 2. * h * (i as f64 + 0.5) / n; l.push([c[0] + libm::cos(t) * ray, c[1] + libm::sin(t) * ray, 2. * ray * libm::sin(h / n), f.r * 2., t.to_degrees() + 90.]); } }
        } } l }
    }
}
pub fn emprise(p: &Pose, marge: f64) -> Vec<Quad> {
    rectangles(p).iter().map(|l| {
        let marge = marge.min(l[2] / 2. - 0.01).min(l[3] / 2. - 0.01); let (w, h, q) = (l[2] / 2. - marge, l[3] / 2. - marge, rad(l[4])); let (cq, sq, c, s) = (cos(q), sin(q), cos(p.angle()), sin(p.angle())); let mut o = [0.; 8];
        for (i, (u, v)) in [(-w, -h), (w, -h), (w, h), (-w, h)].into_iter().enumerate() { let (x, y) = ((l[0] + u * cq - v * sq) * p.m, l[1] + u * sq + v * cq); let i = if p.m < 0. { 3 - i } else { i }; o[i * 2] = p.x + x * c - y * s; o[i * 2 + 1] = p.y + x * s + y * c; }
        o
    }).collect()
}
pub fn carre(x: f64, y: f64, w: f64, h: f64) -> Quad { [x - w / 2., y - h / 2., x + w / 2., y - h / 2., x + w / 2., y + h / 2., x - w / 2., y + h / 2.] }
pub fn place_depart(n: &Niveau) -> Quad { carre(n.depart[0], n.depart[1] + 0.2, 1., 1.3) }
pub fn place_but(n: &Niveau) -> Quad { carre(n.but[0], n.but[1] + 0.45, 2. * n.large + 0.4, 1.1) }
/// les places déjà prises : départ, arrivée, cloche, éléments fixes, et les autres objets
pub fn obstacles(n: &Niveau, poses: &[Pose], sauf: Option<u32>) -> Vec<Quad> {
    let mut l = vec![place_depart(n), place_but(n)]; if let Some([x, y]) = n.cloche { l.push(carre(x, y, 0.7, 0.8)); } for p in &n.fixes { l.extend(emprise(p, 0.03)); } for a in &n.attente { l.push(carre(a[0], a[1], 0.56, 0.56)); }
    for p in poses { if Some(p.id) != sauf { l.extend(emprise(p, 0.05)); } } l
}
/// le pire recouvrement : de combien bouger pour en sortir, et sa profondeur
pub fn gene(p: &Pose, l: &[Quad]) -> Option<[f64; 3]> {
    let mut pire: Option<[f64; 3]> = None; let mut voir = |q: [f64; 3]| if pire.is_none_or(|p| q[2] > p[2]) { pire = Some(q); };
    for e in emprise(p, 0.05) { for o in l { if let Some(q) = recouvre(o, &e) { voir(q); } } for i in (0..8).step_by(2) { for (d, x, y) in [(-LARG / 2. - e[i], 1., 0.), (e[i] - LARG / 2., -1., 0.), (-e[i + 1], 0., 1.), (e[i + 1] - HAUT, 0., -1.)] { if d > 0. { voir([x * d, y * d, d]); } } } }
    pire
}
/// glisse un objet jusqu'à la place libre la plus proche, s'il y en a une
pub fn caser(p: &Pose, l: &[Quad]) -> Option<Pose> {
    let mut q = *p; let signe = |v: f64| if v > 0. { 0.001 } else if v < 0. { -0.001 } else { 0. };
    for _ in 0..14 { let Some(g) = gene(&q, l) else { return Some(q) }; q.x += g[0] * 1.02 + signe(g[0]); q.y += g[1] * 1.02 + signe(g[1]); }
    if gene(&q, l).is_some() { None } else { Some(q) }
}
pub fn bouts(p: &Pose) -> Vec<[f64; 2]> { let (c, s, m) = (cos(p.angle()), sin(p.angle()), p.m); aimants(p.k).iter().map(|[u, v]| [p.x + u * m * c - v * s, p.y + u * m * s + v * c]).collect() }

/* ── Un essai : le panneau, les objets posés, les billes lâchées une par une ── */
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Fin { Gagne, Perdu }
/// `pieces` : les éléments du niveau, puis les objets posés ; `Corps::piece` et `Evt::piece` sont des rangs dans cette liste
pub struct Essai { pub m: Monde, pub pieces: Vec<Pose>, pub fixes: usize, pub n: usize, pub lachees: usize, pub rentrees: usize, pub cloche: bool, pub fin: Option<Fin>, prochain: f64 }
impl Essai {
    pub fn neuf(n: &Niveau, poses: &[Pose]) -> Essai {
        let mut m = Monde::neuf(); let w = LARG / 2.; let mut mur = |l, h, x, y, mat, sol| { let mut b = Corps::neuf(x, y, 0., 1., vec![boite(l, h, mat, 0., 0., 0., 0.02)]); b.sol = sol; m.fixe(b); };
        mur(LARG + 2., 1., 0., -0.5, Mat::Feutre, true); mur(1., HAUT + 2., -w - 0.5, HAUT / 2., Mat::Peint, false); mur(1., HAUT + 2., w + 0.5, HAUT / 2., Mat::Peint, false); mur(LARG + 2., 1., 0., HAUT + 0.5, Mat::Peint, false);
        let (l, i, f) = (n.large, rad(9.), Mat::Feutre); m.fixe(Corps::neuf(n.but[0], n.but[1], 0., 1., vec![boite(2. * l - 0.1, 0.14, f, 0., 0.07, 0., 0.02), boite(0.1, 0.95, f, -l + 0.02, 0.52, i, 0.02), boite(0.1, 0.95, f, l - 0.02, 0.52, -i, 0.02)]));
        let pieces: Vec<Pose> = n.fixes.iter().chain(poses).copied().collect(); for (i, p) in pieces.iter().enumerate() { ajouter(&mut m, p, i); }
        for [x, y] in &n.attente { let b = m.bille(*x, *y, n.bille); b.dort = true; b.attente = true; }
        Essai { m, pieces, fixes: n.fixes.len(), n: n.n, lachees: 0, rentrees: 0, cloche: false, fin: None, prochain: 0.25 }
    }
    pub fn lacher(&mut self, n: &Niveau) {
        let g = if n.suite.is_empty() { n.bille } else { n.suite[self.lachees % n.suite.len()] }; let rang = self.lachees; let b = self.m.bille(n.depart[0], n.depart[1], g); b.rang = rang; b.vy = -0.2; self.lachees += 1; self.prochain = self.m.t + n.rythme; let i = self.m.billes.len() - 1; self.m.dire_la(Fait::Lache, i, None, 0.);
    }
    pub fn pas(&mut self, n: &Niveau) {
        if self.lachees < self.n && self.m.t >= self.prochain { self.lacher(n); } self.m.pas(); let [bx, by] = n.but;
        for i in 0..self.m.billes.len() {
            let b = &self.m.billes[i]; if b.dort { continue; } let (x, y, vit) = (b.x, b.y, b.vit);
            if let (Some([cx, cy]), false) = (n.cloche, self.cloche) { if (x - cx) * (x - cx) + (y - cy) * (y - cy) < 0.4 { self.cloche = true; self.m.dire(Fait::Cloche, Some(i), None, vit, cx, cy); } }
            let b = &mut self.m.billes[i]; if (x - bx).abs() < n.large && y > by && y < by + 0.78 { b.but += DT; if b.but > 0.3 && !b.gagne { b.gagne = true; b.finie = true; self.rentrees += 1; let v = self.rentrees as f64; self.m.dire_la(Fait::But, i, None, v); } } else if !b.gagne { b.but = 0.; }
            let b = &mut self.m.billes[i]; if !b.finie && (b.calme > 1.1 || b.sol > 0.25 && b.vit < 0.8 || b.sol > 1.6) { b.finie = true; b.perdue = true; self.m.dire_la(Fait::Perdue, i, None, 0.); }
        }
        if self.fin.is_none() && !n.libre {
            if self.rentrees > 0 { self.fin = Some(Fin::Gagne); self.m.dire(Fait::Gagne, None, None, 0., bx, by); }
            else if self.lachees >= self.n && self.m.billes.iter().all(|b| b.dort || b.finie) && !self.remue() || self.m.t > 30. { self.fin = Some(Fin::Perdu); self.m.dire(Fait::Perdu, None, None, 0., bx, by); }
        }
    }
    /// un domino tombe encore, la cuillère lance : on attend avant de dire que c'est raté
    fn remue(&self) -> bool { self.m.mobiles.iter().any(|&i| { let b = &self.m.corps[i]; !b.dort && if b.im != 0. { b.w.abs() > 0.25 || b.vx * b.vx + b.vy * b.vy > 0.05 } else { b.etat == 1 } }) }
    pub fn jouer(&mut self, n: &Niveau) -> Option<Fin> { while self.fin.is_none() && self.m.t < 32. { self.pas(n); self.m.evts.clear(); } self.fin }
}
/// but 1, cloche 2, peu d'objets 4
pub fn etoiles(n: &Niveau, e: &Essai, nb: usize) -> u8 { (e.fin == Some(Fin::Gagne)) as u8 | (e.cloche as u8) << 1 | ((nb <= n.peu) as u8) << 2 }
