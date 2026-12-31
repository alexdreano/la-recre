//! Le lecteur de la garde-robe : ce que `atelier/coupe.mjs` a rangé au plus serré, un fichier par vêtement. Mêmes opérations dans le même ordre, sans sinus dans ce qui décide, pour tomber sur les mêmes nombres.
use serde::Deserialize; use std::{collections::{HashMap, HashSet, hash_map::Entry}, hash::{BuildHasherDefault, Hasher}};
type P = [f64; 3];
/// une forme : positions, normales, coordonnées, pointe et ombre de chaque sommet
#[derive(Clone, Debug, Default)] pub struct Coupe { pub pos: Vec<f32>, pub nor: Vec<f32>, pub uv: Vec<f32>, pub tip: Vec<f32>, pub sh: Vec<f32>, pub idx: Vec<u32> }
impl Coupe { pub fn n(&self) -> usize { self.sh.len() } pub fn p(&self, i: usize) -> P { std::array::from_fn(|k| self.pos[i * 3 + k] as f64) } pub fn nv(&self, i: usize) -> P { std::array::from_fn(|k| self.nor[i * 3 + k] as f64) }
    fn sommet(&mut self, p: P, n: P, uv: [f64; 2], tip: f64, sh: f64) { self.pos.extend(p.map(|v| v as f32)); self.nor.extend(n.map(|v| v as f32)); self.uv.extend(uv.map(|v| v as f32)); self.tip.push(tip as f32); self.sh.push(sh as f32); }
    fn ajoute(&mut self, c: &Coupe) { let o = self.n() as u32; self.pos.extend(&c.pos); self.nor.extend(&c.nor); self.uv.extend(&c.uv); self.tip.extend(&c.tip); self.sh.extend(&c.sh); self.idx.extend(c.idx.iter().map(|i| i + o)); }
    /// les mêmes sommets, déplacés
    pub fn decale(&self, d: &[i32]) -> Coupe { let mut c = self.clone(); for (v, e) in c.pos.iter_mut().zip(d) { *v += (*e as f64 * PAS_ECART) as f32; } c } }
const PAS_ECART: f64 = 2e-4; const TAU: f64 = std::f64::consts::TAU; const CAL: [f64; 4] = [0.02e-3, 0.04e-3, 0.08e-3, 0.15e-3];
fn rd(v: f64) -> i64 { (v + 0.5).floor() as i64 } fn gr(v: i64) -> usize { if v == 0 { 0 } else if v.abs() < 3 { 1 } else { 2 } }
fn sub(a: P, b: P) -> P { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] } fn dot(a: P, b: P) -> f64 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] } fn croix(a: P, b: P) -> P { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
fn uni(a: P) -> P { let l = dot(a, a).sqrt(); let l = if l == 0. { 1. } else { l }; [a[0] / l, a[1] / l, a[2] / l] }

/* ── Le décodeur : bits à probabilité apprise ── */
pub struct Fil<'a> { o: &'a [u8], i: usize, a: u32, b: u32, x: u32, p: Vec<[u32; 3]>, vite: Vec<[u32; 2]>, boule: [i64; 9], gestes: Vec<(Coupe, P)>, vieux: Vieux }
impl<'a> Fil<'a> {
    pub fn de(o: &'a [u8]) -> Fil<'a> { let mut f = Fil { o, i: 0, a: 0, b: u32::MAX, x: 0, p: vec![[32768, 32768, 0]; 32 + 760 * 64], vite: (2..251).map(|n| [65536 / n.min(30), 65536 / n]).collect(), boule: [0; 9], gestes: vec![], vieux: Vieux::default() }; for _ in 0..4 { f.x = f.x << 8 | f.octet(); } f }
    fn octet(&mut self) -> u32 { let v = self.o.get(self.i).copied().unwrap_or(0); self.i += 1; v as u32 }
    fn bit(&mut self, c: i32) -> bool { let q = &mut self.p[(c + 32) as usize]; let p = (q[0] + q[1]) >> 1; let r = self.b - self.a; let m = self.a + (r >> 16) * p + (((r & 0xffff) * p) >> 16); let v = self.x <= m; let [e, l] = self.vite[q[2] as usize]; q[2] = (q[2] + 1).min(248); // un contexte neuf apprend vite, puis de moins en moins
        if v { self.b = m; q[0] += ((65535 - q[0]) * e) >> 16; q[1] += ((65535 - q[1]) * l) >> 16; } else { self.a = m + 1; q[0] -= (q[0] * e) >> 16; q[1] -= (q[1] * l) >> 16; }
        while (self.a ^ self.b) & 0xff000000 == 0 { self.a <<= 8; self.b = self.b << 8 | 255; self.x = self.x << 8 | self.octet(); } v }
    fn nat(&mut self, c: i32) -> i64 { let mut k = 0; while k < 31 && self.bit(c + 2 + k.min(23)) { k += 1; } let mut n = 1i64; for i in (0..k).rev() { n = n << 1 | self.bit(if i == k - 1 { c + 28 + k } else { 60 + c }) as i64; } n - 1 }
    fn ent(&mut self, c: usize) -> i64 { let c = c as i32 * 64; if !self.bit(c) { return 0; } let s = self.bit(c + 1); let v = self.nat(c) + 1; if s { -v } else { v } }
    fn pos(&mut self, c: usize) -> usize { self.nat(c as i32 * 64) as usize }
    /// les écarts d'une forme pour une autre épaisseur ; `avant` : les deux précédents
    pub fn ecarts(&mut self, n: usize, avant: [Option<&[i32]>; 2], k: f64) -> Vec<i32> { let mut d = vec![0; n * 3]; let mut av = [0i64; 3]; for i in 0..n { for j in 0..3 { let o = i * 3 + j; let p = match avant { [Some(a), Some(b)] => a[o] as i64 + ((a[o] - b[o]) as f64 * k + 0.5).floor() as i64, [Some(a), None] => a[o] as i64, _ => 0 }; let e = av[j] + self.ent(300 + j * 3 + gr(av[j])); av[j] = e; d[o] = (p + e) as i32; } } d }
}

/* ── Lire une forme ── */
pub fn lire(f: &mut Fil) -> Coupe { let mut g = Coupe::default(); let mut der = [0., 1., 0.]; for _ in 0..f.pos(1) {
    if f.bit(-22) { let k = f.pos(45); if let Some(i) = f.gestes.len().checked_sub(1 + k) { g.ajoute(&f.gestes[i].0); der = f.gestes[i].1; } continue; } // déjà lu dans ce fichier, tel quel
    let mut q = Coupe::default(); der = match f.pos(4) { 0 => grille(f, &mut q, der, false), 1 => grille(f, &mut q, der, true), 2 => boule(f, &mut q, der), 3 => tube(f, &mut q, der), _ => maille(f, &mut q, der) }; g.ajoute(&q); f.gestes.push((q, der)); } g }
fn uvs(f: &mut Fil) -> [f64; 4] { std::array::from_fn(|_| f.ent(68) as f64 / 1000.) }
/// ombre et pointe : une valeur partout, par rangée ou par sommet
fn plus(f: &mut Fil, nu: usize, nv: usize) -> [Vec<f64>; 2] { [(100., 60), (60., 64)].map(|(pas, c0)| { let mut h = vec![0i64; nu * nv]; match f.pos(c0) { 0 => { let v = f.ent(c0 + 1); h.fill(v); } 1 => { let mut p = pas as i64; for j in 0..nv { p += f.ent(c0 + 2); h[j * nu..(j + 1) * nu].fill(p); } } _ => for j in 0..nv { for i in 0..nu { let o = j * nu + i; let w = if j > 0 && i > 0 { h[o - nu] + h[o - 1] - h[o - nu - 1] } else if j > 0 { h[o - nu] } else if i > 0 { h[o - 1] } else { pas as i64 }; h[o] = w + f.ent(c0 + 3); } } } h.into_iter().map(|v| v as f64 / pas).collect() }) }
fn normales(p: &[P], nu: usize, nv: usize, wrap: bool, flip: bool) -> Vec<P> {
    let (n, m) = (nu as i64 - 1, nv as i64 - 1); let at = |i: i64, j: i64| p[(j.clamp(0, m) * nu as i64 + if wrap { (i + n) % n } else { i.clamp(0, n) }) as usize]; let mut r = Vec::with_capacity(nu * nv); let mut plat = vec![];
    for j in 0..nv as i64 { for i in 0..nu as i64 { let q = croix(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1))); let mut l = dot(q, q).sqrt(); if l < 1e-9 { plat.push(r.len()); r.push([0.; 3]); } else { if flip { l = -l; } r.push(q.map(|v| v / l)); } } }
    for k in plat { let j = (k / nu) as i64; let e = (if (j as f64) < m as f64 / 2. { j + 1 } else { j - 1 }).clamp(0, m) as usize; let mut s = [0.; 3]; for i in 0..nu { let q = r[e * nu + i]; for k in 0..3 { s[k] += q[k]; } } let l = dot(s, s).sqrt(); r[k] = if l > 1e-6 { s.map(|v| v / l) } else { [0., 1., 0.] }; } r
}
fn grille(f: &mut Fil, g: &mut Coupe, der: P, tuyau: bool) -> P {
    let (nu, nv) = (f.pos(5), f.pos(6)); let (wrap, flip, ferme) = if tuyau { (true, true, f.bit(-13)) } else { let w = f.bit(-10); (w, f.bit(-11), false) }; let (ip, m) = (f.pos(2), f.pos(3)); let pas = CAL[ip.min(3)]; let d0 = der.map(|v| rd(v / pas)); let w = if wrap { nu - 1 } else { nu }; let fin = (ip > 1) as usize;
    let mut q = vec![[0i64; 3]; nu * nv]; let mut av = [0i64; 3];
    for j in 0..nv { for i in 0..w { for k in 0..3 { let v = |i: usize, j: usize| q[j * nu + i][k];
        let p0 = || if i > 0 && j > 0 { v(i, j - 1) + v(i - 1, j) - v(i - 1, j - 1) } else if i > 0 { v(i - 1, 0) } else if j > 0 { v(0, j - 1) } else { d0[k] };
        let p4 = |i: usize| if j > 1 && i > 0 { v(i - 1, j) + 2 * (v(i, j - 1) - v(i - 1, j - 1)) - (v(i, j - 2) - v(i - 1, j - 2)) } else if i > 0 && j > 0 { v(i, j - 1) + v(i - 1, j) - v(i - 1, j - 1) } else if i > 0 { v(i - 1, 0) } else if j > 0 { v(0, j - 1) } else { d0[k] };
        let p = match m { 1 if i > 1 => 2 * v(i - 1, j) - v(i - 2, j), 2 if j > 1 => 2 * v(i, j - 1) - v(i, j - 2), 3 if i > 1 && j > 0 => v(i, j - 1) + 2 * (v(i - 1, j) - v(i - 1, j - 1)) - (v(i - 2, j) - v(i - 2, j - 1)), 4 if j > 1 && i > 0 => p4(i), 5 if i > 1 && j > 1 => p4(i) + (v(i - 1, j) - p4(i - 1)), _ => p0() };
        let e = f.ent(80 + k * 6 + gr(av[k]) * 2 + fin); av[k] = e; q[j * nu + i][k] = p + e; } } if wrap { q[j * nu + nu - 1] = q[j * nu]; } }
    let p: Vec<P> = q.iter().map(|q| q.map(|v| v as f64 * pas)).collect(); let mut n = normales(&p, nu, nv, wrap, flip); if f.bit(-12) { for v in &mut n { *v = v.map(|v| -v); } } poser(f, g, &p, &n, nu, nv, if tuyau { if ferme { 2 } else { 3 } } else { flip as u8 }); p[0]
}
/// `sens` : 0 et 1 une grille, 2 un tube fermé, 3 un tube et ses deux bouts
fn poser(f: &mut Fil, g: &mut Coupe, p: &[P], n: &[P], nu: usize, nv: usize, sens: u8) {
    let u = uvs(f); let [sh, tip] = plus(f, nu, nv); let o = g.n() as u32; for j in 0..nv { for i in 0..nu { let k = j * nu + i; g.sommet(p[k], n[k], [u[0] + u[1] * i as f64 / (nu - 1) as f64, u[2] + u[3] * j as f64 / (nv - 1) as f64], tip[k], sh[k]); } } trame(g, o, nu as u32, nv as u32, sens);
}
fn trame(g: &mut Coupe, o: u32, w: u32, m: u32, sens: u8) { for j in 0..m - 1 { for i in 0..w - 1 { let a = o + j * w + i; let (b, c, d) = (a + 1, a + w, a + w + 1); g.idx.extend(match sens { 0 => [a, b, c, b, d, c], _ => [a, c, b, b, c, d] }); } } if sens == 3 { for (k, h) in [(0, true), (m - 1, false)] { for s in 1..w.saturating_sub(2) { let a = o + k * w; g.idx.extend(if h { [a, a + s, a + s + 1] } else { [a, a + s + 1, a + s] }); } } } }
fn boule(f: &mut Fil, g: &mut Coupe, der: P) -> P {
    let (nu, nv) = (f.pos(7), f.pos(8)); let c: P = std::array::from_fn(|k| (rd(der[k] / 5e-5) + f.ent(10 + k)) as f64 * 5e-5); if !f.bit(-14) { f.boule = std::array::from_fn(|i| f.ent(13 + i % 4 % 3)); } let m = f.boule.map(|v| v as f64 * 2e-5); f.bit(-15); let sh = f.ent(61) as f64 / 100.; let (x, y, z) = ([m[0], m[1], m[2]], [m[3], m[4], m[5]], [m[6], m[7], m[8]]);
    let inv = |a: P| { let l = dot(a, a).max(1e-14); a.map(|v| v / l) }; let (nx, ny, nz) = (inv(x), inv(y), inv(z)); let o = g.n() as u32;
    for j in 0..=nv { let (sd, cd) = libm::sincos(j as f64 / nv as f64 * TAU / 2.); for i in 0..=nu { let (sa, ca) = libm::sincos(i as f64 / nu as f64 * TAU); let (a, b, e) = (sd * sa, cd, sd * ca); g.sommet(std::array::from_fn(|k| c[k] + x[k] * a + y[k] * b + z[k] * e), uni(std::array::from_fn(|k| nx[k] * a + ny[k] * b + nz[k] * e)), [i as f64 / nu as f64, j as f64 / nv as f64], 0., sh); } } trame(g, o, nu as u32 + 1, nv as u32 + 1, 1); c
}
fn repere(t: P, b: Option<P>) -> [P; 2] { let mut u = b.unwrap_or(if t[1].abs() < 0.9 { [0., 1., 0.] } else { [1., 0., 0.] }); let mut d = dot(u, t); u = std::array::from_fn(|k| u[k] - d * t[k]); if dot(u, u) < 1e-6 { u = if t[0].abs() < 0.7 { [1., 0., 0.] } else { [0., 1., 0.] }; d = dot(u, t); u = std::array::from_fn(|k| u[k] - d * t[k]); } let u = uni(u); [u, croix(t, u)] }
fn tube(f: &mut Fil, g: &mut Coupe, der: P) -> P {
    let (n, seg) = (f.pos(20), f.pos(21)); let ferme = f.bit(-16); let sens = if f.bit(-17) { -1. } else { 1. }; let flat = f.pos(22) as f64 / 100.; let ip = f.pos(23).min(3); let pas = CAL[ip]; let d0 = der.map(|v| rd(v / pas)); let fin = if ip > 1 { 3 } else { 0 };
    let (mut q, mut ang, mut r) = (vec![[0i64; 3]; n], vec![0i64; n], vec![0i64; n]); let (mut av, mut aa, mut ar) = ([0i64; 3], 0, 0);
    for k in 0..n { for j in 0..3 { let p = if k > 2 { 3 * q[k - 1][j] - 3 * q[k - 2][j] + q[k - 3][j] } else if k > 1 { 2 * q[1][j] - q[0][j] } else if k > 0 { q[0][j] } else { d0[j] }; let p2 = if k > 1 { 2 * q[k - 1][j] - q[k - 2][j] } else { p }; let e = f.ent(24 + if k > 2 { 1 + gr(av[j]) + fin } else { 0 }); q[k][j] = e + if k > 2 { (p + p2).div_euclid(2) } else { p2 }; av[j] = e; }
        ang[k] = f.ent(if k > 0 { 32 + gr(aa) } else { 31 }); aa = ang[k]; let pr = if k > 1 { 2 * r[k - 1] - r[k - 2] } else if k > 0 { r[0] } else { 0 }; let e = f.ent(if k > 1 { 36 + gr(ar) } else { 35 }); r[k] = pr + e; ar = e; }
    let c: Vec<P> = q.iter().map(|q| q.map(|v| v as f64 * pas)).collect(); let (w, m) = (seg + 1, if ferme { n + 1 } else { n }); let (mut p, mut nn) = (Vec::with_capacity(w * m), Vec::with_capacity(w * m)); let mut pb = None; let tour: Vec<(f64, f64)> = (0..w).map(|s| libm::sincos((s % seg) as f64 / seg as f64 * TAU)).collect();
    for k in 0..n { let (a, b) = if ferme { (c[(k + n - 1) % n], c[(k + 1) % n]) } else { (c[k.max(1) - 1], c[(k + 1).min(n - 1)]) }; let d = sub(b, a); let l = dot(d, d).sqrt(); let t = if l > 0. { d.map(|v| v / l) } else { [0., 0., 1.] }; let [u, v] = repere(t, pb); let (s, co) = libm::sincos(ang[k] as f64 / 256. * TAU); let e = uni(std::array::from_fn(|k| u[k] * co + v[k] * s)); pb = Some(e); let nb = croix(e, t).map(|v| v * sens); let r = r[k] as f64 * 2e-5;
        for &(s, co) in &tour { p.push(std::array::from_fn(|j| c[k][j] + (nb[j] * s * flat + e[j] * co) * r)); nn.push(uni(std::array::from_fn(|j| nb[j] * s / flat + e[j] * co))); } }
    if ferme { p.extend_from_within(..w); nn.extend_from_within(..w); } poser(f, g, &p, &nn, w, m, if ferme { 2 } else { 3 }); c[0]
}

/* ── Une maille quelconque, d'arête en arête ── */
const OC: f64 = 80.; const HAUT: f64 = 1.2e-4; const PN: f64 = 0.8;
fn octa(n: P) -> [i64; 2] { let s = n[0].abs() + n[1].abs() + n[2].abs(); let (mut x, mut y) = (n[0] / s, n[1] / s); if n[2] < 0. { let a = (1. - y.abs()) * if x < 0. { -1. } else { 1. }; let b = (1. - x.abs()) * if y < 0. { -1. } else { 1. }; x = a; y = b; } [rd(x * OC), rd(y * OC)] }
fn deocta(a: i64, b: i64) -> P { let (mut x, mut y) = (a as f64 / OC, b as f64 / OC); let z = 1. - x.abs() - y.abs(); if z < 0. { let p = (1. - y.abs()) * if x < 0. { -1. } else { 1. }; let q = (1. - x.abs()) * if y < 0. { -1. } else { 1. }; x = p; y = q; } uni([x, y, z]) }
#[derive(Default)] pub struct Vite(u64); impl Hasher for Vite { fn finish(&self) -> u64 { self.0 } fn write(&mut self, b: &[u8]) { for &v in b { self.0 = (self.0 ^ v as u64).wrapping_mul(0x100000001b3); } } fn write_u64(&mut self, v: u64) { let h = v.wrapping_mul(0x9E3779B97F4A7C15); self.0 = h ^ h >> 29; } fn write_u32(&mut self, v: u32) { self.write_u64(v as u64); } }
type Vit = BuildHasherDefault<Vite>;
struct Bord { pris: HashSet<u64, Vit>, suiv: HashMap<u32, u32, Vit>, prec: HashMap<u32, u32, Vit>, file: Vec<[u32; 3]> }
impl Bord { fn cle(a: u32, b: u32) -> u64 { (a as u64) << 32 | b as u64 }
    fn ouvre(&mut self, a: u32, b: u32, c: u32) { self.pris.insert(Self::cle(a, b)); if !self.pris.contains(&Self::cle(b, a)) { self.file.push([b, a, c]); self.suiv.insert(b, a); self.prec.insert(a, b); } else { if let Entry::Occupied(e) = self.suiv.entry(a) && *e.get() == b { e.remove(); } if let Entry::Occupied(e) = self.prec.entry(b) && *e.get() == a { e.remove(); } } }
    fn triangle(&mut self, a: u32, b: u32, c: u32) { self.ouvre(a, b, c); self.ouvre(b, c, a); self.ouvre(c, a, b); } }
/// les mailles déjà lues dans ce fichier : un haut rentré, une coiffure sur un pull plus épais y reprennent tout ce qui n'a pas bougé
#[derive(Default)] struct Vieux { aretes: HashMap<u64, u32, Vit>, r: Vec<P>, n: Vec<P>, u: Vec<[i64; 2]> }
const NEUF: u32 = u32::MAX;
struct Mailles { vi: Vec<u32>, d: Vec<usize>, neuf: HashMap<u32, u32, Vit>, r: Vec<P>, n: Vec<P>, u: Vec<[i64; 2]>, av: [i64; 5], pt: f64, uv: bool }
impl Mailles { fn sommet(&mut self, f: &mut Fil, p: P, np: P, up: [i64; 2], bases: &[u32], ty: usize) {
    let [u, w] = repere(np, (!bases.is_empty()).then(|| sub(self.r[bases[0] as usize], self.r[bases[1] as usize]))); let oq = octa(np); let av = self.av; let e0 = f.ent(740 + gr(av[3])); let e1 = f.ent(748 + gr(av[4])); let nr = deocta(oq[0] + e0, oq[1] + e1); let a = f.ent(700 + ty * 3 + gr(av[0])); let b = f.ent(720 + ty * 3 + gr(av[1])); let q: P = std::array::from_fn(|k| p[k] + (u[k] * a as f64 + w[k] * b as f64) * self.pt);
    let (mut s, mut c) = (0., 0); for &b in bases { let b = b as usize; let m = std::array::from_fn(|k| self.n[b][k] + nr[k]); let k = dot(m, np); if k > 0.8 { s -= dot(sub(q, self.r[b]), m) / k; c += 1; } } let hp = if c > 0 { s / c as f64 } else { 0. };
    let h = f.ent(756 + gr(av[2])); let e = hp + h as f64 * HAUT; self.r.push(std::array::from_fn(|k| q[k] + np[k] * e)); self.n.push(nr); self.av = [a, b, h, e0, e1]; let x = if self.uv { [up[0] + f.ent(58), up[1] + f.ent(59)] } else { [0; 2] }; self.u.push(x); self.vi.push(NEUF); self.d.push(0); }
    fn reprend(&mut self, v: &Vieux, o: u32) -> u32 { let k = self.r.len() as u32; let i = (o as usize).min(v.r.len() - 1); self.neuf.insert(o, k); self.r.push(v.r[i]); self.n.push(v.n[i]); self.u.push(v.u[i]); self.vi.push(o); self.d.push(0); k } }
fn maille(f: &mut Fil, g: &mut Coupe, der: P) -> P {
    let nt = f.pos(40); let pt = f.pos(41) as f64 * 2e-5; let uv = f.bit(-18); let sh = f.ent(61) as f64 / 100.; let mut m = Mailles { vi: vec![], d: vec![], neuf: Default::default(), r: vec![], n: vec![], u: vec![], av: [0; 5], pt, uv }; let mut b = Bord { pris: HashSet::with_capacity_and_hasher(nt * 3, Default::default()), suiv: Default::default(), prec: Default::default(), file: Vec::with_capacity(nt * 2) }; let o = g.n() as u32; let mut tete = 0; let mut ctx = 0; g.idx.reserve(nt * 3); let vieux = std::mem::take(&mut f.vieux); let (mut avant, mut apres, mut vp) = (!vieux.r.is_empty(), vec![], 1);
    let mut pose = |b: &mut Bord, m: &mut Mailles, t: [u32; 3]| { for v in t { m.d[v as usize] += 1; } g.idx.extend(t.map(|v| o + v)); b.triangle(t[0], t[1], t[2]); };
    loop {
        while tete < b.file.len() { let [a, d, c] = b.file[tete]; tete += 1; if b.pris.contains(&Bord::cle(a, d)) { continue; } 
            let (x, y) = (m.vi[a as usize], m.vi[d as usize]); if x != NEUF && y != NEUF && let Some(&v) = vieux.aretes.get(&Bord::cle(x, y)) { let oui = f.bit(-26 + vp); vp = oui as i32; if oui { let w = match m.neuf.get(&v) { Some(&w) => w, None => m.reprend(&vieux, v) }; pose(&mut b, &mut m, [a, d, w]); continue; } }
            if avant { apres.push([a, d, c]); continue; }
            let s = f.pos(400 + ctx % 5 * 49 + m.d[a as usize].min(6) * 7 + m.d[d as usize].min(6)); ctx = (ctx * 5 + s) % 25; let w = match s { 0 => continue,
            1 => { let (i, j, k) = (a as usize, d as usize, c as usize); let p = std::array::from_fn(|e| m.r[i][e] + m.r[j][e] - m.r[k][e]); let q = uni(std::array::from_fn(|e| (m.n[i][e] + m.n[j][e]) - PN * m.n[k][e])); let u = std::array::from_fn(|e| m.u[i][e] + m.u[j][e] - m.u[k][e]); let l = |i: usize, j: usize| { let d = sub(m.r[i], m.r[j]); dot(d, d) }; let (x, y, z) = (l(i, j), l(j, k), l(k, i)); let ty = if x >= y && x >= z { 0 } else if y > z { 1 } else { 2 }; m.sommet(f, p, q, u, &[a, d], ty); m.r.len() as u32 - 1 }
            2 => b.suiv.get(&d).copied().unwrap_or(0), 3 => b.prec.get(&a).copied().unwrap_or(0), _ => (m.r.len() as u32).wrapping_sub(1 + f.pos(42) as u32) };
            pose(&mut b, &mut m, [a, d, w]); }
        if avant { if f.bit(-23) { let p = f.pos(46) as i64; let t = [p, p + f.ent(47), p + f.ent(47)].map(|v| m.reprend(&vieux, v as u32)); pose(&mut b, &mut m, t); } else { avant = false; b.file.append(&mut apres); } continue; }
        if !f.bit(-19) { break; } let mut t = [0u32; 3]; for k in 0..3 { t[k] = if f.bit(-20) { let d = if k > 0 { Some(t[k - 1] as usize) } else { m.r.len().checked_sub(1) }; let (p, n, u) = d.map_or((der, [0., 1., 0.], [0; 2]), |d| (m.r[d], m.n[d], m.u[d])); m.sommet(f, p, n, u, &[], 3); m.r.len() as u32 - 1 } else { (m.r.len() as u32).wrapping_sub(1 + f.pos(42) as u32) }; }
        pose(&mut b, &mut m, t);
    }
    let mut v = vieux; let k = v.r.len() as u32; v.r.extend(&m.r); v.n.extend(&m.n); v.u.extend(&m.u); for t in g.idx.chunks_exact(3) { let t = [t[0] - o + k, t[1] - o + k, t[2] - o + k]; for i in 0..3 { v.aretes.insert(Bord::cle(t[i], t[(i + 1) % 3]), t[(i + 2) % 3]); } } f.vieux = v;
    for i in 0..m.r.len() { g.sommet(m.r[i], m.n[i], m.u[i].map(|v| v as f64 / 200.), 0., sh); } m.r.first().copied().unwrap_or(der)
}

/* ── Un fichier de la garde-robe ── */
/// ce qu'on sait d'un morceau : tissu, couleur (1, 2 ou « #rrggbb »), motif, coordonnées à lui, comment il suit le corps, à la taille
#[derive(Deserialize, Clone, Debug, Default)] pub struct Fiche { pub f: String, #[serde(default)] pub c: serde_json::Value, #[serde(default)] pub pat: u8, #[serde(default)] pub uv: u8, #[serde(default)] pub k: String, #[serde(default)] pub taille: u8 }
#[derive(Deserialize, Clone, Debug)] struct Variante { k: String, #[serde(default)] p: Vec<Fiche>, n: Option<usize>, comme: Option<usize> }
#[derive(Deserialize, Clone, Debug)] struct Tete { v: Vec<Variante>, #[serde(default)] over: Vec<f64>, #[serde(default)] vol: usize }
#[derive(Clone, Debug)] pub struct Piece { pub fiche: Fiche, pub coupe: Coupe, over: Vec<Vec<i32>>, vol: Vec<Vec<i32>> }
/// un vêtement et ses façons de se porter, ou une coiffure et ses parties
#[derive(Clone, Debug)] pub struct Patron { pub vues: Vec<(String, Vec<Piece>)>, over: Vec<f64> }
impl Patron {
    pub fn lire(o: &[u8]) -> Result<Patron, String> {
        let n = u32::from_le_bytes(o.get(..4).ok_or("vêtement vide")?.try_into().unwrap()) as usize; let t: Tete = serde_json::from_slice(o.get(4..4 + n).ok_or("vêtement trop court")?).map_err(|e| format!("vêtement : {e}"))?; let mut f = Fil::de(&o[4 + n..]); let mut vues: Vec<(String, Vec<Piece>)> = vec![];
        let mut coiffes: Vec<[usize; 2]> = vec![]; for v in &t.v { if let Some(i) = v.comme { let c = coiffes[i]; coiffes.push(c); for (q, j) in ["o", "b"].iter().zip(c) { let p = vues[j].1.clone(); vues.push((format!("{q}{}", &v.k[1..]), p)); } continue; }
            let p = if let Some(n) = v.n { vec![Piece { fiche: Fiche::default(), coupe: if n > 0 { lire(&mut f) } else { Coupe::default() }, over: vec![], vol: vec![] }] } else { v.p.iter().map(|q| Piece { fiche: q.clone(), coupe: lire(&mut f), over: vec![], vol: vec![] }).collect() };
            if v.k.len() == 2 && v.k.starts_with('o') && v.n.is_some() { coiffes.push([vues.len(), vues.len() + 1]); } vues.push((v.k.clone(), p)); }
        if !t.over.is_empty() { for p in &mut vues[0].1 { for q in 0..t.over.len() { let k = if q > 1 { (t.over[q] - t.over[q - 1]) / (t.over[q - 1] - t.over[q - 2]) } else { 0. }; let d = f.ecarts(p.coupe.n(), [q.checked_sub(1).map(|i| &p.over[i][..]), q.checked_sub(2).map(|i| &p.over[i][..])], k); p.over.push(d); } } }
        if t.vol > 0 { for p in &mut vues[0].1 { for q in 0..t.vol { let d = f.ecarts(p.coupe.n(), [q.checked_sub(1).map(|i| &p.vol[i][..]), q.checked_sub(2).map(|i| &p.vol[i][..])], if q > 1 { 1. } else { 0. }); p.vol.push(d); } } } Ok(Patron { vues, over: t.over })
    }
    pub fn vue(&self, k: &str) -> Option<&[Piece]> { self.vues.iter().find(|v| v.0 == k).map(|v| &v.1[..]) }
    /// les morceaux pour une façon de porter (« t » rentré dans une jupe, « p » dans un pantalon), un haut plus ou moins épais dessous et une jupe plus ou moins large
    pub fn porter(&self, k: &str, over: f64, vol: usize) -> Vec<(Fiche, Coupe)> {
        let v = self.vue(k).or_else(|| if k == "p" { self.vue("t") } else { None }).or_else(|| self.vue("")).unwrap_or_else(|| { let e = |v: &str| (v[1..].parse::<f64>().unwrap_or(0.) - over).abs(); let i = (0..self.vues.len()).min_by(|&a, &b| e(&self.vues[a].0).total_cmp(&e(&self.vues[b].0))).unwrap(); &self.vues[i].1 });
        v.iter().map(|p| { let mut c = p.coupe.clone(); if !p.over.is_empty() { let i = (0..self.over.len()).min_by(|&a, &b| (self.over[a] - over).abs().total_cmp(&(self.over[b] - over).abs())).unwrap(); c = c.decale(&p.over[i]); } if vol > 0 && !p.vol.is_empty() { c = c.decale(&p.vol[vol.min(p.vol.len()) - 1]); } (p.fiche.clone(), c) }).collect() }
}
#[cfg(test)] mod essais { use super::*;
    /// toute la garde-robe se relit jusqu'au dernier octet, sans point perdu
    #[test] fn chaque_vetement_se_relit() { let Ok(d) = std::fs::read_dir("../../../games/froufrou/rust/habits") else { return }; let mut n = 0; for e in d { let e = e.unwrap().path(); let o = std::fs::read(&e).unwrap(); let p = Patron::lire(&o).unwrap_or_else(|x| panic!("{e:?} {x}")); for (k, v) in &p.vues { for q in v { let c = &q.coupe; assert!(c.idx.iter().all(|&i| (i as usize) < c.n()), "{e:?} {k} : triangle"); assert!(c.pos.iter().all(|v| v.abs() < 3.), "{e:?} {k} : point perdu"); assert!((0..c.n()).all(|i| (dot(c.nv(i), c.nv(i)) - 1.).abs() < 0.01), "{e:?} {k} : normale"); } } n += 1; } println!("{n} fichiers"); }
    /// ce qui est relu est bien ce que l'atelier a dessiné : FROUFROU_TEMOINS=dossier de temoins.mjs
    #[test] fn la_forme_est_la_bonne() { let Ok(d) = std::env::var("FROUFROU_TEMOINS") else { return }; for e in std::fs::read_dir(d).unwrap() { let e = e.unwrap().path(); if e.extension().is_none_or(|x| x != "bin") { continue; } let o = std::fs::read(&e).unwrap(); let v: Vec<f32> = std::fs::read(e.with_extension("vrai")).unwrap().chunks_exact(4).map(|b| f32::from_le_bytes(b.try_into().unwrap())).collect(); let mut f = Fil::de(&o); let mut i = 0; let (mut pire, mut somme, mut tour, mut uv, mut n, mut ts) = (0f64, 0., 0., 0f64, 0, 0f64);
        while i < v.len() { let c = lire(&mut f); assert_eq!(c.n(), v[i] as usize, "{e:?}"); i += 1; for k in 0..c.n() { let w = &v[i..i + 10]; let d = (0..3).map(|j| (c.pos[k * 3 + j] - w[j]).powi(2) as f64).sum::<f64>().sqrt(); pire = pire.max(d); somme += d; tour += (0..3).map(|j| (c.nor[k * 3 + j] * w[3 + j]) as f64).sum::<f64>().clamp(-1., 1.).acos().to_degrees(); uv = uv.max((c.uv[k * 2] - w[6]).abs().max((c.uv[k * 2 + 1] - w[7]).abs()) as f64); ts = ts.max((c.tip[k] - w[8]).abs().max((c.sh[k] - w[9]).abs()) as f64); n += 1; i += 10; } }
        println!("{:24} {n:6} points, écart moyen {:.3} mm, pire {:.2} mm, normales {:.1}°, uv {uv:.3}, ombre {ts:.3}, reste {}", e.file_stem().unwrap().to_string_lossy(), somme / n as f64 * 1e3, pire * 1e3, tour / n as f64, o.len() as i64 - f.i as i64); } }
}
