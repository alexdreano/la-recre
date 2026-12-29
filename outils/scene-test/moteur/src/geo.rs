//! Vecteurs, repères et transformations, en 64 bits. Repère de tout le jeu : x à droite, y en haut, z vers la caméra.
use std::ops::{Add, AddAssign, Mul, Neg, Sub};

#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct V(pub f64, pub f64, pub f64);
pub const NUL: V = V(0., 0., 0.);
pub const HAUT: V = V(0., 1., 0.);
impl Add for V { type Output = V; fn add(self, b: V) -> V { V(self.0 + b.0, self.1 + b.1, self.2 + b.2) } }
impl Sub for V { type Output = V; fn sub(self, b: V) -> V { V(self.0 - b.0, self.1 - b.1, self.2 - b.2) } }
impl Mul<f64> for V { type Output = V; fn mul(self, k: f64) -> V { V(self.0 * k, self.1 * k, self.2 * k) } }
impl Neg for V { type Output = V; fn neg(self) -> V { self * -1. } }
impl AddAssign for V { fn add_assign(&mut self, b: V) { *self = *self + b; } }
impl From<[f64; 3]> for V { fn from(a: [f64; 3]) -> V { V(a[0], a[1], a[2]) } }
impl From<V> for [f64; 3] { fn from(a: V) -> [f64; 3] { [a.0, a.1, a.2] } }
impl V {
    pub fn dot(self, b: V) -> f64 { self.0 * b.0 + self.1 * b.1 + self.2 * b.2 }
    pub fn croix(self, b: V) -> V { V(self.1 * b.2 - self.2 * b.1, self.2 * b.0 - self.0 * b.2, self.0 * b.1 - self.1 * b.0) }
    pub fn long(self) -> f64 { self.dot(self).sqrt() }
    /// longueur 1 ; le vecteur nul devient l'axe des hauteurs
    pub fn unit(self) -> V { let l = self.long(); if l < 1e-12 { HAUT } else { self * (1. / l) } }
    pub fn vers(self, b: V, t: f64) -> V { self + (b - self) * t }
    pub fn fois(self, b: V) -> V { V(self.0 * b.0, self.1 * b.1, self.2 * b.2) }
    /// ce qui reste une fois retirée la part le long de `n` (unitaire)
    pub fn le_long(self, n: V) -> V { self - n * self.dot(n) }
    pub fn miroir(self) -> V { V(-self.0, self.1, self.2) }
    /// raccourci à `l` au plus
    pub fn au_plus(self, l: f64) -> V { let q = self.long(); if q > l { self * (l / q) } else { self } }
}
pub fn mel(a: f64, b: f64, t: f64) -> f64 { a + (b - a) * t }
pub fn borne(v: f64, a: f64, b: f64) -> f64 { a.max(b.min(v)) }
pub fn b01(v: f64) -> f64 { borne(v, 0., 1.) }
/// 0 avant a, 1 après b, sans angle ; accepte a > b
pub fn doux(a: f64, b: f64, v: f64) -> f64 { let t = b01((v - a) / (b - a)); t * t * (3. - 2. * t) }
/// part du chemin parcourue en dt par un mouvement qui s'amortit, `k` fois par seconde
pub fn amorti(dt: f64, k: f64) -> f64 { 1. - libm::exp(-dt * k) }

/// une orientation : trois colonnes unitaires
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Rot(pub V, pub V, pub V);
pub const DROIT: Rot = Rot(V(1., 0., 0.), V(0., 1., 0.), V(0., 0., 1.));
impl Mul<V> for Rot { type Output = V; fn mul(self, v: V) -> V { self.0 * v.0 + self.1 * v.1 + self.2 * v.2 } }
impl Mul for Rot { type Output = Rot; fn mul(self, b: Rot) -> Rot { Rot(self * b.0, self * b.1, self * b.2) } }
impl Rot {
    pub fn axe(u: V, a: f64) -> Rot { let (s, c) = (libm::sin(a), libm::cos(a)); let f = |e: V| e * c + u.croix(e) * s + u * (u.dot(e) * (1. - c)); Rot(f(DROIT.0), f(DROIT.1), f(DROIT.2)) }
    pub fn x(a: f64) -> Rot { Rot::axe(V(1., 0., 0.), a) }
    pub fn y(a: f64) -> Rot { Rot::axe(V(0., 1., 0.), a) }
    pub fn z(a: f64) -> Rot { Rot::axe(V(0., 0., 1.), a) }
    pub fn inv(self) -> Rot { Rot(V(self.0.0, self.1.0, self.2.0), V(self.0.1, self.1.1, self.2.1), V(self.0.2, self.1.2, self.2.2)) }
    /// y le long de `y`, x au plus près de `x`
    pub fn selon(y: V, x: V) -> Rot {
        let y = y.unit(); let q = x.le_long(y);
        let x = if q.long() > 1e-6 { q.unit() } else { V(1., 0., 0.).le_long(y).unit() }; Rot(x, y, x.croix(y))
    }
    /// z le long de `z`, y au plus près de `y`
    pub fn face(z: V, y: V) -> Rot { let z = z.unit(); let q = y.le_long(z); let y = if q.long() > 1e-6 { q.unit() } else { V(0., 0., -1.).le_long(z).unit() }; Rot(y.croix(z), y, z) }
    /// la rotation qui amène `a` sur `b` par le plus court chemin
    pub fn arc(a: V, b: V) -> Rot { let (a, b) = (a.unit(), b.unit()); let c = a.croix(b); let s = c.long(); if s < 1e-9 { return if a.dot(b) > 0. { DROIT } else { Rot::axe(a.le_long(HAUT).croix(HAUT).unit(), std::f64::consts::PI) }; } Rot::axe(c * (1. / s), libm::atan2(s, a.dot(b))) }
    /// entre deux orientations, sans détour
    pub fn vers(self, b: Rot, t: f64) -> Rot {
        let d = b * self.inv(); let v = V(d.1.2 - d.2.1, d.2.0 - d.0.2, d.0.1 - d.1.0); let s = v.long(); let c = d.0.0 + d.1.1 + d.2.2 - 1.;
        if s < 1e-9 { return if c > 0. { b } else { self }; } Rot::axe(v * (1. / s), libm::atan2(s, c) * t) * self
    }
    pub fn net(self) -> Rot { Rot::selon(self.1, self.0) }
}

/// une orientation et une place
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Rep { pub r: Rot, pub p: V }
pub const ICI: Rep = Rep { r: DROIT, p: NUL };
impl Mul<V> for Rep { type Output = V; fn mul(self, v: V) -> V { self.r * v + self.p } }
impl Mul for Rep { type Output = Rep; fn mul(self, b: Rep) -> Rep { Rep { r: self.r * b.r, p: self * b.p } } }
impl Rep {
    pub fn inv(self) -> Rep { let r = self.r.inv(); Rep { r, p: -(r * self.p) } }
    pub fn m4(self) -> [f32; 16] { let (a, b, c, p) = (self.r.0, self.r.1, self.r.2, self.p); [a.0, a.1, a.2, 0., b.0, b.1, b.2, 0., c.0, c.1, c.2, 0., p.0, p.1, p.2, 1.].map(|v| v as f32) }
}
/// le pli d'un membre à deux os (longueurs `l1`, `l2`) de `a` à `b`, du côté de `vers`. Trop loin : tendu ; `b` est alors ramené à portée
pub fn pli(a: V, b: V, l1: f64, l2: f64, vers: V) -> (V, V) {
    let d = b - a; let q = borne(d.long(), (l1 - l2).abs() + 1e-3, (l1 + l2) * 0.9995); let u = d.unit(); let b = a + u * q;
    let x = (l1 * l1 - l2 * l2 + q * q) / (2. * q); let h = (l1 * l1 - x * x).max(0.).sqrt(); let v = vers.le_long(u);
    let v = if v.long() > 1e-6 { v.unit() } else { V(0., 0., 1.).le_long(u).unit() }; (a + u * x + v * h, b)
}
