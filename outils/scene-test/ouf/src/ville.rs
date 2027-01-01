//! La ville et ses quatre heures : matin frais, après-midi doré, couchant rose, nuit étoilée. La rue est faite de tronçons qui se replacent devant le camion.
use libm::sin; use std::f64::consts::PI; use vivant::*;
/// d'un secours au suivant
pub const PAS: f64 = 26.;
type C = [f64; 3];
struct Heure { haut: &'static str, clair: &'static str, bas: &'static str, mont: &'static str, sol: &'static str, hemi: (&'static str, &'static str, f64), lampe: (&'static str, f64, C), contre: (&'static str, f64), nuit: f64, astre: [f64; 2], brume: (&'static str, f64, f64), eclat: f64, sat: f64, ombre: &'static str }
const HEURES: [Heure; 4] = [
    Heure { haut: "#2f86ea", clair: "#97d6ff", bas: "#fff1d2", mont: "#6fa6d8", sol: "#fff0c4", hemi: ("#d8ecff", "#b8b08a", 1.15), lampe: ("#fff0cf", 3., [-8., 11., 9.]), contre: ("#ffd9b8", 0.5), nuit: 0., astre: [-0.5, 0.34], brume: ("#e2f1fb", 40., 150.), eclat: 0.42, sat: 1.14, ombre: "#2c4a86" },
    Heure { haut: "#2f7fe6", clair: "#8fccf2", bas: "#ffd08c", mont: "#b98fb0", sol: "#ffcf73", hemi: ("#ffeedd", "#c99a6e", 1.1), lampe: ("#ffca80", 3.4, [-11., 8., 8.]), contre: ("#b8c8ff", 0.6), nuit: 0.02, astre: [-0.44, 0.24], brume: ("#ffe0b4", 38., 145.), eclat: 0.5, sat: 1.18, ombre: "#5a3560" },
    Heure { haut: "#4a4fd0", clair: "#ff96b0", bas: "#ffc089", mont: "#8a5fb8", sol: "#ff9f5e", hemi: ("#dcdcff", "#a87a90", 1.2), lampe: ("#ffb780", 3., [-11., 6.5, 8.]), contre: ("#9fb0ff", 0.85), nuit: 0.3, astre: [-0.36, 0.15], brume: ("#ffb79c", 36., 140.), eclat: 0.66, sat: 1.12, ombre: "#4a2660" },
    Heure { haut: "#0f1762", clair: "#3038a6", bas: "#7f66d8", mont: "#262a7c", sol: "#cfdcff", hemi: ("#96a4ff", "#5c4a92", 1.4), lampe: ("#b0c4ff", 1.75, [7., 12., 9.]), contre: ("#ff9f6a", 0.7), nuit: 1., astre: [0.34, 0.42], brume: ("#4f4ab8", 38., 140.), eclat: 0.85, sat: 1.12, ombre: "#18125a" },
];
pub struct Ville { voute: N, hemi: N, sol: N, solv: N, contre: N, contrev: N, chaud: N, terre: N, bord: N, rives: Vec<N>, faits: Vec<N>, lampes: Vec<Vec<Mat>>, u: [R; 8], uech: R, uo: R, airs: Vec<[C; 4]>, scene: usize, a: usize, b: usize, t: f64, vit: f64, sale: bool, dir: C, pub nuit: f64, pub eclat: f64, pub sat: f64, pub ombre: C }
impl Ville {
    pub fn trouver(m: &Monde, scene: usize) -> Ville { let n = |a: &str| m.n(&format!("ville.{a}")); let p = |a: &str| m.partage(a); let faits = m.liste("ville.faits"); let airs = m.plus["airs"].as_array().map_or(vec![], |l| l.iter().map(|a| std::array::from_fn(|i| std::array::from_fn(|k| a[i][k].as_f64().unwrap_or(0.)))).collect());
        Ville { voute: n("voute"), hemi: n("hemi"), sol: n("sol"), solv: n("solv"), contre: n("contre"), contrev: n("contrev"), chaud: n("chaud"), terre: n("terre"), bord: n("bord"), rives: m.liste("ville.rives"), lampes: (0..faits.len()).map(|i| m.liste_mats(&format!("ville.lampes.{i}")).concat()).collect(), faits, u: [p("U.uHaut"), p("U.uClair"), p("U.uBas"), p("U.uSol"), p("ville.uMont"), p("U.uNuit"), p("U.uAstre"), p("U.uT")], uech: p("ville.uEch"), uo: p("ville.uO"), airs, scene, a: 0, b: 0, t: 1., vit: 1., sale: true, dir: [0., 1., 0.], nuit: 0., eclat: 0.5, sat: 1.12, ombre: [0.; 3] } }
    pub fn heure(&self) -> usize { self.b }
    /// passe à une autre heure, en `sec` secondes ; 0 : tout de suite
    pub fn vers(&mut self, h: usize, sec: f64) { if h == self.b && self.t >= 1. { return; } if sec > 0. { if self.t > 0.5 { self.a = self.b; } self.b = h; self.t = 0.; self.vit = 1. / sec; } else { self.a = h; self.b = h; self.t = 1.; } self.sale = true; }
    fn regler(&mut self, m: &mut Monde) {
        let (a, b, t) = (&HEURES[self.a], &HEURES[self.b], self.t); let num = |x: f64, y: f64| x + (y - x) * t; let mel = |x: &str, y: &str| melc(teinte(x), teinte(y), t);
        for (i, c) in [mel(a.haut, b.haut), mel(a.clair, b.clair), mel(a.bas, b.bas), mel(a.sol, b.sol), mel(a.mont, b.mont)].iter().enumerate() { m.mettre(self.u[i], c); } self.nuit = num(a.nuit, b.nuit); m.mettre(self.u[5], &[self.nuit]);
        // le soleil et la lune se couchent avant de changer de côté
        let s = if a.astre[0] * b.astre[0] < 0. { let q = if t < 0.5 { a.astre } else { b.astre }; [q[0], q[1] - 0.55 * sin((if t < 0.5 { t * 2.1 } else { (1. - t) * 2.1 }).min(1.) * PI / 2.)] } else { [num(a.astre[0], b.astre[0]), num(a.astre[1], b.astre[1])] }; let s = V(s[0], s[1], -1.).unit(); m.mettre(self.u[6], &[s.0, s.1, s.2]);
        let mut lampe = |n: N, c: C, sol: Option<C>, f: f64| { let l = m[n].lampe.as_mut().unwrap(); l.couleur = c; if let Some(s) = sol { l.sol = s; } l.force = f; }; lampe(self.hemi, mel(a.hemi.0, b.hemi.0), Some(mel(a.hemi.1, b.hemi.1)), num(a.hemi.2, b.hemi.2)); lampe(self.sol, mel(a.lampe.0, b.lampe.0), None, num(a.lampe.1, b.lampe.1)); lampe(self.contre, mel(a.contre.0, b.contre.0), None, num(a.contre.1, b.contre.1)); m[self.chaud].lampe.as_mut().unwrap().force = 26. * b01(self.nuit * 1.3 - 0.3);
        self.dir = std::array::from_fn(|k| num(a.lampe.2[k], b.lampe.2[k])); self.eclat = num(a.eclat, b.eclat); self.sat = num(a.sat, b.sat); self.ombre = mel(a.ombre, b.ombre);
        let s = &mut m.scenes[self.scene]; s.brume = Some((mel(a.brume.0, b.brume.0), num(a.brume.1, b.brume.1), num(a.brume.2, b.brume.2))); if let (Some(q), [x, y]) = (&mut s.air, [self.airs.get(self.a), self.airs.get(self.b)]) { if let (Some(x), Some(y)) = (x, y) { let c: [C; 4] = std::array::from_fn(|i| melc(x[i], y[i], t)); (q.haut, q.milieu, q.bas, q.terre) = (c[0], c[1], c[2], c[3]); } }
    }
    pub fn vivre(&mut self, m: &mut Monde, cam: &Camera, ech: f64, temps: f64, dt: f64) {
        m.mettre(self.u[7], &[temps]); m.mettre(self.uech, &[ech]); if self.t < 1. { self.t = (self.t + dt * self.vit).min(1.); self.sale = true; } if self.sale { self.regler(m); self.sale = false; } let x = cam.p.0;
        for n in &self.faits { m[*n].vu = false; } let c = (x / PAS).round() as i64; for k in c - 1..=c + 1 { let i = k.rem_euclid(3) as usize; let g = self.faits[i]; m[g].vu = true; m[g].p.0 = k as f64 * PAS; for (j, a) in self.lampes[i].iter().enumerate() { m.regler(*a, "opacity", &[self.nuit * (0.55 + 0.05 * sin(temps * 3. + j as f64 * 2.))]); } }
        let mr = b01((cam.p.2 - 13.) / 8.); for (i, g) in self.rives.iter().enumerate() { m[*g].vu = cam.aspect < 1. && mr > 0.; m[*g].p = V(((x / PAS).floor() + i as f64) * PAS, -4. * (1. - mr) * (1. - mr), 0.); }
        m[self.voute].p = cam.p; m[self.terre].p.0 = x; m[self.bord].p.0 = (x / 2.).round() * 2.; m.mettre(self.uo, &[x, 0., 0.]); m[self.solv].p = V(x, 3., 0.); m[self.sol].p = V(x + self.dir[0], 3. + self.dir[1], self.dir[2]); m[self.contrev].p = V(x, 3., 0.); m[self.contre].p = V(x - self.dir[0], 6., -9.); m[self.chaud].p = V(x + 1., 4.5, 4.);
    }
}
