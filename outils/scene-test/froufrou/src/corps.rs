//! Le corps de la poupée, en nombres : gabarits, articulations, à quel os tient chaque point d'un vêtement, comment il gonfle avec la silhouette, et ce qu'un chapeau fait aux cheveux. Les formes elles-mêmes viennent de l'atelier.
use crate::patron::Coupe; use std::{collections::HashMap, sync::OnceLock}; use vivant::{Attribut, Forme};
type P = [f64; 3];
fn b01(v: f64) -> f64 { v.clamp(0., 1.) } fn mel(a: f64, b: f64, t: f64) -> f64 { a + (b - a) * t } fn hyp(x: f64, y: f64, z: f64) -> f64 { (x * x + y * y + z * z).sqrt() } fn smin(a: f64, b: f64, k: f64) -> f64 { let h = k - (a - b).abs(); a.min(b) - if h > 0. { h * h * 0.25 / k } else { 0. } } fn smax(a: f64, b: f64, k: f64) -> f64 { -smin(-a, -b, k) }
/// de 0 à 1 entre a et b, dans un sens ou dans l'autre
pub fn pente(a: f64, b: f64, x: f64) -> f64 { let t = b01((x - a) / (b - a)); t * t * (3. - 2. * t) }
fn ell(x: f64, y: f64, z: f64, a: f64, b: f64, c: f64) -> f64 { let (x, y, z) = (x / a, y / b, z / c); let k0 = hyp(x, y, z); let k1 = hyp(x / a, y / b, z / c); if k1 < 1e-9 { -a.min(b).min(c) } else { k0 * (k0 - 1.) / k1 } }
/// distance à un os, et où l'on est le long de lui
fn cap(p: P, a: P, b: P, r0: f64, r1: f64) -> (f64, f64) { let u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; let q = [p[0] - a[0], p[1] - a[1], p[2] - a[2]]; let t = b01((q[0] * u[0] + q[1] * u[1] + q[2] * u[2]) / (u[0] * u[0] + u[1] * u[1] + u[2] * u[2])); (hyp(q[0] - u[0] * t, q[1] - u[1] * t, q[2] - u[2] * t) - (r0 + (r1 - r0) * t), t) }
/// une courbe douce par des points, sans rebond
#[derive(Clone)] struct Courbe { t: Vec<f64>, x0: f64, k: f64 }
impl Courbe { fn de(p: &[[f64; 2]]) -> Courbe { let n = p.len(); let d = |i: usize| (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]); let m: Vec<f64> = (0..n).map(|i| if i == 0 { d(0) } else if i == n - 1 { d(n - 2) } else { let (a, b) = (d(i - 1), d(i)); if a * b <= 0. { 0. } else { 2. * a * b / (a + b) } }).collect(); let (x0, x1) = (p[0][0], p[n - 1][0]); let mut s = 0; let t = (0..=256).map(|i| { let x = x0 + (x1 - x0) * i as f64 / 256.; while s < n - 2 && x > p[s + 1][0] { s += 1; } let h = p[s + 1][0] - p[s][0]; let t = (x - p[s][0]) / h; let (t2, t3) = (t * t, t * t * t); (2. * t3 - 3. * t2 + 1.) * p[s][1] + (t3 - 2. * t2 + t) * h * m[s] + (3. * t2 - 2. * t3) * p[s + 1][1] + (t3 - t2) * h * m[s + 1] }).collect(); Courbe { t, x0, k: 256. / (x1 - x0) } }
    fn en(&self, x: f64) -> f64 { let u = (x - self.x0) * self.k; if u <= 0. { return self.t[0]; } if u >= 256. { return self.t[256]; } let i = u as usize; self.t[i] + (self.t[i + 1] - self.t[i]) * (u - i as f64) } }
pub const OS: [&str; 19] = ["hips", "spine", "chest", "neck", "head", "armL", "foreL", "handL", "thighL", "shinL", "footL", "toeL", "armR", "foreR", "handR", "thighR", "shinR", "footR", "toeR"]; pub const PARENT: [Option<usize>; 19] = [None, Some(0), Some(1), Some(2), Some(3), Some(2), Some(5), Some(6), Some(0), Some(8), Some(9), Some(10), Some(2), Some(12), Some(13), Some(0), Some(15), Some(16), Some(17)];
const AA: f64 = 0.56; const TETE: P = [0., 1.610, 0.004]; const PIED: P = [0.063, 0.075, -0.02]; const POINTE: P = [0.075, 0.014, 0.078]; pub const COU: P = [0., 1.385, -0.01]; pub const CRANE: P = [0., 1.490, 0.002]; pub const HANCHES: P = [0., 0.93, 0.];
/// un des deux gabarits : tous les vêtements suivent le sien
pub struct Corps { pub homme: bool, bras: P, coude: P, main: P, a: Courbe, b: Courbe, z: Courbe, r_bras: Courbe, gros: Courbe }
pub fn corps(m: &str) -> &'static Corps { static F: OnceLock<[Corps; 2]> = OnceLock::new(); &F.get_or_init(|| [Corps::de(false), Corps::de(true)])[(m == "h") as usize] }
impl Corps {
    fn de(h: bool) -> Corps {
        let (s, c) = libm::sincos(AA); let (d, e) = if h { (0.026, 0.014) } else { (0., 0.) }; let l = |t: f64, z: f64| [0.136 + t * s + d, 1.332 - t * c - e, z];
        let (a, b, r): (&[[f64; 2]], &[[f64; 2]], &[[f64; 2]]) = if h { (&[[0.78, 0.099], [0.84, 0.107], [0.895, 0.1115], [0.95, 0.1105], [1.01, 0.1055], [1.075, 0.1035], [1.14, 0.1115], [1.22, 0.1255], [1.29, 0.1345], [1.335, 0.122], [1.375, 0.074], [1.41, 0.044]], &[[0.78, 0.079], [0.84, 0.087], [0.895, 0.090], [0.95, 0.087], [1.01, 0.079], [1.075, 0.0745], [1.14, 0.078], [1.22, 0.085], [1.29, 0.082], [1.335, 0.064], [1.375, 0.047], [1.41, 0.040]], &[[0., 0.045], [0.25, 0.0415], [0.5, 0.0385], [0.7, 0.0345], [1., 0.0305], [1.3, 0.0335], [1.7, 0.0255], [2., 0.0205]]) } else { (&[[0.78, 0.100], [0.84, 0.112], [0.895, 0.121], [0.95, 0.116], [1.01, 0.098], [1.075, 0.083], [1.14, 0.092], [1.22, 0.108], [1.29, 0.117], [1.335, 0.104], [1.375, 0.062], [1.41, 0.036]], &[[0.78, 0.080], [0.84, 0.092], [0.895, 0.096], [0.95, 0.090], [1.01, 0.075], [1.075, 0.065], [1.14, 0.070], [1.22, 0.080], [1.29, 0.076], [1.335, 0.058], [1.375, 0.042], [1.41, 0.034]], &[[0., 0.036], [0.25, 0.0325], [0.7, 0.0275], [1., 0.0255], [1.3, 0.027], [1.7, 0.0205], [2., 0.0165]]) };
        Corps { homme: h, bras: l(0., -0.012), coude: l(0.238, -0.014), main: l(0.438, 0.012), a: Courbe::de(a), b: Courbe::de(b), z: Courbe::de(&[[0.78, -0.004], [0.895, -0.010], [0.98, -0.004], [1.075, 0.003], [1.2, 0.004], [1.29, -0.004], [1.36, -0.012], [1.41, -0.010]]), r_bras: Courbe::de(r), gros: Courbe::de(&[[0.80, 0.20], [0.90, 0.24], [1.0, 0.34], [1.075, 0.38], [1.16, 0.28], [1.26, 0.17], [1.34, 0.07], [1.4, 0.06], [1.5, 0.10]]) }
    }
    /// où est une articulation, au repos
    pub fn os(&self, i: usize) -> P { let n = OS[i]; let (k, s) = match n { "hips" => return HANCHES, "spine" => return [0., 1.04, 0.], "chest" => return [0., 1.17, 0.], "neck" => return COU, "head" => return CRANE, _ => n.split_at(n.len() - 1) }; let p = match k { "arm" => self.bras, "fore" => self.coude, "hand" => self.main, "thigh" => [0.066, 0.90, 0.], "shin" => [0.066, 0.495, 0.006], "foot" => PIED, _ => POINTE }; if s == "R" { [-p[0], p[1], p[2]] } else { p } }
    /// distance au bras, et où l'on est : 0 à l'épaule, 1 au coude, 2 à la main
    fn axe_bras(&self, p: P) -> (f64, f64) { let (d0, t0) = cap(p, self.bras, self.coude, 0., 0.); let (d1, t1) = cap(p, self.coude, self.main, 0., 0.); if d0 < d1 { (d0, t0) } else { (d1, 1. + t1) } }
    fn torse(&self, x: f64, y: f64, z: f64) -> f64 { let q = y.clamp(0.80, 1.41); let (a, b) = (self.a.en(q), self.b.en(q)); let (u, v) = (x / a, (z - self.z.en(q)) / b); let k0 = (u * u + v * v).sqrt(); let k1 = (u * u / a / a + v * v / b / b).sqrt(); let d = if k1 < 1e-6 { -b } else { k0 * (k0 - 1.) / k1 }; smax(d, (y - 1.40).max(0.80 - y), 0.03) }
    /// négatif dans le torse, positif dans le bras ; et où l'on est le long du bras
    fn cote(&self, x: f64, y: f64, z: f64) -> (f64, f64) { let x = x.abs(); let (d, t) = self.axe_bras([x, y, z]); (self.torse(x, y, z) - (d - self.r_bras.en(t)), t) }
    fn jambe(y: f64) -> f64 { let (h, k, f) = (0.90, 0.495, PIED[1]); if y > k { b01((h - y) / (h - k)) } else { 1. + b01((k - y) / (k - f)) } }
    /// les quatre os qui tiennent un point, et leur part
    pub fn tenue(&self, x: f64, y: f64, z: f64, genre: &str) -> ([f32; 4], [f32; 4]) {
        let mut w = [0f32; 19]; let droite = if x > 0. { 0 } else { 7 };
        match genre { "head" | "headfix" => w[4] = 1., "toeflat" => w[11 + droite] = 1., "foot" => w[10 + droite] = 1., "handR" => w[14] = 1., "back" => w[2] = 1., "chest" => { let n = pente(1.375, 1.45, y); w[2] = (1. - n) as f32; w[3] = n as f32; } _ => {
            let jupe = genre == "skirt"; let (mut m, mut t) = (0., 0.); if !jupe && genre != "noarm" { let (q, a) = self.cote(x, y, z); t = a; m = if self.homme { let k = pente(0.10, 0.45, t); pente(mel(-0.075, -0.022, k), mel(0.060, 0.03, k), q) * pente(0.055, 0.175, x.abs()) } else { pente(-0.022, 0.03, q) * pente(0.075, 0.12, x.abs()) }; }
            if m > 0. { let f = pente(0.86, 1.14, t); let h = pente(1.9, 2., t); w[5 + droite] = (m * (1. - f)) as f32; w[6 + droite] = (m * f * (1. - h)) as f32; w[7 + droite] = (m * f * h) as f32; }
            let b = 1. - m; if b > 0. { let (s, c, n, h) = (pente(0.97, 1.09, y), pente(1.10, 1.24, y), pente(1.36, 1.43, y), pente(1.465, 1.505, y)); let l = if jupe { pente(0.86, 0.3, y) * 0.42 } else { pente(0.93, 0.80, y) }; for (i, v) in [(1. - s) * (1. - l), s * (1. - c), c * (1. - n), n * (1. - h), h].into_iter().enumerate() { w[i] += (b * v) as f32; }
                if l > 0. { let (r, k, f) = if jupe { (pente(-0.16, 0.16, x), 0., 0.) } else { (pente(-0.012, 0.012, x), pente(0.535, 0.455, y), pente(0.10, 0.06, y)) }; let q = if f > 0. { let (s, c) = libm::sincos(0.11); pente(0.075, 0.11, (x.abs() - PIED[0]) * s + (z - PIED[2]) * c) } else { 0. }; for (r, o) in [(r, 0), (1. - r, 7)] { let g = b * l * r; for (i, v) in [1. - k, k * (1. - f), f * (1. - q), f * q].into_iter().enumerate() { w[8 + i + o] += (g * v) as f32; } } } }
        } }
        let (mut i4, mut w4) = ([0f32; 4], [0f32; 4]); let mut s = 0f64; for k in 0..4 { let mut b = 0; for i in 1..19 { if w[i] > w[b] { b = i; } } i4[k] = if w[b] > 0. { b as f32 } else { 0. }; w4[k] = w[b].max(0.); s += w4[k] as f64; w[b] = -1.; } if s > 0. { for v in &mut w4 { *v = (*v as f64 / s) as f32; } } (i4, w4)
    }
    /// de combien un point s'écarte quand la silhouette s'arrondit
    pub fn rondeur(&self, x: f64, y: f64, z: f64, genre: &str) -> P {
        match genre { "head" => return if y > 1.45 { let f = pente(1.66, 1.57, y) * pente(-0.03, 0.05, z) * 0.085; [x * f, 0., (z - 0.02) * f * 0.3] } else { [0.; 3] }, "headfix" | "foot" | "toeflat" | "handR" | "hair" => return [0.; 3], "back" => return [0., 0., -0.10 * self.gros.en(1.2)], "skirt" => { let g = self.gros.en(y.max(0.9)); let f = if y < 0.9 { mel(1., 0.55, b01((0.9 - y) / 0.8)) } else { 1. }; return [x * g * f, 0., (z - self.z.en(y)) * g * f * 1.05]; } _ => {} }
        let mut o = [0.; 3]; let s = if x < 0. { -1. } else { 1. }; let (m, t) = if genre == "noarm" || genre == "chest" { (0., 0.) } else { let (q, t) = self.cote(x, y, z); (pente(-0.022, 0.03, q) * pente(0.075, 0.12, x.abs()), t) };
        if m > 0. { let k = 0.34 * pente(2., 1.6, t); let (a, b, u) = if t < 1. { (self.bras, self.coude, t) } else { (self.coude, self.main, b01(t - 1.)) }; let c: P = std::array::from_fn(|i| mel(a[i], b[i], u)); o = [m * k * (x - s * c[0]) + m * s * 0.008, m * k * (y - c[1]), m * k * (z - c[2])]; }
        let b = 1. - m; let l = pente(0.94, 0.80, y); if b <= 0. { return o; } let g = self.gros.en(y) * b * (1. - l) * pente(1.5, 1.42, y); o[0] += x * g; o[2] += (z - self.z.en(y)) * g * if z > 0. { 1.12 } else { 1. };
        if l > 0. { let t = Self::jambe(y) / 2.; let lx = mel(0.066, PIED[0], t); let p = pente(0.03, 0.10, y); let k = b * l * mel(0.27, 0.22, t) * p; o[0] += k * (x - s * lx) + b * l * s * 0.017 * p; o[2] += k * z; } o
    }
    /// distance au crâne, sans visage ni oreilles
    pub fn crane(x: f64, y: f64, z: f64) -> f64 { let x = (x * x + 1.8e-5).sqrt(); let (y, z) = (y - TETE[1], z - TETE[2]); smin(ell(x, y - 0.034, z + 0.014, 0.103, 0.108, 0.117), ell(x, y + 0.030, z - 0.014, 0.082, 0.090, 0.083), 0.05) }
    /// une coupe prête à bouger avec le squelette
    pub fn articuler(&self, g: &Coupe, genre: &str) -> Forme {
        let n = g.n(); let cheveux = genre == "hair"; let (mut si, mut sw, mut mo, mut ap) = (Vec::with_capacity(n * 4), Vec::with_capacity(n * 4), Vec::with_capacity(n * 3), g.pos.clone()); let (s, c) = libm::sincos(AA);
        for i in 0..n { let [x, y, z] = g.p(i); if cheveux { let t = (pente(1.44, 1.22, y) * 0.85) as f32; si.extend([4., 2., 0., 0.]); sw.extend([1. - t, t, 0., 0.]); mo.extend([0.; 3]); continue; } let (a, b) = self.tenue(x, y, z, genre); si.extend(a); sw.extend(b); mo.extend(self.rondeur(x, y, z, genre).map(|v| v as f32));
            // les motifs s'alignent sur la manche
            if genre == "body" && x.abs() > 0.1 && y > 0.7 { let m = pente(-0.01, 0.03, self.cote(x, y, z).0); if m > 0. { let q = x.signum(); let (dx, dy) = (x.abs() - self.bras[0], y - self.bras[1]); ap[i * 3] = (x + m * q * (dx * c + dy * s - dx)) as f32; ap[i * 3 + 1] = (y + m * (-dx * s + dy * c - dy)) as f32; } } }
        let mut a: HashMap<String, Attribut> = HashMap::new(); let mut met = |k: &str, pas: usize, v: Vec<f32>| { a.insert(k.into(), Attribut { pas, ex: false, v }); };
        if cheveux { met("aT", 3, meches(g)); } met("position", 3, g.pos.clone()); met("normal", 3, g.nor.clone()); met("uv", 2, g.uv.clone()); met("aP", 3, ap); met("aSh", 1, g.sh.clone()); met("aTip", 1, g.tip.clone()); met("skinIndex", 4, si); met("skinWeight", 4, sw); met("zMorphe", 3, mo); let mut f = Forme::default(); f.attributs = a; f.indices = g.idx.clone(); f.mesurer(); f
    }
}
/// la direction de la mèche en chaque point
fn meches(g: &Coupe) -> Vec<f32> { let mut t = vec![0f64; g.n() * 3]; let u = |i: usize, k: usize| g.uv[i * 2 + k] as f64; for c in g.idx.chunks_exact(3) { let (a, q, r) = (c[0] as usize, c[1] as usize, c[2] as usize); let (u1, v1, u2, v2) = (u(q, 0) - u(a, 0), u(q, 1) - u(a, 1), u(r, 0) - u(a, 0), u(r, 1) - u(a, 1)); let k = if u1 * v2 - u2 * v1 < 0. { -1. } else { 1. }; let (pa, pq, pr) = (g.p(a), g.p(q), g.p(r)); for j in 0..3 { let d = k * ((pr[j] - pa[j]) * u1 - (pq[j] - pa[j]) * u2); t[a * 3 + j] += d; t[q * 3 + j] += d; t[r * 3 + j] += d; } } t.chunks_exact(3).flat_map(|v| { let l = hyp(v[0], v[1], v[2]); let l = if l == 0. { 1. } else { l }; [(v[0] / l) as f32, (v[1] / l) as f32, (v[2] / l) as f32] }).collect() }
/// le talon lève la cheville d'autant
pub fn talon(a: f64) -> f64 { let (s, c) = libm::sincos(a); let (dy, dz) = (POINTE[1] - PIED[1], POINTE[2] - PIED[2]); -(dy * c - dz * s) + dy }

/// là où pousse la barbe
pub fn duvet(x: f64, y: f64) -> bool { static H: OnceLock<Courbe> = OnceLock::new(); let h = H.get_or_init(|| Courbe::de(&[[0., -0.0445], [0.020, -0.0455], [0.034, -0.060], [0.050, -0.066], [0.066, -0.050], [0.080, -0.018], [0.10, 0.004]])); (y - h.en(x)).max(0.0105 - hyp(x * 0.40, y + 0.0720, 0.)) < 0. }

/* ── Les cheveux sous un chapeau ── */
type Bord = fn(f64, f64, f64) -> f64; const LIBRE: f64 = f64::INFINITY; const Y: f64 = TETE[1]; const Z: f64 = TETE[2];
/// au-dessus du bord d'un chapeau posé à la hauteur `y0`, penché de `k`
fn coiffe(e: f64, y0: f64, k: f64, y: f64, z: f64) -> f64 { let d = (y - Y) - y0 - k * (z - Z); if d > -0.012 { e } else if d > -0.05 { e + (-0.012 - d) * 1.6 } else { LIBRE } }
/// sous un serre-tête
fn arc(e: f64, z0: f64, p: f64, l: f64, y: f64, z: f64) -> f64 { let d = ((z - Z) - z0 - p * (y - Y - 0.02)).abs(); if y > Y - 0.02 { e + (d - l).max(0.) * 3.2 } else { LIBRE } }
/// sous un cercle posé tout autour
fn cercle(e: f64, l: f64, y0: f64, k: f64, y: f64, z: f64) -> f64 { let d = ((y - Y) - y0 - k * (z - Z)).abs(); if d < 0.05 { e + (d - l).max(0.) * 1.6 } else { LIBRE } }
/// l'épaisseur de cheveux que laisse chaque chapeau
pub fn chapeau(id: &str) -> Option<Bord> { Some(match id {
    "bonnet" => |_, y, z| coiffe(0.017, 0.046, 0.28, y, z), "casquette" => |_, y, z| coiffe(0.015, 0.055, 0.10, y, z), "paille" => |_, y, z| coiffe(0.015, 0.062, 0.05, y, z), "capeline" => |_, y, z| coiffe(0.015, 0.058, 0.1, y, z), "beret" => |_, y, z| coiffe(0.013, 0.068, 0.25, y, z),
    "bandeau" => |_, y, z| arc(0.012, 0.022, -0.1, 0.02, y, z),
    "noeud" => |_, y, z| arc(0.012, 0.022, -0.1, 0.008, y, z),
    "tiare" => |_, y, z| arc(0.012, 0.034, -0.15, 0.008, y, z),
    "microcasque" => |_, y, z| arc(0.012, -0.005, 0., 0.008, y, z),
    "corail" => |_, y, z| arc(0.012, 0.03, -0.15, 0.01, y, z),
    "cygned" => |_, y, z| arc(0.012, 0.02, -0.12, 0.01, y, z),
    "grandesfleurs" => |_, y, z| arc(0.012, 0.01, -0.1, 0.022, y, z),
    "chat" | "lapin" | "citrouilleb" | "coeursst" | "renneb" | "antennes" | "berlingotb" => |_, y, z| arc(0.012, 0.010, -0.05, 0.008, y, z),
    "noelb" => |_, y, z| coiffe(0.015, 0.056, 0.24, y, z),
    "toque" => |_, y, z| coiffe(0.015, 0.066, 0.12, y, z),
    "tricorne" => |_, y, z| coiffe(0.013, 0.064, 0.12, y, z),
    "hautforme" => |_, y, z| coiffe(0.013, 0.062, 0.05, y, z),
    "borsalino" => |_, y, z| coiffe(0.013, 0.06, 0.08, y, z),
    "canotier" => |_, y, z| coiffe(0.013, 0.064, 0.05, y, z),
    "gavroche" => |_, y, z| coiffe(0.013, 0.058, 0.16, y, z),
    "bandana" => |_, y, z| coiffe(0.008, 0.046, 0.2, y, z),
    "rubanbrode" => |_, y, z| coiffe(0.013, 0.062, 0.05, y, z),
    "couronne" => |_, y, z| cercle(0.015, 0.014, 0.078, 0.22, y, z),
    "etoilesc" => |_, y, z| cercle(0.015, 0.008, 0.078, 0.22, y, z),
    "royale" => |_, y, z| cercle(0.012, 0.016, 0.085, 0.1, y, z),
    "laurier" => |_, y, z| cercle(0.013, 0.012, 0.078, 0.22, y, z),
    "noue" => |_, y, z| cercle(0.01, 0.012, 0.066, 0.22, y, z),
    "sorcier" => |_, y, z| { let m = coiffe(0.013, 0.066, 0.12, y, z); if m == LIBRE { m } else { m * 0.3 - 0.004 * pente(0.09, 0.15, y - Y) } },
    "cacheoreilles" => |x, y, z| if x.abs() > 0.07 && (y - Y + 0.015).abs() < 0.06 && (z - Z).abs() < 0.06 { 0.010 } else { arc(0.012, -0.005, 0., 0.010, y, z) },
    "casque" => |x, y, z| if x.abs() > 0.07 && (y - Y + 0.012).abs() < 0.055 && (z - Z).abs() < 0.055 { 0.010 } else { arc(0.012, -0.005, 0., 0.012, y, z) },
    "pointu" => |x, y, z| if y > Y + 0.06 && hyp(x - 0.02, z - Z - 0.004, 0.) < 0.085 { 0.010 } else { LIBRE },
    "peigne" => |x, y, z| { let d = hyp(x - 0.094, y - Y - 0.062, z - Z - 0.020); if d < 0.06 { 0.010 } else if d < 0.1 { 0.010 + (d - 0.06) * 1.5 } else { LIBRE } },
    "nemes" => |_, y, z| if y > Y - 0.02 { coiffe(0.010, 0.030, 0.10, y, z) } else { LIBRE },
    "perruque" => |_, _, _| 0.004,
    _ => return None }) }
/// aplatit la chevelure sous un chapeau, et la dégage des oreilles quand il y a des boucles
pub fn aplatir(g: &mut Coupe, bord: Option<Bord>, oreilles: bool) { for p in g.pos.chunks_exact_mut(3) { let (mut x, mut y, mut z) = (p[0] as f64, p[1] as f64, p[2] as f64);
    if oreilles { let (h, e, a) = (y - Y, (z - Z + 0.004).abs(), x.abs()); let w = pente(0.05, 0.02, e) * pente(-0.17, -0.11, h) * pente(0.03, -0.012, h); if w > 0. && a > 0.07 { x = x.signum() * mel(a, a.min(0.0985 + (a - 0.0985) * 0.12), w); } }
    if let Some(b) = bord { let m = b(x, y, z); if m < LIBRE { let mut d = Corps::crane(x, y, z); if d > m { let m = m * (0.72 + 0.28 * m / d); for _ in 0..5 { if d <= m { break; } let (u, v, w) = (x, y - Y - 0.02, z - Z); let s = (1. - (d - m) / hyp(u, v, w)).max(0.3); x = u * s; y = Y + 0.02 + v * s; z = Z + w * s; d = Corps::crane(x, y, z); } } } }
    p.copy_from_slice(&[x as f32, y as f32, z as f32]); } }
#[cfg(test)] mod essais { use super::*; use serde_json::Value;
    fn n(v: &Value) -> Vec<f64> { v.as_array().unwrap().iter().map(|v| v.as_f64().unwrap()).collect() }
    /// mêmes os, même rondeur, mêmes cheveux aplatis que les formules d'origine : FROUFROU_TEMOINS=dossier de temoins.mjs
    #[test] fn le_corps_est_le_meme() { let Ok(d) = std::env::var("FROUFROU_TEMOINS") else { return }; let v: Value = serde_json::from_str(&std::fs::read_to_string(d + "/corps.json").unwrap()).unwrap(); let (mut a, mut b, mut e) = (0f64, 0f64, 0f64);
        for s in v["S"].as_array().unwrap() { let c = corps(s["m"].as_str().unwrap()); let g = s["g"].as_str().unwrap(); let p = n(&s["p"]); let (i, w) = c.tenue(p[0], p[1], p[2], g); let (i0, w0) = (n(&s["i"]), n(&s["w"])); let part = |i: &[f64], w: &[f64]| { let mut o = [0f64; 19]; for k in 0..4 { o[i[k] as usize] += w[k]; } o }; let (x, y) = (part(&i.map(|v| v as f64), &w.map(|v| v as f64)), part(&i0, &w0)); let q = (0..19).map(|k| (x[k] - y[k]).abs()).fold(0., f64::max); if q > 1e-3 { println!("{g} {p:?} {i:?} {w:?} / {i0:?} {w0:?}"); } a = a.max(q); let o = c.rondeur(p[0], p[1], p[2], g); for (x, y) in o.iter().zip(n(&s["o"])) { b = b.max((x - y).abs()); } }
        for r in v["R"].as_array().unwrap() { let mut g = Coupe { pos: n(&r["p"]).iter().map(|v| *v as f32).collect(), ..Default::default() }; aplatir(&mut g, chapeau(r["id"].as_str().unwrap()), r["ear"].as_bool().unwrap()); let q = g.pos.iter().zip(n(&r["q"])).map(|(x, y)| (*x as f64 - y).abs()).fold(0., f64::max); if q > 1e-4 { println!("{} {q}", r["id"]); } e = e.max(q); }
        for c in v["chapeaux"].as_array().unwrap() { assert_eq!(chapeau(c[0].as_str().unwrap()).is_some(), c[1].as_bool().unwrap(), "{}", c[0]); }
        println!("os {a:.6}, rondeur {b:.6}, chapeaux {e:.6}"); assert!(a < 1e-3 && b < 1e-5 && e < 1e-4); }
}
