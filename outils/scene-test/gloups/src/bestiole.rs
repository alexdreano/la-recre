//! La chenille, sa tête et le papillon. Elle suit la grille, mais son corps glisse sur une courbe continue.
use libm::{atan2, cos, exp, sin}; use std::f64::consts::PI; use vivant::*;
/// deux rayures, petits pois, bottines, pompons
pub struct Palette { pub a: &'static str, pub b: &'static str, pub pois: &'static str, pub bottes: &'static str, pub pompon: &'static str }
const fn p(a: &'static str, b: &'static str, pois: &'static str, bottes: &'static str, pompon: &'static str) -> Palette { Palette { a, b, pois, bottes, pompon } }
pub const PALETTES: [Palette; 6] = [p("#ff6f61", "#ffd9c2", "#2fb8c9", "#2a5fc4", "#2fb8c9"), p("#4aa8ff", "#e6f3ff", "#ff6fa8", "#f04a7e", "#ff86b6"), p("#a273f2", "#f3e2ff", "#ffa63d", "#ff7a2f", "#ffb347"), p("#ff85bd", "#fff0f7", "#6a5cf0", "#5a4de0", "#7d72ff"), p("#1fbfb8", "#e2fff8", "#ff6a5a", "#e8453f", "#ff7f6e"), p("#ff9440", "#fff0da", "#a04ae0", "#7a35c4", "#b165ee")];
const ESP: f64 = 0.47;
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Face { Ok, Joie, Acide, Dodo, Peur, Ko }
/// un fruit avalé, qui descend le long du corps
#[derive(Clone, Copy)] pub struct Bosse { pub s: f64, pub c: [f64; 3], pub f: f64 }
/// l : longueur ; dist : chemin parcouru ; cap : direction de la tête, sinon celle du corps ; vers : combien elle se tourne vers nous ; ko : temps depuis le choc ; pique : là où elle s'est mordue
#[derive(Clone, Copy)] pub struct Allure { pub l: f64, pub dist: f64, pub dec: [f64; 2], pub cap: Option<f64>, pub vers: f64, pub tz: f64, pub ry: f64, pub bouche: f64, pub s: V, pub acide: f64, pub ko: f64, pub pique: f64 }
pub const ALLURE: Allure = Allure { l: 3., dist: 0., dec: [0.; 2], cap: None, vers: 0.3, tz: 0., ry: 0., bouche: 0., s: V(1., 1., 1.), acide: 0., ko: 0., pique: 0. };
struct Oeil { p: N, paup: N, v: N }
pub struct Tete { pub g: N, t: N, bouche: N, sourire: N, museau: N, yeux: Vec<Oeil>, ant: Vec<N>, peau: Vec<Mat>, clair: Vec<Mat>, pomp: Vec<Mat>, pub face: Face, b: f64, bl: f64, pe: f64 }
fn peindre(m: &mut Monde, l: &[Mat], c: &str) { let c = teinte(c); for a in l { m.regler(*a, "diffuse", &c); } }
impl Tete {
    fn nouvelle(m: &Monde, de: &str) -> Tete { let n = |x: &str| m.n(&format!("{de}.tete.{x}")); let a = |x: &str| m.mats(&format!("{de}.tm.{x}")); Tete { g: n("g"), t: n("t"), bouche: n("bouche"), sourire: n("sourire"), museau: n("museau"), yeux: (0..2).map(|i| Oeil { p: n(&format!("yeux.{i}.p")), paup: n(&format!("yeux.{i}.paup")), v: n(&format!("yeux.{i}.v")) }).collect(), ant: (0..2).map(|i| n(&format!("ant.{i}"))).collect(), peau: a("peau"), clair: a("clair"), pomp: a("pomp"), face: Face::Ok, b: 0., bl: 0., pe: 0. } }
    fn peint(&self, m: &mut Monde, p: &Palette) { peindre(m, &self.peau, p.a); peindre(m, &self.clair, p.b); peindre(m, &self.pomp, p.pompon); }
    fn maj(&mut self, m: &mut Monde, dt: f64, t: f64, bo: f64, ry: f64) {
        let k = amorti(dt, 20.); let e = self.face; self.b += (match e { Face::Ko => 0.55, Face::Joie => 0.5, Face::Acide => 0.16, _ => bo } - self.b) * k; let b = self.b; { let o = &mut m[self.bouche]; o.e = V(if e == Face::Acide { 0.45 } else { 0.35 + b * 0.85 }, (b * 1.25).max(0.02), 0.5 + b * 0.5); o.vu = b > 0.06; } m[self.sourire].vu = b <= 0.06; m[self.museau].e.1 = 0.74 + b * 0.22;
        let clin = t % 3.4 < 0.12 || (t + 1.3) % 7.1 < 0.1; let f = match e { Face::Acide => 0.82, Face::Dodo => 0.56, Face::Joie => 0., _ => clin as i32 as f64 }; self.bl += (f - self.bl) * if clin { 1. } else { k }; self.pe += (if e == Face::Peur { 0.72 } else { 1. } - self.pe) * k;
        for (i, y) in self.yeux.iter().enumerate() { m[y.paup].r.0 = -PI * 0.5 + self.bl * PI * 0.88; let o = &mut m[y.v]; o.vu = e == Face::Ko; o.r.2 = -t * 5. * if i > 0 { 1. } else { -1. }; let o = &mut m[y.p]; o.vu = e != Face::Ko; o.r = V(0., ry, 0.); o.taille(self.pe); }
        for (i, a) in self.ant.iter().enumerate() { let i = i as f64; let o = &mut m[*a]; o.r.2 = sin(t * 5. + i * 2.) * 0.1; o.r.0 = sin(t * 6.3 + i) * 0.12 - if e == Face::Peur { 0.5 } else { 0. }; }
    }
}
pub struct Chenille { pub g: N, pub tete: Tete, corps: N, pois: N, bottes: N, m_pois: Vec<Mat>, pal: usize, pub cap: f64 }
impl Chenille {
    pub fn nouvelle(m: &mut Monde) -> Chenille { Chenille { g: m.n("chen.g"), tete: Tete::nouvelle(m, "chen"), corps: m.n("chen.lots.corps"), pois: m.n("chen.lots.pois"), bottes: m.n("chen.lots.bottes"), m_pois: m.mats("chen.m.pois"), pal: 0, cap: 0. } }
    pub fn peint(&mut self, m: &mut Monde, pal: usize) { self.pal = pal; let p = &PALETTES[pal]; self.tete.peint(m, p); peindre(m, &self.m_pois, p.pois); }
    /// `ch(s)` : où passe le corps, à la distance s derrière la tête
    pub fn maj(&mut self, m: &mut Monde, dt: f64, t: f64, ch: &dyn Fn(f64) -> [f64; 2], bosses: &[Bosse], o: &Allure) {
        let ko = o.ko; let sonne = ko > 0.; let k0 = if sonne { 1. - 0.42 * exp(-2.6 * ko) * cos(8.5 * ko).abs() * (ko * 14.).min(1.) } else { 1. }; let s0 = if sonne { -0.34 * sin((ko / 0.16).min(1.) * PI) + 0.22 * (ko / 0.3).min(1.) } else { 0. };
        let saut = |s: f64| if sonne { sin((ko * 7. - s * 1.1).clamp(0., PI * 3.)).max(0.) * 0.75 * exp(-0.9 * (ko - s * 0.16).max(0.)) } else { 0. }; let q = |s: f64| { let p = ch((s0 + s * k0).max(-0.4)); let w = exp(-s.max(0.) * 1.3); [p[0] + o.dec[0] * w, p[1] + o.dec[1] * w] };
        let (h, h2) = (q(0.), q(0.35)); self.cap = o.cap.unwrap_or(atan2(h[0] - h2[0], h[1] - h2[1])); if sonne { let e = 0.25 - self.cap; let d = atan2(sin(e), cos(e)); let u = b01((ko - 0.45) / 0.5); self.cap += d * u * u * 0.92; } // sonnée, elle se tourne vers nous
        let cap = self.cap; { let n = &mut m[self.tete.g]; n.p = V(h[0], 0.54 + saut(0.) * 0.6 + sin(o.dist * 5.) * 0.018, h[1]); n.r = V(0., cap, 0.); } { let n = &mut m[self.tete.t]; n.r = V(o.vers * cos(cap), 0., o.vers * sin(cap) + o.tz + if sonne { sin(ko * 9.) * 0.22 * exp(-ko * 0.7) } else { 0. }); n.e = o.s; } // la tête se tourne un peu vers nous, sauf de tout près
        let pal = &PALETTES[self.pal]; let (ca, cb, cb2) = (teinte(pal.a), teinte(pal.b), teinte(pal.bottes)); let (mut np, mut nb, mut n) = (0, 0, 0); let max = m.maille(self.corps).combien(); let nombre = ((o.l + 0.12 - 0.4) / ESP).floor() as i64 + 2; let e3 = |p: V, r: V, e: V| composer(p, euler(r, *b"XYZ"), e);
        for i in 0..nombre.clamp(0, max as i64) as usize {
            let fi = i as f64; let s = 0.46 + fi * ESP; let vie = b01((o.l + 0.12 - s) / ESP + 1.); if vie <= 0.02 { break; } let (p, a, b) = (q(s), q(s - 0.15), q(s + 0.15)); let y = atan2(a[0] - b[0], a[1] - b[1]); let (cy, sy) = (cos(y), sin(y)); let mut r = (0.375 + 0.03 * sin(fi * 0.9)) * (1. - 0.3 * b01(1. - (o.l - s) / 1.6)) * vie; let mut c = if i % 2 > 0 { cb } else { ca };
            for e in bosses { let u = (s - e.s) / 0.5; let w = exp(-u * u); r *= 1. + 0.5 * w * e.f; c = melc(c, e.c, w * 0.7); } if o.acide > 0. { r *= 1. + sin(t * 60. + fi * 2.) * 0.05 * o.acide; } if o.pique > 0. && (s - o.pique).abs() < 0.7 { c = melc(c, [1.; 3], 0.5 + 0.5 * sin(t * 30.)); }
            let onde = sin(o.dist * 4.4 - s * 3.1); let yy = r * 0.98 + 0.07 + onde.max(0.) * 0.05 + saut(s); let g = m.maille(self.corps); g.poser(n, &e3(V(p[0], yy, p[1]), V(0., y, 0.), V(r * 1.02, r * (1. + onde * 0.03), r * 0.9))); g.teindre(n, c); n += 1;
            if i % 2 == 0 { for d in [-1., 1.] { let g = m.maille(self.pois); if np < g.combien() { g.poser(np, &e3(V(p[0] + cy * d * r * 0.42, yy + r * 0.86, p[1] - sy * d * r * 0.42), V(0., y, -d * 0.45), V(r * 0.2, r * 0.1, r * 0.2))); np += 1; } } }
            if i % 2 == 1 || o.l < 1. { for d in [-1., 1.] { let f = o.dist * 8. + fi * 1.2 + if d > 0. { PI } else { 0. }; let (x, z) = (d * r * 0.92, sin(f) * 0.12); let g = m.maille(self.bottes); if nb < g.combien() { let k = 0.135 * vie; g.poser(nb, &e3(V(p[0] + cy * x + sy * z, 0.1 * vie + cos(f).max(0.) * 0.07 + saut(s) * 1.1, p[1] - sy * x + cy * z), V(if sonne { 0.5 } else { 0. }, y + d * 0.25, 0.), V(k, k, k))); g.teindre(nb, cb2); nb += 1; } } }
        }
        m.maille(self.corps).nombre = n; m.maille(self.pois).nombre = np; m.maille(self.bottes).nombre = nb; self.tete.maj(m, dt, t, o.bouche, o.ry);
    }
}
pub struct Papillon { pub g: N, tete: Tete, ailes: Vec<N>, corps: Vec<Mat>, clair: Vec<Mat>, mats: Vec<Vec<Mat>> }
impl Papillon {
    pub fn nouveau(m: &mut Monde) -> Papillon { Papillon { g: m.n("pap.g"), tete: Tete::nouvelle(m, "pap"), ailes: m.liste("pap.ailes"), corps: m.mats("pap.m.corps"), clair: m.mats("pap.m.clair"), mats: m.liste_mats("pap.matA") } }
    pub fn peint(&mut self, m: &mut Monde, pal: usize) { let p = &PALETTES[pal]; self.tete.peint(m, p); peindre(m, &self.corps, p.a); peindre(m, &self.clair, p.b); for (j, l) in self.mats.iter().enumerate() { let i = m.textures["ailes"][pal * 2 + j]; for a in l { m.montrer(*a, "map", Some(i)); m.montrer(*a, "emissiveMap", Some(i)); } } }
    pub fn maj(&mut self, m: &mut Monde, dt: f64, t: f64, v: f64) { let a = sin(t * 17. * v) * 0.75 + 0.25; m[self.ailes[0]].r.2 = -a; m[self.ailes[1]].r.2 = a; self.tete.face = Face::Joie; self.tete.maj(m, dt, t, 0., 0.); }
}
