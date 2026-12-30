//! La chute : l'animal roule comme une peluche. Seize articulations reliées, soumises à la gravité, aux chocs et au frottement. Même calcul que `games/patatras/chute.js`, hasard à graine en plus.
use crate::plan::*; use scene_paf::{geo::*, horloge::De, physique::sur_segment};
/// F : côté du pied avant (gauche), B : côté arrière. hanches, épaules, tête, genoux, chevilles, coudes, poignets
pub const HF: usize = 0; pub const HB: usize = 1; pub const SF: usize = 2; pub const SB: usize = 3; pub const T: usize = 4; pub const KF: usize = 5; pub const KB: usize = 6; pub const AF: usize = 7; pub const AB: usize = 8; pub const EF: usize = 9; pub const EB: usize = 10; pub const WF: usize = 11; pub const WB: usize = 12; pub const N: usize = 13;
pub type Points = [V; N];
pub const RAYON: [f64; N] = [0.1, 0.1, 0.085, 0.085, 0.235, 0.06, 0.06, 0.07, 0.07, 0.05, 0.05, 0.055, 0.055]; const MASSE: [f64; N] = [4., 4., 3.2, 3.2, 2.6, 1.4, 1.4, 1., 1., 0.7, 0.7, 0.5, 0.5];
const OS: [(usize, usize); 16] = [(HF, HB), (SF, SB), (HF, SF), (HB, SB), (HF, SB), (HB, SF), (T, SF), (T, SB), (HF, KF), (KF, AF), (HB, KB), (KB, AB), (SF, EF), (EF, WF), (SB, EB), (EB, WB)];
/// distances minimales : un genou ne se replie pas à fond, la tête ne rentre pas dans le ventre
const MINI: [(usize, usize, f64); 14] = [(HF, AF, 0.15), (HB, AB, 0.15), (SF, WF, 0.12), (SB, WB, 0.12), (T, HF, 0.46), (T, HB, 0.46), (KF, KB, 0.13), (AF, AB, 0.14), (KF, SF, 0.19), (KB, SB, 0.19), (WF, T, 0.27), (WB, T, 0.27), (KF, T, 0.28), (KB, T, 0.28)];
#[derive(Clone, Debug)] pub struct Chute { pub p: Points, v: Points, long: [f64; 16], t: f64, pub calme: f64, pub centre: V, av: V }
impl Chute {
    /// `v` : vitesse au moment de tomber. Les pieds s'arrêtent net, le haut du corps continue
    pub fn nouvelle(p: Points, v: V, de: &mut De) -> Chute {
        let s = v.0.hypot(v.2); let av = if s > 0.5 { V(v.0 / s, 0., v.2 / s) } else { let a = de.un() * 6.3; V(libm::cos(a), 0., -libm::sin(a)) }; let axe = V(av.2, 0., -av.0); let pied = (p[AF] + p[AB]) * 0.5; let w = (1.5 + s * 0.36).min(4.2); let vr = (de.un() - 0.5) * (1.5 + s * 0.3);
        let vs = std::array::from_fn(|k| { let r = p[k] - pied; let mut q = v * if k == AF || k == AB { 0.55 } else { 0.8 } + axe.croix(r) * w + V(-r.2 * vr, 0., r.0 * vr); q.1 = q.1.min(3.) + 0.5; q }); let mut c = Chute { p, v: vs, long: OS.map(|(a, b)| (p[a] - p[b]).long()), t: 0., calme: 0., centre: NUL, av }; c.milieu(); c
    }
    fn milieu(&mut self) { let p = &self.p; self.centre = (p[HF] + p[HB] + p[SF] + p[SB]) * 0.25; }
    /// remet tout le corps au-dessus de `p`, posé au sol
    pub fn deplacer(&mut self, p: V) { let d = p - self.centre; let bas = (0..N).map(|k| self.p[k].1 - RAYON[k]).fold(9., f64::min); for q in &mut self.p { *q += V(d.0, p.1 - bas, d.2); if haut(q.0, q.2) - q.1 > 0. { if let Some(l) = dehors(*q) { q.0 = l.0; q.2 = l.1; } } } self.milieu(); }
    /// un pas de 1/120 s ; rend la violence du plus gros choc
    pub fn pas(&mut self, dt: f64) -> f64 {
        let mut choc = 0f64; let mut vit = 0.; self.t += dt; if self.t < 0.45 { for k in [WF, WB] { self.v[k] = self.v[k] + self.av * (dt * 16.) - V(0., dt * 9., 0.); } } // réflexe : les mains partent vers le sol
        let av = self.p; for k in 0..N { self.v[k].1 -= 11. * dt; self.v[k] = self.v[k] * (1. - dt * 0.35); self.p[k] += self.v[k] * dt; }
        for i in 0..9 {
            for (j, (a, b)) in OS.iter().enumerate() { self.tenir(*a, *b, self.long[j], 1.); } for (a, b, m) in MINI { let d = self.p[a] - self.p[b]; if d.dot(d) < m * m { self.tenir(a, b, m, 0.5); } }
            // tonus : bras et jambes restent à demi pliés
            for (h, a, s, w) in [(HF, AF, SF, WF), (HB, AB, SB, WB)] { self.tenir(h, a, 0.3, 0.014); self.tenir(s, w, 0.27, 0.012); } self.sens();
            // un membre déjà dans un mur en ressort au plus court : il y resterait coincé toute la chute
            for k in 0..N { let p = &mut self.p[k]; let (mut h, r) = (haut(p.0, p.2), RAYON[k]); if p.1 < h + r { if h - av[k].1 > 0.3 { p.0 = av[k].0; p.2 = av[k].2; h = haut(p.0, p.2); if h - p.1 > 0.3 { if let Some(q) = dehors(*p) { p.0 = q.0; p.2 = q.1; h = haut(p.0, p.2); } } if p.1 < h + r && h - p.1 < 0.3 { p.1 = h + r; } } else { p.1 = h + r; } } p.0 = borne(p.0, -LIM.0 - 0.3, LIM.0 + 0.3); p.2 = borne(p.2, -LIM.1 - 0.3, LIM.1 + 0.3); for c in &ILOTS { let (x, z) = (p.0 - c.x, p.2 - c.z); let l = x.hypot(z).max(1e-9); if l < c.r + r { p.0 = c.x + x / l * (c.r + r); p.2 = c.z + z / l * (c.r + r); } } if i % 3 == 2 { for s in &plan().barres { barre(p, av[k], s, r); } } }
        }
        for k in 0..N { let p = self.p[k]; let vy = self.v[k].1; let mut u = ((p - av[k]) * (1. / dt)).au_plus(12.); if p.1 < haut(p.0, p.2) + RAYON[k] + 0.006 { let n = normale(p.0, p.2); let vn = u.dot(n); let a = u - n * vn; let l = a.long(); let f = l.min((8. + (-vy).max(0.) * 8.) * dt); let a = if l > 1e-4 { a * ((l - f) / l) } else { a }; if vy < -1.2 { choc = choc.max(-vy * MASSE[k] / 4.); } u = a + n * if vn > 0. { vn * 0.3 } else { vn }; } vit += u.long(); self.v[k] = u; }
        self.calme = if vit / (N as f64) < 0.55 { self.calme + dt } else { 0. }; self.milieu(); choc
    }
    fn tenir(&mut self, a: usize, b: usize, l: f64, k: f64) { let (ma, mb) = (1. / MASSE[a], 1. / MASSE[b]); let d = self.p[b] - self.p[a]; let q = d.long().max(1e-3); let d = d * ((q - l) / q * k / (ma + mb)); self.p[a] += d * ma; self.p[b] = self.p[b] - d * mb; }
    /// vers où regarde le ventre
    pub fn avant(&self) -> V { let p = &self.p; (p[HF] - p[HB]).croix(p[SF] + p[SB] - p[HF] - p[HB]).unit() }
    // genoux vers l'avant, coudes vers l'arrière
    fn sens(&mut self) { let n = self.avant(); for (x, y, z, s, m) in [(HF, KF, AF, 1., 0.035), (SF, EF, WF, -1., 0.02), (HB, KB, AB, 1., 0.035), (SB, EB, WB, -1., 0.02)] { let d = (self.p[x] + self.p[z]) * 0.5 - self.p[y]; let e = -d.dot(n) * s; if e < m { self.p[y] += n * (s * (m - e) * 0.25); } } }
}
/// la place libre la plus proche d'un point pris dans un mur
fn dehors(p: V) -> Option<(f64, f64)> { [0.04, 0.09, 0.16, 0.26, 0.4, 0.6, 0.9].into_iter().flat_map(|d| DIRS.map(|(a, b)| (p.0 + a * d, p.2 + b * d))).find(|q| haut(q.0, q.1) - p.1 < 0.3) }
/// un point du corps contre une barre, ou un garde-corps plein sur toute sa hauteur
fn barre(p: &mut V, av: V, s: &Barre, r: f64) { let q = sur_segment(V(p.0, 0., p.2), V(s.a.0, 0., s.a.1), V(s.b.0, 0., s.b.1)); let (x, z) = (p.0 - q.0, p.2 - q.2); let g = r + 0.05; if x * x + z * z > g * g { return; } let l = (s.b.0 - s.a.0).hypot(s.b.1 - s.a.1); let t = (q.0 - s.a.0).hypot(q.2 - s.a.1) / l; let (bas, ht) = (mel(s.bas.0, s.bas.1, t), mel(s.haut.0, s.haut.1, t)); let d = V(x, p.1 - borne(p.1, bas, ht), z); let l = d.long(); if l >= g { return; } if l < 1e-4 { *p = av; return; } *p += d * (g / l - 1.); }
