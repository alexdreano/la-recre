//! Les cinq moments de la journée, un par lieu, et le ciel qui glisse de l'un à l'autre.
use crate::parcours::LONG; use vivant::*;
type C = [f64; 3];
/// ciel (haut, milieu, bas), montagnes, soleil, eau ; lumières et leur force ; directions ; neige et relief au loin, nuit, brume, reflets ; image finale
struct Moment { ciel: [&'static str; 6], hemi: (&'static str, &'static str, f64), lampe: (&'static str, f64, V), contre: (&'static str, f64), astre: V, neige: f64, pic: f64, nuit: f64, brume: [f64; 2], env: f64, eclat: f64, sat: f64, ombre: &'static str }
const AMB: [Moment; 5] = [
    Moment { ciel: ["#2f86e6", "#9fdcf2", "#ffe0ae", "#7fa3c8", "#ffd18a", "#2f9fb8"], hemi: ("#d8ecff", "#d89a68", 1.05), lampe: ("#ffd6a0", 3.5, V(-9., 12., 1.)), contre: ("#9fd0ff", 0.5), astre: V(-0.42, 0.3, -1.), neige: 0., pic: 0.1, nuit: 0., brume: [46., 172.], env: 0.6, eclat: 0.42, sat: 1.13, ombre: "#5a2f4c" },
    Moment { ciel: ["#1268dc", "#6cc4ff", "#d9f3ff", "#5f9fd0", "#fff0c8", "#0f8fb0"], hemi: ("#d2ecff", "#b8b49a", 1.2), lampe: ("#fff0d2", 3.5, V(7., 14., 2.)), contre: ("#8fd8ff", 0.5), astre: V(0.4, 0.5, -1.), neige: 0., pic: 0.25, nuit: 0., brume: [56., 180.], env: 0.7, eclat: 0.34, sat: 1.16, ombre: "#123f7c" },
    Moment { ciel: ["#5468d8", "#ff9aa0", "#ffca8a", "#a0608c", "#ffb060", "#c0708c"], hemi: ("#d9d0ff", "#a8886c", 1.35), lampe: ("#ffc088", 3.3, V(-11., 9., -2.)), contre: ("#a9a4ff", 0.75), astre: V(-0.3, 0.17, -1.), neige: 0., pic: 0.05, nuit: 0.08, brume: [44., 168.], env: 0.55, eclat: 0.5, sat: 1.12, ombre: "#5a214c" },
    Moment { ciel: ["#3548b8", "#b88ae6", "#ffb6c8", "#7a7fd0", "#ffb3a6", "#7f9fe0"], hemi: ("#d4d4ff", "#a08ad0", 1.12), lampe: ("#ffc2b4", 2.7, V(9., 11., 0.)), contre: ("#8fb4ff", 0.8), astre: V(0.36, 0.2, -1.), neige: 1., pic: 1., nuit: 0.42, brume: [42., 162.], env: 0.6, eclat: 0.62, sat: 1.14, ombre: "#2c2f86" },
    Moment { ciel: ["#0b1050", "#2b2c98", "#8a4fd0", "#2a2478", "#c8ceff", "#1c2478"], hemi: ("#a2a6ff", "#8a4f9c", 1.5), lampe: ("#bcc6ff", 1.9, V(-7., 13., 2.)), contre: ("#ff8fb4", 1.), astre: V(-0.3, 0.34, -1.), neige: 0., pic: 0.2, nuit: 1., brume: [48., 176.], env: 0.75, eclat: 0.8, sat: 1.14, ombre: "#1a1058" },
];
/// l'image finale : lueurs, couleurs, teinte des bords
#[derive(Clone, Copy)] pub struct Rendu { pub eclat: f64, pub sat: f64, pub ombre: C }
pub struct Ciel { ciel: [R; 6], nuit_: R, neige: R, pic: R, brume: R, astre: R, astre0: R, hemi: N, sol: N, contre: N, dome: N, airs: Vec<[C; 4]>, /// direction du soleil, de l'astre ; la nuit, de 0 à 1
    pub dir: V, pub vers_astre: V, pub nuit: f64 }
/// l'ambiance à la distance s : le lieu, le suivant, et la part du suivant
pub fn lieu_en(s: f64, depart: usize) -> (usize, usize, f64) { let j = (s.max(0.) / LONG) as usize; let q = s - j as f64 * LONG; let a = (depart + j) % 5; if q > LONG - 34. { (a, (a + 1) % 5, 0.5 * doux(LONG - 34., LONG, q)) } else if q < 34. && j > 0 { ((a + 4) % 5, a, 0.5 + 0.5 * doux(0., 34., q)) } else { (a, a, 0.) } }
fn autour(v: V, a: f64) -> V { qtourne(qaxe(V(0., 1., 0.), a), v) }
impl Ciel {
    pub fn nouveau(m: &Monde) -> Ciel { let u = |n: &str| m.partage(&format!("U.{n}")); let airs = crate::parcours::LIEUX.iter().map(|l| std::array::from_fn(|i| std::array::from_fn(|k| m.plus["airs"][l][i][k].as_f64().unwrap_or(0.)))).collect(); Ciel { ciel: ["uHaut", "uClair", "uBas", "uMont", "uSol", "uEau"].map(u), nuit_: u("uNuit"), neige: u("uNeige"), pic: u("uPic"), brume: u("uBrume"), astre: u("uAstre"), astre0: u("uAstre0"), hemi: m.n("hemi"), sol: m.n("sol"), contre: m.n("contre"), dome: m.n("ciel"), airs, dir: V(0., 1., 0.), vers_astre: V(0., 0., -1.), nuit: 0. } }
    /// rend le lieu du moment
    pub fn eclairer(&mut self, m: &mut Monde, scene: usize, s: f64, depart: usize, cap: f64, r: &mut Rendu) -> usize {
        let (a, b, k) = lieu_en(s, depart); let (x, y) = (&AMB[a], &AMB[b]); let c = |a: &str, b: &str| melc(teinte(a), teinte(b), k); let l = |a: f64, b: f64| mel(a, b, k); for i in 0..6 { m.mettre(self.ciel[i], &c(x.ciel[i], y.ciel[i])); } self.nuit = l(x.nuit, y.nuit); m.mettre(self.nuit_, &[self.nuit]); m.mettre(self.neige, &[l(x.neige, y.neige)]); m.mettre(self.pic, &[l(x.pic, y.pic)]); m.mettre(self.brume, &[l(x.brume[0], y.brume[0]), l(x.brume[1], y.brume[1])]);
        let v = x.astre.unit().vers(y.astre.unit(), k).unit(); m.mettre(self.astre0, &[v.0, v.1, v.2]); self.vers_astre = autour(v, cap); let v = self.vers_astre; m.mettre(self.astre, &[v.0, v.1, v.2]);
        { let h = m[self.hemi].lampe.as_mut().unwrap(); h.couleur = c(x.hemi.0, y.hemi.0); h.sol = c(x.hemi.1, y.hemi.1); h.force = l(x.hemi.2, y.hemi.2); } { let h = m[self.sol].lampe.as_mut().unwrap(); h.couleur = c(x.lampe.0, y.lampe.0); h.force = l(x.lampe.1, y.lampe.1); } { let h = m[self.contre].lampe.as_mut().unwrap(); h.couleur = c(x.contre.0, y.contre.0); h.force = l(x.contre.1, y.contre.1); }
        self.dir = autour(x.lampe.2.vers(y.lampe.2, k), cap * 0.6).unit(); r.eclat = l(x.eclat, y.eclat); r.sat = l(x.sat, y.sat); let ici = if k < 0.5 { a } else { b }; r.ombre = teinte(AMB[ici].ombre); let s = &mut m.scenes[scene]; s.force = l(x.env, y.env); if let Some(air) = &mut s.air { let [h, c, b, t] = self.airs[ici]; air.haut = h; air.milieu = c; air.bas = b; air.terre = t; } ici
    }
    /// le ciel suit l'œil et le cap ; la lampe du soleil suit le chemin
    pub fn placer(&self, m: &mut Monde, oeil: V, cap: f64, vise: V) { let d = &mut m[self.dome]; d.p = oeil; d.r = V(0., cap, 0.); m[self.sol].p = vise + self.dir * 42.; let v = self.vers_astre * 30.; m[self.contre].p = V(v.0, 9., v.2); }
}
