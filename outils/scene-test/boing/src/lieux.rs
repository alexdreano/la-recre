//! Les trois lieux : leur lumière, leur ciel, ce qui y bouge tout seul. Le reste du décor est dans le relevé.
use libm::{cos, sin}; use std::f64::consts::PI; use vivant::*;
pub struct Reglages { pub haut: &'static str, bas: &'static str, sol: &'static str, astre: V, trans: f64, soleil: V, pub flou: f64, pub eclat: f64, pub sat: f64, pub ombre: &'static str, pub expo: f64, pub poudre: [&'static str; 4] }
pub const REGLAGES: [Reglages; 3] = [
    Reglages { haut: "#b4dcff", bas: "#ffe9bf", sol: "#ffd898", astre: V(-0.5, 0.42, -1.), trans: 1.15, soleil: V(-10., 10.5, -5.5), flou: 3.2, eclat: 0.6, sat: 1.02, ombre: "#1c4a5c", expo: 1.03, poudre: ["#7fc241", "#5b9a32", "#a5d65a", "#8a6a44"] },
    Reglages { haut: "#c9c4ea", bas: "#ffcf9f", sol: "#ffc98e", astre: V(0.42, 0.2, -1.), trans: 1.3, soleil: V(10., 9.5, -7.), flou: 3.4, eclat: 0.75, sat: 1.05, ombre: "#4a2a5a", expo: 1.02, poudre: ["#ffc2d2", "#ffffff", "#ffe06a", "#8a4a34"] },
    Reglages { haut: "#7f8cff", bas: "#ff9ad0", sol: "#ffe0c0", astre: V(-0.42, 0.34, -1.), trans: 1., soleil: V(-9., 13., 3.), flou: 2.6, eclat: 1., sat: 1.05, ombre: "#2a1a78", expo: 1.05, poudre: ["#ffd98a", "#ff9ae0", "#8ff0ff", "#ffffff"] },
];
struct Filante { n: N, k: R, t: f64, a: f64, v: f64 }
pub struct Lieux { sol: Vec<N>, vise: Vec<N>, u: [R; 7], fumee: Vec<(N, Vec<Mat>)>, astres: Vec<(N, f64)>, fil: Vec<Filante>, /// les étoiles qui flottent autour d'un trou du dernier lieu
    flottent: Vec<Option<N>>, cran: f64 }
impl Lieux {
    pub fn nouveaux(m: &Monde, d: &mut De, leger: bool) -> Lieux {
        let l = |s: &str| (0..3).map(|i| m.n(&format!("lieux.{i}.{s}"))).collect::<Vec<_>>(); let u = ["uT", "uH", "uHaut", "uBas", "uSol", "uAstre", "uTrans"].map(|n| m.partage(&format!("U.{n}")));
        Lieux { sol: l("sol"), vise: l("vise"), u, fumee: m.liste("lieux.1.vie.fumee").into_iter().zip(m.liste_mats("lieux.1.vie.mats")).collect(), astres: m.liste("lieux.2.vie.A").into_iter().map(|n| (n, m[n].p.1)).collect(), fil: m.liste("lieux.2.vie.fil").into_iter().enumerate().map(|(i, n)| Filante { n, k: m.partage(&format!("lieux.2.vie.k.{i}")), t: d.entre(1., 5.), a: 0., v: 0. }).collect(), flottent: (0..18).map(|k| m.cherche(&format!("t.{k}.autour.g"))).collect(), cran: 26. / if leger { 1024. } else { 2048. } }
    }
    pub fn entrer(&self, m: &mut Monde, l: usize) { let r = &REGLAGES[l]; for (i, c) in [(2, r.haut), (3, r.bas), (4, r.sol)] { m.mettre(self.u[i], &teinte(c)); } let a = r.astre.unit(); m.mettre(self.u[5], &[a.0, a.1, a.2]); m.mettre(self.u[6], &[r.trans]); }
    pub fn hauteur(&self, m: &mut Monde, h: f64) { m.mettre(self.u[1], &[h]); }
    /// la lumière suit la balle, par petits pas pour que les ombres ne tremblent pas
    pub fn vivre(&mut self, m: &mut Monde, d: &mut De, l: usize, n: usize, t: f64, dt: f64, vise: V) {
        m.mettre(self.u[0], &[t]); let z = REGLAGES[l].soleil.unit(); let x = V(0., 1., 0.).croix(z).unit(); let y = z.croix(x); let p = self.cran; let o = x * ((vise.dot(x) / p).round() * p) + y * ((vise.dot(y) / p).round() * p) + z * vise.dot(z); m[self.vise[l]].p = o; m[self.sol[l]].p = o + z * 34.;
        if l == 1 { for (i, (h, a)) in self.fumee.iter().enumerate() { let i = i as f64; let u = (t * 0.16 + i / 4.) % 1.; m[*h].p = V(-10. + 4.9 + u * 0.8 + 0.4 * sin(u * 7. + i), 4. + u * 4.5, -29.6); m[*h].taille(1.6 + u * 3.4); for a in a { m.regler(*a, "opacity", &[0.3 * sin(u * PI)]); } } }
        if l == 2 {
            for (i, (n, y)) in self.astres.iter().enumerate() { m[*n].r.1 = t * 0.08 * if i % 2 > 0 { 1. } else { -1. }; m[*n].p.1 = y + 0.3 * sin(t * 0.4 + i as f64 * 2.); }
            for f in &mut self.fil { f.t -= dt; if f.t < 0. { f.t = d.entre(3., 8.); m[f.n].p = V(d.entre(-25., 25.), d.entre(12., 22.), -60.); f.a = d.entre(-0.7, -0.35); m[f.n].r.2 = f.a; f.v = 1.; } if f.v > 0. { f.v -= dt * 0.9; m[f.n].p += V(cos(f.a), sin(f.a), 0.) * (34. * dt); m.mettre(f.k, &[sin(f.v.max(0.) * PI)]); } }
            if let Some(g) = self.flottent[n] { m[g].p.1 = 0.15 * sin(t * 0.9); }
        }
    }
}
/// la piste d'un trou : drapeau, étoile à attraper, biscuits qui flottent, plateaux qui tournent
pub struct Vue { trou: N, drapeau: N, etoile: N, suivre: Vec<N>, maneges: Vec<N>, perce: R, leve: f64, /// depuis quand l'étoile est prise ; 0 : pas encore
    pub pris: f64 }
impl Vue {
    pub fn nouvelle(m: &Monde, n: usize) -> Vue { let c = |s: &str| format!("t.{n}.piste.{s}"); Vue { trou: m.n(&c("trou")), drapeau: m.n(&c("drapeau")), etoile: m.n(&c("etoile")), suivre: m.liste(&c("suivre")), maneges: m.liste(&c("maneges")), perce: m.partage("uTrou"), leve: 0., pris: 0. } }
    pub fn vivre(&mut self, m: &mut Monde, tr: &crate::physique::Trou, t: f64, dt: f64, proche: bool) {
        for (n, p) in self.suivre.iter().zip(tr.pistes.iter().filter_map(|p| p.bouge)) { m[*n].p = p(t).into(); } for (n, q) in self.maneges.iter().zip(&tr.maneges) { m[*n].r.1 = -q.w * t; }
        let [x, z, y] = tr.place(t); m[self.trou].p = V(x, y, z); m.mettre(self.perce, &[x, z, crate::physique::TROU, y]); self.leve += (proche as i32 as f64 - self.leve) * amorti(dt, 7.); m[self.drapeau].p.1 = self.leve * 1.5;
        if self.pris > 0. { self.pris += dt; } let u = b01(self.pris / 0.7); let e = tr.etoile; let o = &mut m[self.etoile]; o.vu = u < 1.; o.p = V(e[0], e[1] + if tr.vole { 0. } else { 0.5 } + sin(t * 2.2) * 0.07 + u * 1.6, e[2]); o.r.1 = t * 1.8 + u * 12.; o.taille(1.05 + sin(u * PI) * 0.7 - u * 0.9);
    }
}
