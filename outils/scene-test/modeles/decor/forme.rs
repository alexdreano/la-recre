//! De quoi bâtir : pavés arrondis, pièces tournées, tubes, nappes, rassemblés dans une `Pile` de triangles colorés.
use crate::geo::*;
pub type C3 = [f64; 3];
/// matières d'un point, lues par `commun/lieu.wgsl` dans un lieu à plusieurs heures
pub const UNI: u8 = 0; pub const PLANCHES: u8 = 1; pub const PIECE: u8 = 2; pub const MOSAIQUE: u8 = 3; pub const METAL: u8 = 4; /// herbe rase et terre
pub const TERRE: u8 = 5; /// toits de tuiles, damier, papier peint, faïence, crépi, tissu, pavés de rue
pub const TUILE: u8 = 6; pub const DAMIER: u8 = 7; pub const PAPIER: u8 = 8; pub const FAIENCE: u8 = 9; pub const CREPI: u8 = 10; pub const TISSU: u8 = 11; pub const PAVES: u8 = 12; /// roche en strates, tissu rayé, tissu à étoiles, vitre allumée la nuit, dos de livre (uv : son numéro, sa hauteur de 0 à 1), papier peint uni
pub const ROCHE: u8 = 13; pub const RAYURE: u8 = 14; pub const ETOILES: u8 = 15; pub const VITRE: u8 = 16; pub const LIVRE: u8 = 17; pub const VOLET: u8 = 18; /// métal doré d'intérieur, qui brille même loin des fenêtres
pub const DORE: u8 = 19;
/// un point : place, normale, couleur propre, brillance (0 mat, 1 poli), lueur propre
#[derive(Clone, Copy)] pub struct Pt { pub p: V, pub n: V, pub c: C3, pub poli: f64, pub lueur: f64, /// place dans la matière, en mètres (planches, mosaïque), et laquelle : `UNI`, `PLANCHES`…
    pub uv: [f64; 2], pub genre: u8 }
#[derive(Clone, Default)] pub struct Pile { pub pts: Vec<Pt>, pub tri: Vec<[u32; 3]> }
/// un hasard rejouable
pub struct De(u64);
impl De { pub fn nouveau(g: u64) -> De { De(g.wrapping_mul(0x9e3779b97f4a7c15) ^ 0x1234_5678_9abc_def1) } pub fn un(&mut self) -> f64 { self.0 ^= self.0 << 13; self.0 ^= self.0 >> 7; self.0 ^= self.0 << 17; (self.0 >> 11) as f64 / (1u64 << 53) as f64 } pub fn entre(&mut self, a: f64, b: f64) -> f64 { a + (b - a) * self.un() } pub fn dans<T: Copy>(&mut self, l: &[T]) -> T { l[((self.un() * l.len() as f64) as usize).min(l.len() - 1)] }
    pub fn sphere(&mut self) -> V { let z = self.entre(-1., 1.); let a = self.entre(0., std::f64::consts::TAU); let r = (1. - z * z).sqrt(); V(r * a.cos(), z, r * a.sin()) } }
/// bruit doux en trois dimensions, de 0 à 1
pub fn bruit(p: V) -> f64 {
    let h = |x: i64, y: i64, z: i64| { let mut n = (x.wrapping_mul(374761393) ^ y.wrapping_mul(668265263) ^ z.wrapping_mul(2147483647 - 18)) as u64; n = (n ^ (n >> 13)).wrapping_mul(0x5851f42d4c957f2d); n ^= n >> 29; (n & 0xffff) as f64 / 65535. };
    let (x, y, z) = (p.0.floor(), p.1.floor(), p.2.floor()); let s = |t: f64| t * t * (3. - 2. * t); let (u, v, w) = (s(p.0 - x), s(p.1 - y), s(p.2 - z)); let (x, y, z) = (x as i64, y as i64, z as i64);
    let f = |dz| mel(mel(h(x, y, z + dz), h(x + 1, y, z + dz), u), mel(h(x, y + 1, z + dz), h(x + 1, y + 1, z + dz), u), v); mel(f(0), f(1), w)
}
pub fn bruits(p: V) -> f64 { bruit(p) * 0.55 + bruit(p * 2.1 + V(9., 3., 5.)) * 0.28 + bruit(p * 4.3 + V(2., 7., 1.)) * 0.17 }
pub fn fois(c: C3, k: f64) -> C3 { c.map(|v| v * k) }
impl Pile {
    pub fn ajouter(&mut self, b: Pile) { let d = self.pts.len() as u32; self.pts.extend(b.pts); self.tri.extend(b.tri.into_iter().map(|t| t.map(|i| i + d))); }
    pub fn poser(mut self, r: Rep) -> Pile { for q in &mut self.pts { q.p = r * q.p; q.n = r.r * q.n; } self }
    pub fn en(self, x: f64, y: f64, z: f64) -> Pile { self.poser(Rep { r: DROIT, p: V(x, y, z) }) }
    pub fn poli(mut self, k: f64) -> Pile { for q in &mut self.pts { q.poli = k; } self }
    /// de quelle matière, et où dans celle-ci : `f(place, normale)`, en mètres
    pub fn matiere(mut self, genre: u8, f: impl Fn(V, V) -> [f64; 2]) -> Pile { for q in &mut self.pts { q.genre = genre; q.uv = f(q.p, q.n); } self }
    /// du bois, le fil dans le sens de `sens` ; à demander avant de poser la pièce. `lames` : en planches, sinon d'un seul morceau
    pub fn bois(self, sens: V, lames: bool) -> Pile { let s = sens.unit(); self.matiere(if lames { PLANCHES } else { PIECE }, |p, n| { let a = [V(1., 0., 0.), HAUT, V(0., 0., 1.)].into_iter().filter(|a| a.dot(s).abs() < 0.9).min_by(|a, b| a.dot(n).abs().total_cmp(&b.dot(n).abs())).unwrap(); let t = a.le_long(s).unit(); [p.dot(s), p.dot(t)] }) }
    /// retourne les faces dont la normale s'éloigne de `v`
    pub fn vers(mut self, v: V) -> Pile { for q in &mut self.pts { if q.n.dot(v) < 0. { q.n = -q.n; } } self }
    pub fn lueur(mut self, k: f64) -> Pile { for q in &mut self.pts { q.lueur = k; } self }
    /// change chaque couleur selon la place
    pub fn teindre(mut self, f: impl Fn(V, V, C3) -> C3) -> Pile { for q in &mut self.pts { q.c = f(q.p, q.n, q.c); } self }
    /// normales refaites, douces, d'après les triangles
    pub fn adoucir(mut self) -> Pile { let mut n = vec![NUL; self.pts.len()]; for t in &self.tri { let [a, b, c] = t.map(|i| self.pts[i as usize].p); let v = (b - a).croix(c - a); for i in t { n[*i as usize] += v; } } for (q, n) in self.pts.iter_mut().zip(n) { q.n = n.unit(); } self }
}
/// une nappe `f(u, v)`, normales calculées
pub fn nappe(nu: usize, nv: usize, c: C3, f: impl Fn(f64, f64) -> V) -> Pile { let g = crate::modeles::maillage::nappe(nu, nv, f); Pile { pts: g.p.into_iter().zip(g.n).map(|(p, n)| Pt { p, n, c, poli: 0., lueur: 0., uv: [0.; 2], genre: 0 }).collect(), tri: g.t } }
/// un pavé aux arêtes rondes, découpé tous les `pas` pour que la lumière y varie ; posé sur y = 0
pub fn pave(l: V, r: f64, pas: f64, c: C3) -> Pile { faces(l, r, pas, c, &|_, _| ([0.; 2], UNI)) }
/// un pavé de bois, le fil dans le sens de `sens` (0 : x, 1 : y, 2 : z). `lames` : en planches, sinon d'un seul morceau
pub fn pave_bois(l: V, r: f64, pas: f64, c: C3, sens: usize, lames: bool) -> Pile { faces(l, r, pas, c, &|axe, p| { let p = [p.0, p.1, p.2]; let t = if axe == sens { (sens + 1) % 3 } else { 3 - axe - sens }; let u = if axe == sens { p[3 - sens - t] } else { p[sens] }; ([u + axe as f64 * 1.7, p[t]], if lames { PLANCHES } else { PIECE }) }) }
fn faces(l: V, r: f64, pas: f64, c: C3, matiere: &dyn Fn(usize, V) -> ([f64; 2], u8)) -> Pile {
    let mut o = Pile::default(); let d = V(l.0 / 2., l.1 / 2., l.2 / 2.); let r = r.min(d.0).min(d.1).min(d.2); let coupe = |a: f64| -> Vec<f64> { let n = (((a - r) * 2.) / pas).ceil().max(1.) as usize; let mut v = vec![-a, -a + r * 0.3]; for i in 0..=n { v.push(-a + r + (a - r) * 2. * i as f64 / n as f64); } v.extend([a - r * 0.3, a]); v };
    for (axe, s) in [(0, 1.), (0, -1.), (1, 1.), (1, -1.), (2, 1.), (2, -1.)] {
        let a = [d.0, d.1, d.2]; let (iu, iv) = ((axe + 1) % 3, (axe + 2) % 3); let (cu, cv) = (coupe(a[iu]), coupe(a[iv])); let debut = o.pts.len() as u32;
        for v in &cv { for u in &cu { let mut q = [0.; 3]; q[axe] = a[axe] * s; q[iu] = *u; q[iv] = *v; let q = V(q[0], q[1], q[2]); let coeur = V(borne(q.0, -d.0 + r, d.0 - r), borne(q.1, -d.1 + r, d.1 - r), borne(q.2, -d.2 + r, d.2 - r)); let n = (q - coeur).unit(); let p = coeur + n * r + V(0., d.1, 0.); let (uv, genre) = matiere(axe, p); o.pts.push(Pt { p, n, c, poli: 0., lueur: 0., uv, genre }); } }
        let w = cu.len() as u32; for j in 0..cv.len() as u32 - 1 { for i in 0..w - 1 { let k = debut + j * w + i; let q = if s > 0. { [[k, k + 1, k + w + 1], [k, k + w + 1, k + w]] } else { [[k, k + w + 1, k + 1], [k, k + w, k + w + 1]] }; o.tri.extend(q); } }
    } o
}
/// une pièce tournée : profil (rayon, hauteur) de bas en haut, `n` côtés
pub fn tour(profil: &[(f64, f64)], n: usize, c: C3) -> Pile {
    let mut o = Pile::default(); let m = profil.len(); for (j, (r, y)) in profil.iter().enumerate() { let (a, b) = (profil[j.saturating_sub(1)], profil[(j + 1).min(m - 1)]); let t = V(b.0 - a.0, b.1 - a.1, 0.).unit(); for i in 0..=n { let q = i as f64 / n as f64 * std::f64::consts::TAU; let (s, k) = (q.sin(), q.cos()); o.pts.push(Pt { p: V(k * r, *y, s * r), n: V(k * t.1, -t.0, s * t.1).unit(), c, poli: 0., lueur: 0., uv: [0.; 2], genre: 0 }); } }
    let w = n as u32 + 1; for j in 0..m as u32 - 1 { for i in 0..n as u32 { let k = j * w + i; o.tri.push([k, k + w, k + w + 1]); o.tri.push([k, k + w + 1, k + 1]); } } o
}
pub fn boule(r: f64, n: usize, c: C3) -> Pile { let m = n / 2; let p: Vec<_> = (0..=m).map(|i| { let a = i as f64 / m as f64 * std::f64::consts::PI; (a.sin() * r, -a.cos() * r) }).collect(); let mut o = tour(&p, n, c); for q in &mut o.pts { q.n = q.p.unit(); } o }
/// un tube le long de points, rayon donné à chacun
pub fn tube(l: &[(V, f64)], n: usize, c: C3) -> Pile {
    let mut o = Pile::default(); let m = l.len(); let mut x = V(1., 0., 0.3); for j in 0..m { let t = (l[(j + 1).min(m - 1)].0 - l[j.saturating_sub(1)].0).unit(); let r = Rot::selon(t, x); x = r.0; for i in 0..=n { let a = i as f64 / n as f64 * std::f64::consts::TAU; let d = r.0 * a.cos() + r.2 * a.sin(); o.pts.push(Pt { p: l[j].0 + d * l[j].1, n: d, c, poli: 0., lueur: 0., uv: [0.; 2], genre: 0 }); } }
    let w = n as u32 + 1; for j in 0..m as u32 - 1 { for i in 0..n as u32 { let k = j * w + i; o.tri.push([k, k + w + 1, k + w]); o.tri.push([k, k + 1, k + w + 1]); } } o
}
/// une courbe douce qui passe par tous les points
pub fn courbe(p: &[V], n: usize) -> Vec<V> { let at = |i: isize| p[i.clamp(0, p.len() as isize - 1) as usize]; let mut o = vec![]; for i in 0..p.len() - 1 { let (a, b, c, d) = (at(i as isize - 1), at(i as isize), at(i as isize + 1), at(i as isize + 2)); for k in 0..n { let t = k as f64 / n as f64; o.push((b * 2. + (c - a) * t + (a * 2. - b * 5. + c * 4. - d) * t * t + (b * 3. - a - c * 3. + d) * t * t * t) * 0.5); } } o.push(*p.last().unwrap()); o }
