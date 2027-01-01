//! Le plat : une crêpe ou une pizza dont la surface est peinte par les gestes (sauce, fromage, coupes, sucre), puis cuite. Les plats vivent dans une réserve : aucun n'est fabriqué pendant une partie.
use libm::{atan2, cos, exp, hypot, pow, sin}; use std::{f64::consts::PI, sync::Arc}; use vivant::*;
/// rayon d'un plat, nombre de directions de son bord
pub const R: f64 = 1.25; pub const NA: usize = 96; const NR: usize = 30; /// finesse de la peinture
const T: usize = 96; const ETENDUE: f64 = 1.12;
pub const SAUCE: usize = 0; pub const FROMAGE: usize = 1; pub const COUPES: usize = 2; pub const POUDRE: usize = 3;
pub struct Pose { n: N, z: f64, e: f64, v: f64, s: f64, p: f64 }
pub struct Plat { pub g: N, m: N, mat: Mat, image: usize, px: Vec<u8>, peint: bool, pub rim: [f64; NA], pub poses: Vec<Pose>, pub gonfle: f64, pub pizza: bool, pub cuit: f64, pub dessous: f64, pub fonte: f64, pub mange: f64, pub cru: f64, pub sauce: [f64; 3], pub pli: V, pub creme: Option<N>, pub libre: bool }
fn au(j: usize) -> f64 { 1. - pow(1. - j as f64 / NR as f64, 1.7) }
impl Plat {
    pub fn nouveau(m: &mut Monde, racine: N) -> Plat {
        let (g0, m0) = (m.n("plat.g"), m.n("plat.m")); let (g, t) = m.cloner(g0, racine); let n = t[&m0]; let mat = m.mat_de(m0); let mat = m.copier_mat(mat); let f = m.forme_de(m0).clone(); let f = m.ajouter_forme(f); let px = vec![0; T * T * 4]; let image = m.ajouter_image(Points::Octets { l: T as u32, h: T as u32, srgb: false, o: Arc::new(px.clone()) }, 0); m.montrer(mat, "uCarte", Some(image)); let q = m.maille(n); q.forme = f; q.parts[0].2 = mat; m[g].vu = false;
        Plat { g, m: n, mat, image, px, peint: false, rim: [1.; NA], poses: vec![], gonfle: 0., pizza: true, cuit: 0., dessous: 0., fonte: 0., mange: -1., cru: 1., sauce: [0.; 3], pli: V(0., 0., 0.), creme: None, libre: true }
    }
    /// un plat neuf, tiré de la réserve
    pub fn servir(&mut self, m: &mut Monde, racine: N, pizza: bool, sauce: &str) { self.px.fill(0); *self = Plat { rim: [1.; NA], poses: vec![], gonfle: 0., pizza, cuit: 0., dessous: 0., fonte: 0., mange: -1., cru: 1., sauce: teinte(sauce), pli: V(0., 0., 0.), creme: None, libre: false, peint: true, px: std::mem::take(&mut self.px), ..*self }; m.donner(self.g, racine); let g = &mut m[self.g]; (g.p, g.r, g.e, g.vu) = (V(0., 0., 0.), V(0., 0., 0.), V(1., 1., 1.), true); self.modele(m); }
    pub fn ranger(&mut self, m: &mut Monde, racine: N) { for p in self.poses.drain(..) { m.oter(p.n); } if let Some(c) = self.creme.take() { m.oter(c); } m.donner(self.g, racine); m[self.g].vu = false; self.libre = true; }
    /// hauteur de la pâte à la distance `u` du centre (0 à 1)
    fn profil(&self, u: f64, bosse: f64) -> f64 { let l = if self.pizza { 0.115 } else { 0.06 }; let bord = if u > 1. - l { let k = (u - 1. + l) / l; (1. - k * k).max(0.).sqrt() } else { 1. }; if !self.pizza { return 0.012 + 0.035 * bord; } let k = (u - 0.885) / 0.08; (0.055 + exp(-k * k) * (0.045 + 0.1 * self.gonfle * bosse)) * bord + 0.004 }
    pub fn hauteur(&self, x: f64, z: f64) -> f64 { self.profil((hypot(x, z) / R).min(0.88), 1.) + if self.pizza { 0.035 } else { 0.015 } }
    pub fn modele(&mut self, m: &mut Monde) {
        let moyen = self.moyen(); let n = NR + 1; let f = m.forme_de(self.m); let p = f.sommets("position");
        for i in 0..=NA { let a = i as f64 / NA as f64 * 2. * PI; let r = self.rim[i % NA] * R; let (c, s) = (cos(a), sin(a)); let ep = if self.pizza { 1. + (1. - moyen) * 1.6 } else { 1. }; let bosse = 1. + 0.22 * sin(a * 9. + 2. * sin(a * 2.)) + 0.16 * sin(a * 14. + 1.); // la croûte gonfle inégalement
            for j in 0..n { let u = au(j); let w = if self.pizza { 1. + (0.012 * sin(a * 5. + 1.) + 0.02 * self.gonfle * (bosse - 1.)) * u } else { 1. + 0.008 * sin(a * 7.) * u }; let k = (i * n + j) * 3; p[k] = (c * r * u * w) as f32; p[k + 1] = (self.profil(u, bosse) * ep) as f32; p[k + 2] = (-s * r * u * w) as f32; } }
        f.normales(); let q = f.sommets("normal"); for j in 0..n { for k in 0..3 { q[(NA * n + j) * 3 + k] = q[j * 3 + k]; } } // là où le tour se referme
    }
    pub fn moyen(&self) -> f64 { self.rim.iter().sum::<f64>() / NA as f64 }
    pub fn etale(&mut self, m: &mut Monde, v: f64) { self.rim.fill(v); self.modele(m); }
    /// pousse le bord dans la direction `a`, sur `l` radians
    pub fn pousse(&mut self, a: f64, l: f64, q: f64) { for i in 0..NA { let mut d = (i as f64 / NA as f64 * 2. * PI - a).abs() % (2. * PI); if d > PI { d = 2. * PI - d; } let k = exp(-(d / l) * (d / l)); self.rim[i] = (self.rim[i] + q * k * (1.15 - self.rim[i] * 0.75)).min(1.); } }
    pub fn lisse(&mut self, k: f64) { let o = self.rim; for i in 0..NA { self.rim[i] += ((o[(i + 1) % NA] + o[(i + NA - 1) % NA]) / 2. - o[i]) * k; } }
    pub fn peins(&mut self, canal: usize, x: f64, z: f64, ray: f64, force: f64) {
        let e = R * ETENDUE; let s = T as f64 / (2. * e); let (cx, cy, r) = ((x + e) * s, (z + e) * s, ray * s); let bornes = |c: f64| ((c - r).max(0.) as usize, (c + r).min(T as f64 - 1.).max(-1.)); let ((i0, i1), (j0, j1)) = (bornes(cx), bornes(cy));
        let mut j = j0; while j as f64 <= j1 { let mut i = i0; while i as f64 <= i1 { let d = hypot(i as f64 + 0.5 - cx, j as f64 + 0.5 - cy) / r; if d < 1. { let lim = if canal == COUPES { 1. } else { 1. - doux(0.76, 0.86, hypot((i as f64 + 0.5) / s - e, (j as f64 + 0.5) / s - e) / R) }; let n = (j * T + i) * 4 + canal; self.px[n] = (self.px[n] as f64 + 255. * force * (1. - d * d) * lim).min(255.) as u8; } i += 1; } j += 1; } self.peint = true;
    }
    pub fn couvert(&self, canal: usize, seuil: u8) -> f64 { let (mut n, mut k) = (0, 0); for j in (0..T).step_by(2) { for i in (0..T).step_by(2) { if hypot(i as f64 / T as f64 - 0.5, j as f64 / T as f64 - 0.5) * 2. * ETENDUE > 0.72 { continue; } n += 1; if self.px[(j * T + i) * 4 + canal] > seuil { k += 1; } } } k as f64 / n as f64 }
    pub fn remplis(&mut self, canal: usize, v: f64) { let c = T as f64 / 2.; for j in 0..T { for i in 0..T { let d = hypot(i as f64 + 0.5 - c, j as f64 + 0.5 - c) / T as f64 * 2. * ETENDUE; let n = (j * T + i) * 4 + canal; self.px[n] = self.px[n].max((255. * v * (1. - doux(0.76, 0.86, d))) as u8); } } self.peint = true; }
    pub fn coupe(&mut self, a: f64) { for k in 0..=100 { let t = -1. + k as f64 * 0.02; self.peins(COUPES, cos(a) * t * R, -sin(a) * t * R, 0.055, 1.); } }
    pub fn place(i: usize, n: usize) -> [f64; 2] { if n == 1 { return [0., 0.]; } let (a, r) = if n <= 4 { (i as f64 / n as f64 * 2. * PI + 0.5, if n == 2 { 0.42 } else { 0.52 }) } else { (i as f64 * 2.3999 + 0.6, ((i as f64 + 0.5) / n as f64).sqrt() * 0.86) }; [cos(a) * r, sin(a) * r] }
    /// pose une garniture ; `s` : son écrasement, qui rebondit
    pub fn pose(&mut self, m: &mut Monde, modele: N, [x, z]: [f64; 2], ry: f64, s: f64) { let n = m.cloner(modele, self.g).0; let h = self.hauteur(x, z); let q = &mut m[n]; (q.p, q.r, q.vu) = (V(x, h, z), V(0., ry, 0.), true); self.poses.push(Pose { n, z, e: 1., v: 0., s, p: 1. }); }
    pub fn vivre(&mut self, m: &mut Monde, dt: f64) { for u in &mut self.poses { u.v += (-u.s * 260. - u.v * 13.) * dt; u.s += u.v * dt; let parti = self.mange > -0.5 && u.z / R < self.mange * 2.5 - 1.25; u.p += (if parti { 0. } else { 1. } - u.p) * amorti(dt, 16.); let e = u.e * u.p.max(0.001); m[u.n].e = V(e * (1. + u.s * 0.5), e * (1. - u.s), e * (1. + u.s * 0.5)); } }
    pub fn joli(&mut self, m: &mut Monde, cuit: f64) { self.rim.fill(1.); self.gonfle = if self.pizza { 1. } else { 0. }; (self.cuit, self.dessous, self.fonte, self.cru) = (cuit, 0.8, 1., 0.); self.modele(m); }
    /// un plat garni d'un coup : l'accueil, la photo d'une commande. `liste` : modèle, nombre
    pub fn garnir(&mut self, m: &mut Monde, d: &mut De, liste: &[(N, usize)], sauce: bool, cuit: f64) {
        self.joli(m, cuit); if self.pizza { self.remplis(SAUCE, 0.8); for i in 0..46 { let a = i as f64 * 2.4; let r = (i as f64 / 46.).sqrt() * 0.78 * R; self.peins(FROMAGE, cos(a) * r, sin(a) * r, 0.3, 0.5); } } else if sauce { for i in 0..60 { let r = i as f64 / 60. * 0.74 * R; let a = i as f64 * 0.42; self.peins(SAUCE, cos(a) * r, sin(a) * r, 0.24, 0.8); } }
        let mut t: Vec<N> = liste.iter().flat_map(|(k, n)| std::iter::repeat_n(*k, *n)).collect(); crate::recettes::melange(d, &mut t); let n = t.len(); for (i, k) in t.into_iter().enumerate() { self.pose(m, k, Plat::place(i, n), i as f64 * 1.7 + 0.4, 0.); }
    }
    /// la chantilly, qui montera
    pub fn chantilly(&mut self, m: &mut Monde) -> N { let c0 = m.n("creme"); let c = m.cloner(c0, self.g).0; let h = self.hauteur(0., 0.) + 0.02; let q = &mut m[c]; (q.p, q.r, q.e, q.vu) = (V(0., h, 0.), V(0., 0., 0.), V(0.001, 0.001, 0.001), true); self.creme = Some(c); c }
    /// donne à la matière ce qui a changé
    pub fn montrer(&mut self, m: &mut Monde) { if self.libre { return; } for (nom, v) in [("uType", if self.pizza { 1. } else { 0. }), ("uCuit", self.cuit), ("uDessous", self.dessous), ("uFonte", self.fonte), ("uMange", self.mange), ("uCru", self.cru)] { m.regler(self.mat, nom, &[v]); } m.regler(self.mat, "uSauce", &self.sauce); m.regler(self.mat, "uPli", &[self.pli.0, self.pli.1, self.pli.2]); if self.peint { self.peint = false; m.repeindre(self.image, Points::Octets { l: T as u32, h: T as u32, srgb: false, o: Arc::new(self.px.clone()) }); } }
}
/// l'angle d'un point de la table vu du centre du plat
pub fn angle(x: f64, z: f64) -> f64 { atan2(-z, x) }
