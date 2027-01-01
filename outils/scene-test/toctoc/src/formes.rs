//! Les volumes de l'île : les formes simples du socle, gardées une fois faites, et les tas où l'on verse des centaines de petits volumes pour n'en dessiner qu'un.
use libm::{atan2, cos, exp, pow, sin}; use std::{cell::{Cell, RefCell}, collections::HashMap, rc::Rc}; use vivant::{volumes::{Courbe, Trace}, *};
pub const PI: f64 = std::f64::consts::PI; pub type C3 = [f64; 3];
/// une couleur, donnée par ses chiffres (« #fff », « #ffcc00 ») ou déjà en lumière
pub trait Teint { fn t(self) -> C3; } impl Teint for C3 { fn t(self) -> C3 { self } } impl Teint for &str { fn t(self) -> C3 { c(self) } }
pub fn c(s: &str) -> C3 { let h = s.trim_start_matches('#').as_bytes(); let v = |k: usize| { let d = |b: u8| (b as char).to_digit(16).unwrap_or(0); let n = if h.len() == 3 { d(h[k]) * 17 } else { d(h[k * 2]) * 16 + d(h[k * 2 + 1]) }; LUM.with(|l| l[n as usize]) }; [v(0), v(1), v(2)] }
thread_local! { static LUM: [f64; 256] = std::array::from_fn(|i| { let v = i as f64 / 255.; if v < 0.04045 { v * 0.0773993808 } else { pow(v * 0.9478672986 + 0.0521327014, 2.4) } }); static GRAINE: Cell<u64> = const { Cell::new(1) }; static GARDE: RefCell<HashMap<(u8, [u64; 6]), Rc<Geo>>> = RefCell::new(HashMap::new()); }
/* ── Le hasard répétable : une case se redessine toujours pareille ── */
pub fn semer(n: usize) { GRAINE.set((n as u64 * 7919 + 17) % 2147483646 + 1); for _ in 0..3 { alea(); } }
pub fn alea() -> f64 { let g = GRAINE.get() * 16807 % 2147483647; GRAINE.set(g); g as f64 / 2147483647. }
pub fn rnd(a: f64, b: f64) -> f64 { a + alea() * (b - a) }
pub fn choix<T: Copy>(l: &[T]) -> T { l[(alea() * l.len() as f64) as usize] }
pub fn melo(a: f64, b: f64, t: f64) -> f64 { a + (b - a) * t }
pub fn douce(a: f64, b: f64, v: f64) -> f64 { let v = b01((v - a) / (b - a)); v * v * (3. - 2. * v) }
pub fn arrondi(v: f64) -> f64 { (v + 0.5).floor() }

/* ── Une forme : points, normales, triangles ── */
#[derive(Default, Clone)] pub struct Geo { pub p: Vec<f32>, pub n: Vec<f32>, pub ix: Vec<u32>, pub bb: [f64; 3] }
impl Geo {
    fn boite(&mut self) { for k in 0..3 { let (mut a, mut b) = (f32::MAX, f32::MIN); for v in self.p.iter().skip(k).step_by(3) { a = a.min(*v); b = b.max(*v); } self.bb[k] = b as f64 - a as f64; } }
    fn bouger(mut self, d: V) -> Geo { for q in self.p.chunks_exact_mut(3) { q[0] = (q[0] as f64 + d.0) as f32; q[1] = (q[1] as f64 + d.1) as f32; q[2] = (q[2] as f64 + d.2) as f32; } self }
    /// un quart de tour vers l'arrière : le plan debout se couche
    fn coucher(mut self) -> Geo { for l in [&mut self.p, &mut self.n] { for q in l.chunks_exact_mut(3) { (q[1], q[2]) = (q[2], -q[1]); } } self }
    /// les sommets pareils n'en font plus qu'un
    fn souder(self) -> Geo { let mut vus: HashMap<[u32; 6], u32> = HashMap::new(); let mut g = Geo::default(); for i in self.ix.iter().map(|i| *i as usize * 3) { let (p, n) = (&self.p[i..i + 3], &self.n[i..i + 3]); let k = [p[0], p[1], p[2], n[0], n[1], n[2]].map(|v| (v + 0.).to_bits()); let s = vus.len() as u32; let j = *vus.entry(k).or_insert_with(|| { g.p.extend(p); g.n.extend(n); s }); g.ix.push(j); } g }
}
impl From<Volume> for Geo { fn from(v: Volume) -> Geo { Geo { p: v.p.into_flattened(), n: v.n.into_flattened(), ix: v.i, bb: [0.; 3] } } }
fn garde(g: u8, k: &[f64], f: impl FnOnce() -> Geo) -> Rc<Geo> { let mut q = [0u64; 6]; for (a, b) in q.iter_mut().zip(k) { *a = b.to_bits(); } let cle = (g, q); if let Some(g) = GARDE.with(|m| m.borrow().get(&cle).cloned()) { return g; } let mut g = f(); g.boite(); let g = Rc::new(g); GARDE.with(|m| m.borrow_mut().insert(cle, g.clone())); g }
pub fn boule(n: usize) -> Rc<Geo> { garde(0, &[n as f64], || Volume::sphere(1., n, (n as f64 * 0.7).ceil() as usize).into()) }
/// un pavé aux bords arrondis
pub fn bloc(l: f64, h: f64, p: f64, r: f64) -> Rc<Geo> { let m = |v: f64| arrondi(v * 1000.); garde(1, &[m(l), m(h), m(p), r], || Volume::arrondie(l, h, p, 2, r.min(l / 2.05).min(h / 2.05).min(p / 2.05)).into()) }
/// un tronc de cône posé sur sa base : rayon du bas, du haut, hauteur, facettes
pub fn fut(r0: f64, r1: f64, h: f64, n: usize) -> Rc<Geo> { garde(2, &[r0, r1, h, n as f64], || Geo::from(Volume::cylindre(r1, r0, h, n, 1, false)).bouger(V(0., h / 2., 0.))) }
pub fn cone(r: f64, h: f64, n: usize) -> Rc<Geo> { fut(r, 0.001, h, n) }
pub fn tore(r: f64, t: f64, n: usize, m: usize) -> Rc<Geo> { garde(3, &[r, t, n as f64, m as f64], || Volume::tore(r, t, m, n).into()) }
pub fn disque(r: f64, n: usize) -> Rc<Geo> { garde(4, &[r, n as f64], || Geo::from(Volume::disque(r, n, 0.)).coucher()) }
pub fn anneaux(r: f64, n: usize, k: usize) -> Rc<Geo> { garde(5, &[r, n as f64, k as f64], || Geo::from(Volume::couronne(0.001, r, n, k)).coucher()) }
/// une silhouette [rayon, hauteur] qui fait un tour
pub fn revolution(p: &[[f64; 2]], n: usize) -> Geo { Volume::tour(p, n).into() }
/// la même, gardée sous un numéro propre à la silhouette
pub fn tour(cle: u32, p: &[[f64; 2]], n: usize) -> Rc<Geo> { garde(6, &[cle as f64, n as f64], || revolution(p, n)) }
pub fn capsule(r: f64, l: f64, k: usize, n: usize) -> Rc<Geo> { garde(7, &[r, l, k as f64, n as f64], || Volume::capsule(r, l, k, n).into()) }
fn unit0(v: V) -> V { let l = v.long(); if l > 0. { v * (1. / l) } else { v } }
fn points(p: &[[f64; 3]]) -> Vec<V> { p.iter().map(|a| V::from(*a)).collect() }
pub fn fil(p: &[[f64; 3]], r: f64, n: usize, m: usize) -> Geo { let mut g = Geo::from(Volume::fil(&points(p), r, n, m)); g.boite(); g }
/// une plaque découpée, aux bords adoucis ; `cle` : numéro propre au contour
pub fn plaque(cle: u32, h: f64, bi: f64, seg: usize, forme: impl FnOnce(Trace) -> Trace) -> Rc<Geo> { garde(8, &[cle as f64], || Geo::from(Volume::plaque(&forme(Trace::nouveau(seg)), h, bi, 2)).souder()) }

/* ── Les matières de l'île : un seul programme, le numéro est porté par les points ── */
pub mod mt { pub const PEINT: u8 = 0; pub const CREPI: u8 = 1; pub const TUILE: u8 = 2; pub const BOIS: u8 = 3; pub const PIERRE: u8 = 4; pub const ROCHE: u8 = 5; pub const EMAIL: u8 = 6; pub const VITRE: u8 = 7; pub const TISSU: u8 = 8; pub const SOL: u8 = 9; pub const PAVE: u8 = 10; pub const LUEUR: u8 = 11; pub const SILLON: u8 = 12; }
pub mod cas { pub const FEUILLE: u8 = 0; pub const FLEUR: u8 = 1; pub const PALME: u8 = 2; pub const AIGUILLE: u8 = 3; pub const PLEIN: u8 = 4; pub const MARGUERITE: u8 = 5; pub const HERBE: u8 = 6; pub const ERABLE: u8 = 7; }
/// comment on pose un volume
#[derive(Clone, Copy)] pub struct O { pub rx: f64, pub ry: f64, pub rz: f64, pub s: V, pub uv: f64, /// numéro propre au volume ; sinon celui du tas
    pub tw: Option<f64>, /// sens du fil du bois : 0 le plus long, 1 couché, 2 debout
    pub long: u8, pub souple: f64 }
pub const D: O = O { rx: 0., ry: 0., rz: 0., s: V(1., 1., 1.), uv: 1., tw: None, long: 0, souple: 0.05 };
pub fn e(k: f64) -> V { V(k, k, k) }
pub fn tw(t: f64) -> Option<f64> { Some(t) }
fn normale(m: &M) -> [V; 3] { let (a, b, c) = (V(m[0], m[1], m[2]), V(m[4], m[5], m[6]), V(m[8], m[9], m[10])); let d = a.dot(b.croix(c)); let k = if d == 0. { 0. } else { 1. / d }; [b.croix(c) * k, c.croix(a) * k, a.croix(b) * k] }
fn lieu3(m: &M, v: V) -> V { V(m[0] * v.0 + m[4] * v.1 + m[8] * v.2 + m[12], m[1] * v.0 + m[5] * v.1 + m[9] * v.2 + m[13], m[2] * v.0 + m[6] * v.1 + m[10] * v.2 + m[14]) }
/// retouche d'un point : sa couleur, sa place dans la forme, sa place une fois posé
pub type Retouche<'a> = &'a mut dyn FnMut(&mut C3, V, V);
#[derive(Default, Clone)] pub struct Tas { pub p: Vec<f64>, pub n: Vec<f64>, pub c: Vec<f32>, pub t: Vec<f32>, pub ix: Vec<u32>, /// repère courant
    pub d: Option<M>, /// numéro propre à l'objet
    pub ph: f64 }
impl Tas {
    #[allow(clippy::too_many_arguments)] pub fn met(&mut self, g: &Geo, m: u8, col: impl Teint, x: f64, y: f64, z: f64, o: O) { self.pose(g, m, col.t(), V(x, y, z), o, None); }
    #[allow(clippy::too_many_arguments)] pub fn met_fn(&mut self, g: &Geo, m: u8, col: impl Teint, x: f64, y: f64, z: f64, o: O, f: impl FnMut(&mut C3, V, V)) { let mut f = f; self.pose(g, m, col.t(), V(x, y, z), o, Some(&mut f)); }
    fn pose(&mut self, g: &Geo, m: u8, col: C3, p: V, o: O, mut f: Option<Retouche>) {
        let mut ma = composer(p, euler(V(o.rx, o.ry, o.rz), *b"YXZ"), o.s); if let Some(d) = &self.d { ma = mul(d, &ma); } let nm = normale(&ma); let tw = o.tw.unwrap_or(self.ph); let base = (self.p.len() / 3) as u32; let s = o.s * o.uv; let l = [g.bb[0] * s.0, g.bb[1] * s.1, g.bb[2] * s.2];
        for (q, n) in g.p.chunks_exact(3).zip(g.n.chunks_exact(3)) {
            let (a, b, e) = (q[0] as f64, q[1] as f64, q[2] as f64); let v = lieu3(&ma, V(a, b, e)); let n = V(n[0] as f64, n[1] as f64, n[2] as f64); let (ax, ay, az) = (n.0.abs(), n.1.abs(), n.2.abs()); let (mut u, mut w, lu, lv) = if az >= ax && az >= ay { (a * s.0, b * s.1, l[0], l[1]) } else if ay >= ax { (a * s.0, e * s.2, l[0], l[2]) } else { (e * s.2, b * s.1, l[2], l[1]) }; if m == mt::BOIS && (if o.long > 0 { o.long == 2 && lu < lv } else { lv > lu }) { std::mem::swap(&mut u, &mut w); }
            let r = unit0(nm[0] * n.0 + nm[1] * n.1 + nm[2] * n.2); self.p.extend([v.0, v.1, v.2]); self.n.extend([r.0, r.1, r.2]); let mut k = col; if let Some(f) = f.as_mut() { f(&mut k, V(a, b, e), v); } self.c.extend(k.map(|v| v as f32)); self.t.extend([(u + tw * 3.7) as f32, (w + tw * 1.3) as f32, m as f32, tw as f32]);
        }
        let inv = V(ma[0], ma[1], ma[2]).dot(V(ma[4], ma[5], ma[6]).croix(V(ma[8], ma[9], ma[10]))) < 0.; for t in g.ix.chunks_exact(3) { let (a, b, c) = (t[0] + base, t[1] + base, t[2] + base); self.ix.extend(if inv { [a, c, b] } else { [a, b, c] }); }
    }
    /// un point seul : place, normale, couleur, dessin, matière, numéro
    #[allow(clippy::too_many_arguments)] pub fn point(&mut self, p: V, n: V, c: C3, u: f64, v: f64, m: u8, w: f64) -> u32 { self.p.extend([p.0, p.1, p.2]); self.n.extend([n.0, n.1, n.2]); self.c.extend(c.map(|v| v as f32)); self.t.extend([u as f32, v as f32, m as f32, w as f32]); (self.p.len() / 3 - 1) as u32 }
}
/* ── Feuillages, herbes et fleurs : petites cartes découpées ── */
#[derive(Clone)] pub struct Feuilles { pub p: Vec<f64>, pub n: Vec<f64>, pub c: Vec<f32>, pub u: Vec<f32>, pub s: Vec<f32>, pub ix: Vec<u32>, /// où l'on pose la prochaine carte
    pub ou: V, pub q: Q, /// le repère d'un mur : sa place, sa rotation
    pub mur: Option<(M, Q)> }
impl Default for Feuilles { fn default() -> Self { Feuilles { p: vec![], n: vec![], c: vec![], u: vec![], s: vec![], ix: vec![], ou: V(0., 0., 0.), q: [0., 0., 0., 1.], mur: None } } }
const DROIT: Q = [0., 0., 0., 1.];
impl Feuilles {
    pub fn carte(&mut self, d: V, col: C3, cas: u8, l: f64, h: f64, souple: [f64; 2]) { let q = (self.p.len() / 3) as u32; let m = composer(self.ou, self.q, V(1., 1., 1.)); for (a, b) in [(-0.5, -0.5), (0.5, -0.5), (0.5, 0.5), (-0.5, 0.5)] { let v = lieu3(&m, V(a * l, b * h, 0.)); self.p.extend([v.0, v.1, v.2]); self.n.extend([d.0, d.1, d.2]); self.u.extend([((cas as f64 + 0.02 + (a + 0.5) * 0.96) / 8.) as f32, (0.01 + (b + 0.5) * 0.98) as f32]); self.c.extend(col.map(|v| v as f32)); self.s.push(souple[(b > 0.) as usize] as f32); } self.ix.extend([q, q + 1, q + 2, q, q + 2, q + 3]); }
    pub fn tourner(&mut self, axe: V, a: f64) { self.q = qmul(self.q, qaxe(axe, a)); }
    fn place(&self, v: V) -> V { self.mur.map_or(v, |(m, _)| lieu3(&m, v)) }
    /// des boules de feuillage [x, y, z, rayon], n cartes en tout, du foncé en bas au clair en haut
    pub fn boules(&mut self, l: &[[f64; 4]], n: f64, taille: f64, [bas, haut]: [&str; 2], cas: u8, souple: f64) {
        let (a, b) = (c(bas), c(haut)); let tot = l.iter().fold(0., |s, q| s + q[3] * q[3]); for &[x, y, z, r] in l { let o = self.place(V(x, y, z)); for _ in 0..arrondi(n * r * r / tot).max(3.) as usize { let h = rnd(-0.85, 1.); let t = rnd(0., 2. * PI); let l = (1. - h * h).sqrt(); let k = r * rnd(0.72, 1.05); let mut d = V(cos(t) * l, h, sin(t) * l); let p = V(o.0 + d.0 * k, o.1 + d.1 * k * 0.88, o.2 + d.2 * k); self.ou = p; let but = V(p.0 + d.0 + rnd(-0.8, 0.8), p.1 + d.1 + rnd(-0.8, 0.8), p.2 + d.2 + rnd(-0.8, 0.8)); self.q = regarder(but, p, V(0., 1., 0.)); self.tourner(V(0., 0., 1.), rnd(0., 6.)); let col = melc(a, b, b01(0.44 + d.1 * 0.44 + rnd(-0.24, 0.24))); let e = taille * rnd(0.75, 1.25); d.1 = d.1 * 0.8 + 0.3; self.carte(d.unit(), col, cas, e, e, [souple; 2]); } }
    }
    /// un brin planté au sol, tourné au hasard
    #[allow(clippy::too_many_arguments)] pub fn brin(&mut self, x: f64, y: f64, z: f64, col: impl Teint, cas: u8, l: f64, h: f64, souple: f64, inc: f64) { let p = self.place(V(x, y, z)); let r = rnd(0., 6.3); self.ou = V(p.0, p.1 + h * 0.5 * cos(inc) - 0.01, p.2); self.q = euler(V(-inc, r, 0.), *b"YXZ"); self.carte(V(0., 1., 0.), col.t(), cas, l, h, [0., souple]); self.q = DROIT; }
    #[allow(clippy::too_many_arguments)] pub fn plat(&mut self, x: f64, y: f64, z: f64, col: impl Teint, cas: u8, l: f64, souple: f64, inc: f64) { self.ou = self.place(V(x, y, z)); let a = -PI / 2. + rnd(-inc, inc); self.q = euler(V(a, 0., rnd(0., 6.)), *b"YXZ"); self.carte(V(0., 1., 0.), col.t(), cas, l, l, [souple; 2]); self.q = DROIT; }
    /// une feuille contre le mur
    pub fn colle(&mut self, x: f64, y: f64, z: f64, col: C3, t: f64) { let q = self.mur.map_or(DROIT, |m| m.1); self.ou = self.place(V(x, y, z + rnd(0., 0.04))); self.q = q; self.tourner(V(1., 0., 0.), rnd(-0.5, 0.2)); self.tourner(V(0., 1., 0.), rnd(-0.4, 0.4)); self.tourner(V(0., 0., 1.), rnd(0., 6.)); self.carte(qtourne(q, V(0., 0.4, 0.9)), col, cas::FEUILLE, t, t, [0.008; 2]); self.q = DROIT; }
    /// un volume ajouté au feuillage : il bougera avec le vent
    pub fn met(&mut self, g: &Geo, col: impl Teint, x: f64, y: f64, z: f64, o: O) { self.met_fn(g, col, x, y, z, o, |_, _| {}); }
    #[allow(clippy::too_many_arguments)] pub fn met_fn(&mut self, g: &Geo, col: impl Teint, x: f64, y: f64, z: f64, o: O, mut f: impl FnMut(&mut C3, V)) { let m = composer(V(x, y, z), euler(V(o.rx, o.ry, o.rz), *b"YXZ"), o.s); let nm = normale(&m); let b = (self.p.len() / 3) as u32; let col = col.t(); for (q, n) in g.p.chunks_exact(3).zip(g.n.chunks_exact(3)) { let q = V(q[0] as f64, q[1] as f64, q[2] as f64); let mut k = col; f(&mut k, q); let v = lieu3(&m, q); let r = unit0(nm[0] * n[0] as f64 + nm[1] * n[1] as f64 + nm[2] * n[2] as f64); self.p.extend([v.0, v.1, v.2]); self.n.extend([r.0, r.1, r.2]); self.c.extend(k.map(|v| v as f32)); self.u.extend([4.5 / 8., 0.5]); self.s.push(o.souple as f32); } self.ix.extend(g.ix.iter().map(|i| i + b)); }
}
/// tronc et branches : une suite de tubes qui s'affinent
#[allow(clippy::too_many_arguments)] pub fn tronc(t: &mut Tas, p: &[[f64; 3]], r0: f64, r1: f64, col: C3, n: usize, k: usize) { let cr = Courbe::nouvelle(&points(p)); let mut g = Geo::from(Volume::fil(&points(p), 1., n, k)); for i in 0..=n { let u = i as f64 / n as f64; let c = cr.a(u); let r = melo(r0, r1, pow(u, 0.7)) * (1. + 0.5 * exp(-(i as f64) / n as f64 * 9.)); for j in 0..=k { let q = (i * (k + 1) + j) * 3; let v = V(g.p[q] as f64, g.p[q + 1] as f64, g.p[q + 2] as f64); let v = (v - c) * (r * (1. + 0.1 * sin(j as f64 * 2.6 + i as f64))) + c; g.p[q..q + 3].copy_from_slice(&[v.0 as f32, v.1 as f32, v.2 as f32]); } } g.boite(); let y0 = p[0][1]; t.met_fn(&g, mt::BOIS, col, 0., 0., 0., O { long: 1, ..D }, |q, _, w| *q = fois(*q, 0.8 + 0.3 * b01((w.1 - y0) / 1.2))); }
/// l'angle d'un point autour de l'axe, compté en tranches : pour les toiles rayées
pub fn tranche(x: f64, z: f64, n: f64) -> i64 { ((atan2(z, x) / (2. * PI) + 1.) * n + 0.001).floor() as i64 }
pub fn tourne_y(a: f64, p: V) -> M { let (c, s) = (cos(a), sin(a)); [c, 0., -s, 0., 0., 1., 0., 0., s, 0., c, 0., p.0, p.1, p.2, 1.] }
#[cfg(test)] mod essais { use super::*;
    /// chaque forme : autant de triangles qu'attendu, des normales unitaires, tournées du côté que dit le triangle
    #[test] fn les_formes_sont_saines() { let f = |s: Trace| s.va(-0.2, 0.).va(-0.2, 0.5).arc(0., 0.5, 0.2, PI, 0.).va(0.2, 0.).va(-0.2, 0.); for (nom, g, n) in [("boule", boule(12), 192), ("bloc", bloc(1., 0.5, 0.3, 0.05), 300), ("fut", fut(0.3, 0.2, 1., 12), 48), ("tore", tore(1., 0.2, 20, 8), 320), ("disque", disque(1., 16), 16), ("anneaux", anneaux(1., 30, 12), 720), ("capsule", capsule(0.3, 0.6, 5, 12), 504), ("plaque", plaque(999, 0.1, 0.02, 8, f), 0), ("fil", Rc::new(fil(&[[0., 0., 0.], [0.2, 1., 0.], [1., 1.2, 0.4]], 0.05, 12, 6)), 144)] {
        assert_eq!(g.p.len(), g.n.len()); if n > 0 { assert_eq!(g.ix.len() / 3, n, "{nom}"); } let v = |l: &[f32], i: u32| { let i = i as usize * 3; V(l[i] as f64, l[i + 1] as f64, l[i + 2] as f64) }; for t in g.ix.chunks_exact(3) { let (a, b, c) = (v(&g.p, t[0]), v(&g.p, t[1]), v(&g.p, t[2])); let f = (b - a).croix(c - a); if f.long() < 1e-7 { continue; } let m = v(&g.n, t[0]) + v(&g.n, t[1]) + v(&g.n, t[2]); assert!(f.dot(m) > 0., "{nom} : triangle retourné"); } } }
}
