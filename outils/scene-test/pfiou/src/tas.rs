//! De quoi bâtir une clairière en route : le hasard répétable, les volumes regroupés en un seul objet (matière « nuit ») et les feuillages en cartes (matière « plante »).
use libm::{ceil, cos, floor, sin, sqrt}; use std::{collections::HashMap, f64::consts::PI, sync::{Arc, LazyLock, Mutex}}; use vivant::{volumes::{Courbe, Trace}, *};
pub type Rvb = [f64; 3];
/// une clairière se redessine toujours pareille
#[derive(Clone, Debug)] pub struct Alea(u64);
impl Alea {
    pub fn semer(n: u64) -> Alea { let mut a = Alea((n * 7919 + 17) % 2147483646 + 1); for _ in 0..3 { a.un(); } a }
    pub fn un(&mut self) -> f64 { self.0 = self.0 * 16807 % 2147483647; self.0 as f64 / 2147483647. }
    pub fn entre(&mut self, a: f64, b: f64) -> f64 { a + self.un() * (b - a) }
    pub fn choix<T: Copy>(&mut self, l: &[T]) -> T { l[(self.un() * l.len() as f64) as usize] }
}
/// les numéros de matière que lit « nuit »
pub mod mat { pub const PEINT: u8 = 0; pub const NUAGE: u8 = 1; pub const BOIS: u8 = 2; pub const PIERRE: u8 = 3; pub const EMAIL: u8 = 4; pub const TISSU: u8 = 5; pub const LUEUR: u8 = 7; pub const CRISTAL: u8 = 8; pub const NEIGE: u8 = 9; }

/// un volume de base et son encombrement
#[derive(Debug)] pub struct Moule { pub v: Volume, long: [f64; 3] }
impl Moule { pub fn nouveau(v: Volume) -> Moule { let (mut a, mut b) = ([f32::MAX; 3], [f32::MIN; 3]); for p in &v.p { for k in 0..3 { a[k] = a[k].min(p[k]); b[k] = b[k].max(p[k]); } } Moule { long: std::array::from_fn(|k| b[k] as f64 - a[k] as f64), v } } }
static MOULES: LazyLock<Mutex<HashMap<(u8, [u32; 4]), Arc<Moule>>>> = LazyLock::new(Default::default);
fn garde(k: u8, t: [f64; 4], f: impl FnOnce() -> Volume) -> Arc<Moule> { let cle = (k, t.map(|v| (v as f32).to_bits())); if let Some(m) = MOULES.lock().unwrap().get(&cle).cloned() { return m; } let m = Arc::new(Moule::nouveau(f())); MOULES.lock().unwrap().insert(cle, m.clone()); m }
fn monte(v: Volume, y: f64) -> Volume { v.deplacer(&composer(V(0., y, 0.), QUN, V(1., 1., 1.))) }
pub const QUN: [f64; 4] = [0., 0., 0., 1.];
pub fn boule(n: usize) -> Arc<Moule> { garde(0, [n as f64, 0., 0., 0.], || Volume::sphere(1., n, ceil(n as f64 * 0.7) as usize)) }
pub fn bloc(l: f64, h: f64, p: f64, r: f64) -> Arc<Moule> { garde(1, [l, h, p, r], || Volume::arrondie(l, h, p, 2, r.min(l / 2.05).min(h / 2.05).min(p / 2.05))) }
/// posé au sol : rayon du bas, rayon du haut
pub fn fut(bas: f64, haut: f64, h: f64, n: usize) -> Arc<Moule> { garde(2, [bas, haut, h, n as f64], || monte(Volume::cylindre(haut, bas, h, n, 1, false), h / 2.)) }
pub fn cone(r: f64, h: f64, n: usize) -> Arc<Moule> { fut(r, 0.001, h, n) }
pub fn tore(r: f64, e: f64, n: usize, m: usize) -> Arc<Moule> { garde(3, [r, e, n as f64, m as f64], || Volume::tore(r, e, m, n)) }
pub fn disque(r: f64, n: usize) -> Arc<Moule> { garde(4, [r, n as f64, 0., 0.], || Volume::disque(r, n, 0.).deplacer(&composer(V(0., 0., 0.), euler(V(-PI / 2., 0., 0.), *b"XYZ"), V(1., 1., 1.)))) }
pub fn tour(cle: u8, p: &[[f64; 2]], n: usize) -> Arc<Moule> { garde(5, [cle as f64, n as f64, 0., 0.], || Volume::tour(p, n)) }
/// un cristal à six pans, taillé net
pub fn taille6() -> Arc<Moule> { garde(6, [0.; 4], || { let mut v = Volume::tour(&[[0.001, 0.], [1., 0.02], [0.92, 0.72], [0.001, 1.]], 6).facettes(); for k in (0..v.p.len()).step_by(3) { let p: [V; 3] = std::array::from_fn(|i| { let p = v.p[k + i]; V(p[0] as f64, p[1] as f64, p[2] as f64) }); let n = (p[2] - p[1]).croix(p[0] - p[1]).unit(); v.n[k..k + 3].fill([n.0 as f32, n.1 as f32, n.2 as f32]); } v }) }
pub fn branche5() -> Arc<Moule> { garde(7, [0.; 4], || { let mut t = Trace::nouveau(8); for i in 0..=10 { let a = PI / 2. + i as f64 * PI / 5.; let r = if i % 2 == 1 { 0.52 } else { 1. }; t = t.va(cos(a) * r, sin(a) * r); } Volume::plaque(&t, 0.42, 0.16, 2) }) }

/// comment poser un volume : rotations dans l'ordre YXZ
#[derive(Clone, Copy, Debug)] pub struct Pose { pub rx: f64, pub ry: f64, pub rz: f64, pub s: [f64; 3], pub tw: f64, /// le fil du bois suit la hauteur, ou la longueur ; `None` : le plus grand côté
    pub fil: Option<char> }
pub const POSE: Pose = Pose { rx: 0., ry: 0., rz: 0., s: [1.; 3], tw: 0., fil: None };
pub fn grand(s: f64) -> Pose { Pose { s: [s; 3], ..POSE } } pub fn etire(s: [f64; 3]) -> Pose { Pose { s, ..POSE } }

/// beaucoup de petits volumes, un seul objet à dessiner
#[derive(Clone, Debug, Default)] pub struct Tas { pub p: Vec<f32>, pub n: Vec<f32>, pub c: Vec<f32>, pub t: Vec<f32>, pub i: Vec<u32> }
impl Tas {
    pub fn vider(&mut self) { self.p.clear(); self.n.clear(); self.c.clear(); self.t.clear(); self.i.clear(); }
    pub fn met(&mut self, g: &Moule, m: u8, c: &str, x: f64, y: f64, z: f64, o: Pose) { self.peint(g, m, c, x, y, z, o, |_, _, _| {}); }
    /// `f(couleur, place dans le volume, place dans le monde)` retouche chaque point
    pub fn peint(&mut self, g: &Moule, m: u8, c: &str, x: f64, y: f64, z: f64, o: Pose, f: impl Fn(&mut Rvb, V, V)) {
        let c = teinte(c); let ma = composer(V(x, y, z), euler(V(o.rx, o.ry, o.rz), *b"YXZ"), o.s.into()); let iv = inverse(&ma); let b = (self.p.len() / 3) as u32; let l: [f64; 3] = std::array::from_fn(|k| g.long[k] * o.s[k]);
        for (p, n) in g.v.p.iter().zip(&g.v.n) {
            let (p, n) = (p.map(|v| v as f64), n.map(|v| v as f64)); let a = n.map(f64::abs); let (i, j) = if a[2] >= a[0] && a[2] >= a[1] { (0, 1) } else if a[1] >= a[0] { (0, 2) } else { (2, 1) }; let (mut u, mut v) = (p[i] * o.s[i], p[j] * o.s[j]); if m == mat::BOIS && match o.fil { Some(q) => q == 'y' && l[i] < l[j], None => l[j] > l[i] } { std::mem::swap(&mut u, &mut v); }
            let w = point(&ma, p.into()); let no = V(iv[0] * n[0] + iv[1] * n[1] + iv[2] * n[2], iv[4] * n[0] + iv[5] * n[1] + iv[6] * n[2], iv[8] * n[0] + iv[9] * n[1] + iv[10] * n[2]).unit(); let mut q = c; f(&mut q, p.into(), w);
            self.p.extend([w.0 as f32, w.1 as f32, w.2 as f32]); self.n.extend([no.0 as f32, no.1 as f32, no.2 as f32]); self.c.extend(q.map(|v| v as f32)); self.t.extend([(u + o.tw * 3.7) as f32, (v + o.tw * 1.3) as f32, m as f32, o.tw as f32]);
        } self.i.extend(g.v.i.iter().map(|i| i + b));
    }
    /// un tube qui s'affine, évasé au pied
    pub fn tronc(&mut self, pts: &[[f64; 3]], r0: f64, r1: f64, col: &str, n: usize, k: usize, m: u8) {
        let q: Vec<V> = pts.iter().map(|p| (*p).into()).collect(); let mut g = Volume::fil(&q, 1., n, k); let cr = Courbe::nouvelle(&q);
        for i in 0..=n { let u = i as f64 / n as f64; let c = cr.a(u); let r = mel(r0, r1, libm::pow(u, 0.7)) * (1. + 0.5 * libm::exp(-u * 9.)); for j in 0..=k { let p = &mut g.p[i * (k + 1) + j]; let e = r * (1. + 0.1 * sin(j as f64 * 2.6 + i as f64)); let v = V(p[0] as f64, p[1] as f64, p[2] as f64); let v = c + (v - c) * e; *p = [v.0 as f32, v.1 as f32, v.2 as f32]; } }
        let y0 = pts[0][1]; self.peint(&Moule::nouveau(g), m, col, 0., 0., 0., Pose { fil: Some('x'), ..POSE }, |q, _, w| *q = fois(*q, 0.8 + 0.3 * b01((w.1 - y0) / 1.2)));
    }
    pub fn etoile(&mut self, x: f64, y: f64, z: f64, s: f64, col: &str) { self.met(&branche5(), mat::LUEUR, col, x, y, z, grand(s)); }
    /// réécrit la forme d'un objet « nuit » ; vide, elle garde un triangle nul
    pub fn verser(&self, f: &mut Forme) {
        for (n, pas, v) in [("position", 3, &self.p), ("normal", 3, &self.n), ("color", 3, &self.c), ("mt", 4, &self.t)] { let a = f.attributs.entry(n.into()).or_insert(Attribut { pas, ex: false, v: vec![] }); a.v.clear(); a.v.extend_from_slice(v); if a.v.is_empty() { a.v.resize(pas * 3, 0.); } }
        f.indices.clear(); f.indices.extend(&self.i); if f.indices.is_empty() { f.indices.extend([0, 0, 0]); } f.tire = (0, None); f.mesurer(); f.changer();
    }
    pub fn forme(&self) -> Forme { let mut f = Forme::default(); self.verser(&mut f); f }
}

/// les dessins de la planche du moteur
pub mod dessin { pub const FEUILLE: u8 = 1; pub const AIGUILLE: u8 = 6; pub const PLEIN: u8 = 13; pub const MARGUERITE: u8 = 4; pub const HERBE: u8 = 8; }
/// des feuillages : une place, une taille et une couleur par carte, que la carte graphique tourne vers l'œil
#[derive(Clone, Debug)] pub struct Feuilles { pub o: Vec<u8>, vent: De }
impl Default for Feuilles { fn default() -> Self { Feuilles { o: vec![], vent: De::nouveau(20261231) } } }
impl Feuilles {
    /// `sorte` : 0 face à l'œil, 1 plantée droite, 2 à plat
    pub fn carte(&mut self, p: V, d: V, col: Rvb, dessin: u8, t: f64, souple: f64, sorte: u8) {
        for v in [p.0, p.1, p.2, t] { self.o.extend((v as f32).to_le_bytes()); } self.o.extend([d.0 * 127., d.1 * 127., d.2 * 127., (souple * 2.8).min(1.) * 127.].map(|v| v as i8 as u8)); self.o.extend(col.map(|v| (sqrt(v.clamp(0., 2.) / 2.) * 255. + 0.5) as u8)); self.o.extend([0, dessin, (self.vent.entre(0., 256.)) as u8, sorte, 0]);
    }
    /// des boules [x, y, z, rayon] couvertes de `n` cartes en tout, du foncé en bas au clair en haut
    pub fn boules(&mut self, r: &mut Alea, l: &[[f64; 4]], n: f64, taille: f64, [bas, haut]: [&str; 2], cas: u8, souple: f64) {
        let (a, b) = (teinte(bas), teinte(haut)); let tot: f64 = l.iter().map(|q| q[3] * q[3]).sum();
        for q in l { for _ in 0..(floor(n * q[3] * q[3] / tot + 0.5) as usize).max(3) { let h = r.entre(-0.85, 1.); let t = r.entre(0., 2. * PI); let e = sqrt(1. - h * h); let k = q[3] * r.entre(0.72, 1.05); let d = V(cos(t) * e, h, sin(t) * e); let p = V(q[0] + d.0 * k, q[1] + d.1 * k * 0.88, q[2] + d.2 * k); for _ in 0..4 { r.un(); } let c = melc(a, b, b01(0.44 + d.1 * 0.44 + r.entre(-0.24, 0.24))); let t = taille * r.entre(0.75, 1.25); self.carte(p, V(d.0, d.1 * 0.8 + 0.3, d.2).unit(), c, cas, t * 0.54, souple, 0); } }
    }
    /// un brin planté au sol
    pub fn brin(&mut self, r: &mut Alea, p: V, col: Rvb, cas: u8, l: f64, h: f64, souple: f64) { r.un(); self.carte(V(p.0, p.1 + h * 0.5 - 0.01, p.2), V(0., 1., 0.), col, cas, l.max(h) * 0.54, souple, 1); }
    pub fn plat(&mut self, r: &mut Alea, p: V, col: Rvb, cas: u8, l: f64, souple: f64) { r.un(); r.un(); self.carte(p, V(0., 1., 0.), col, cas, l * 0.54, souple, 2); }
}
