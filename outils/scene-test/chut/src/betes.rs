//! Les gestes des animaux : Squatteur Black, le chien en bonnet de nuit, les robots aspirateurs et les perroquets. Leurs corps viennent du relevé ; tout avance vers +z.
use crate::maison::Maison; use libm::{cos, exp, sin}; use std::f64::consts::PI; use vivant::*;
type P4 = [f64; 4]; const HAUT: V = V(0., 1., 0.); const COTE: V = V(1., 0., 0.); const DEVANT: V = V(0., 0., 1.);
fn k(dt: f64, v: f64) -> f64 { 1. - exp(-dt * v) } fn vers(v: &mut f64, but: f64, k: f64) { *v += (but - *v) * k; } fn oui(b: bool) -> f64 { b as u8 as f64 }
/// un corps souple et son pelage
struct Corde { t: Tuyau, f: Vec<usize> }
impl Corde {
    fn nouvelle(m: &mut Monde, nom: &str, n: usize, k: usize, repere: V) -> Corde { let f = ["m", "poil"].into_iter().filter_map(|q| m.cherche(&format!("{nom}.{q}"))).collect::<Vec<_>>().into_iter().map(|n| m.maille(n).forme).collect(); Corde { t: Tuyau { n, k, repere }, f } }
    fn forme(&self, m: &mut Monde, s: &[P4]) { match self.f[..] { [a, b] if a != b => { let [a, b] = m.formes.get_disjoint_mut([a, b]).unwrap(); self.t.verser(s, &mut [a, b]); } _ => self.t.verser(s, &mut [&mut m.formes[self.f[0]]]) } }
}

/* ── Le chat ── */
const BANDEAUX: [&str; 5] = ["#ff3f6e", "#12b8c4", "#ff8a1f", "#8a5bff", "#2fc46a"]; const LPAT: f64 = 0.198;
/// ce que fait le chat. `saut` : de 0 à 1, ou -1
#[derive(Clone, Copy, Default)] pub struct Allure { pub v: f64, pub saut: f64, pub assis: f64, pub tapi: f64, pub peur: f64, pub regard: f64, pub haut: f64, pub virage: f64, pub etourdi: bool, pub sommeil: f64, pub malin: bool }
pub struct Chat { pub g: N, corps: N, tete: N, tronc: Corde, m_tronc: N, queue: Corde, pat: Vec<Corde>, pans: Vec<Corde>, oreilles: Vec<N>, yeux: Vec<(N, N)>, pile: N, fant: Vec<N>, bandeau: Vec<Mat>, bis: Vec<(N, f64)>, l: Allure, pas: f64, bond: f64, cligne: f64, tq: f64, mou: f64, t: f64, ra: f64, inc: f64 }
impl Chat {
    pub fn nouveau(m: &mut Monde, de: &mut De) -> Chat {
        let c = |m: &mut Monde, n: &str, a, b, r| Corde::nouvelle(m, &format!("chat.{n}"), a, b, r); let mut s = Chat { g: m.n("chat.g"), corps: m.n("chat.corps"), tete: m.n("chat.tete"), tronc: c(m, "tronc", 26, 18, HAUT), m_tronc: m.n("chat.tronc.m"), queue: c(m, "queue", 20, 10, HAUT), pat: (0..4).map(|i| c(m, &format!("pat.{i}"), 20, 14, COTE)).collect(), pans: (0..2).map(|i| c(m, &format!("pans.{i}"), 10, 6, HAUT)).collect(), oreilles: m.liste("chat.oreilles"), yeux: (0..2).map(|i| (m.n(&format!("chat.yeux.{i}.o")), m.n(&format!("chat.yeux.{i}.p")))).collect(), pile: m.n("chat.pile"), fant: m.liste("chat.fant"), bandeau: m.mats("chat.bmat"), bis: vec![], l: Allure { assis: 1., ..Default::default() }, pas: 0., bond: 0., cligne: 2., tq: 0., mou: 0., t: de.entre(0., 9.), ra: 0., inc: 0. }; s.nouer(m, de); s
    }
    /// un bandeau d'une autre couleur
    pub fn nouer(&mut self, m: &mut Monde, de: &mut De) { let c = teinte(BANDEAUX[(de.un() * 5.) as usize % 5]); for b in &self.bandeau { m.regler(*b, "diffuse", &c); } }
    /// sa silhouette, à travers les meubles
    pub fn fantome(&self, m: &mut Monde, vu: bool) { for f in &self.fant { m[*f].vu = vu; } }
    pub fn biscuits(&mut self, m: &mut Monde, maison: &Maison, n: usize) { while self.bis.len() > n { let (b, _) = self.bis.pop().unwrap(); m.oter(b); } while self.bis.len() < n { let b = maison.objet(m, "biscuit", self.pile); m[b].taille(0.); for x in m.descendants(b) { m[x].rang = 2.; } self.bis.push((b, 0.)); } }
    pub fn pose(&mut self, m: &mut Monde, dt: f64, e: &Allure, de: &mut De) {
        self.t += dt; let t = self.t; let k = |v| k(dt, v); let va = (e.v / 4.4).min(1.); if e.v > 0.05 { self.pas += dt * (5. + e.v * 3.1); } { let p = &mut self.l; for (a, b, v) in [(&mut p.assis, e.assis, 9.), (&mut p.tapi, e.tapi, 9.), (&mut p.peur, e.peur, 12.), (&mut p.regard, e.regard, 7.), (&mut p.haut, e.haut, 7.), (&mut p.sommeil, e.sommeil, 5.)] { vers(a, b, k(v)); } }
        let p = self.l; let a = p.assis; let b = p.tapi * (1. - a); let sj = if e.saut >= 0. { sin(e.saut.min(1.) * PI) } else { 0. }; vers(&mut self.bond, sj, k(25.)); let j = self.bond;
        let trot = va * (1. - j); let f = self.pas; let rebond = sin(f * 2.) * 0.022 * trot; let souffle = sin(t * 2.2) * 0.006; let ballot = sin(f * 2. - 1.1) * 0.016 * trot; let haut = 0.335 - b * 0.085 + rebond; let ond = sin(f) * 0.035 * trot; let d = p.sommeil;
        // colonne : croupe, reins, épaules, encolure ; assis, la croupe descend et la poitrine se redresse
        let cy = mel(haut, 0.17, a) + j * 0.02 - d * 0.02; let ey = mel(haut + 0.02 - b * 0.03, 0.43, a) - d * 0.22; let cz = mel(-0.36 - j * 0.1, -0.24, a); let ez = mel(0.2 + j * 0.1, 0.06 + d * 0.12, a); let pente = if e.saut >= 0. { (e.saut - 0.5) * -0.55 } else { 0. }; vers(&mut self.inc, pente, k(18.));
        let l = 1.1 + a * 0.16; m[self.m_tronc].e.0 = l; m[self.fant[0]].e.0 = l; m[self.corps].r.0 = -self.inc; m[self.corps].p.1 = 0.;
        self.tronc.forme(m, &[[ond * -0.6, cy, cz - 0.13, 0.], [ond * -0.6, cy + 0.012, cz - 0.115, 0.15], [-ond, cy + 0.012 + a * 0.06, cz + 0.02, 0.226 + a * 0.075], [0., mel((cy + ey) / 2. + j * 0.03 - b * 0.006 - 0.012 + ballot, 0.275, a) - d * 0.04, mel(-0.06, -0.07, a), 0.243 + souffle * 1.6 + a * 0.055], [ond, ey, ez, 0.203 + souffle + a * 0.02], [ond, ey + 0.05 + a * 0.05, ez + 0.13 - a * 0.07, 0.155], [ond * 0.6, ey + 0.09 + a * 0.08, ez + 0.19 - a * 0.09, 0.1], [ond * 0.6, ey + 0.1 + a * 0.09, ez + 0.2 - a * 0.09, 0.]]);
        // pattes : avant droite et arrière gauche ensemble
        let amp = 0.1 + va * 0.11; for (i, (x, hx, hy, hz)) in [(-0.12, -0.125, ey - 0.05, ez - 0.02 + a * 0.12), (0.12, 0.125, ey - 0.05, ez - 0.02 + a * 0.12), (-0.13 - a * 0.15, -0.125 - a * 0.07, cy - 0.02 + a * 0.07, cz + 0.03 + a * 0.1), (0.13 + a * 0.15, 0.125 + a * 0.07, cy - 0.02 + a * 0.07, cz + 0.03 + a * 0.1)].into_iter().enumerate() {
            let av = i < 2; let ph = f + if i == 0 || i == 3 { 0. } else { PI }; let q = if e.v > 0.05 { 1. - j } else { 0. }; let mut y = 0.035 + cos(ph).max(0.) * (0.05 + va * 0.06) * q; let mut z = hz + sin(ph) * amp * q; if j > 0.02 { let w = if av { mel(0.3, 0.24, e.saut) } else { mel(-0.34, -0.06, e.saut.max(0.)) }; z = mel(z, hz + w, j); y = mel(y, if av { 0.2 + if e.saut < 0.5 { 0.08 } else { -0.08 } } else { 0.12 }, j); }
            let g = genou(V(hx, hy, hz), V(x, y, z), LPAT * if av { 0.86 } else { 0.98 }, if av { -1. } else { 1. }); self.pat[i].forme(m, &[[hx * 0.55, hy + 0.05 - a * 0.05, hz - a * 0.1, 0.], [hx * 0.75, hy + 0.03 - a * 0.05, hz - a * 0.06, if av { 0.095 } else { 0.125 }], [g.0, g.1, g.2, if av { 0.072 } else { 0.086 }], [x, y + 0.035, z - 0.01, 0.062], [x, y + 0.012, z + 0.045, 0.068], [x, y + 0.002, z + 0.095, 0.046], [x, y, z + 0.115, 0.]]);
        }
        // queue : basse quand il se faufile, en l'air quand il trotte, en goupillon quand il a peur
        let gr = 0.054 * (1. + p.peur * 1.5); let leve = mel(mel(0.55, 0.1, b), 1.25, va * (1. - b)) + p.peur * 0.6 - j * 0.3; let (mut x, mut y, mut z) = (0., cy + 0.03, cz - 0.1); let mut a2 = if a > 0.5 { 0. } else { leve * 0.4 }; let mut q: Vec<P4> = vec![];
        for i in 0..9 { let u = i as f64 / 8.; let w = sin(t * (2. + p.peur * 9.) - i as f64 * 0.75) * (0.12 + u * 0.3) * (1. - p.peur * 0.5); let a1; if a > 0.5 { a1 = PI - (0.25 + u * 2.1) + w * 0.5; y = mel(y, 0.05, 0.5); } else { a1 = PI + w * 0.55; a2 = leve * (0.4 + u * 0.9) + w * 0.25 - if u > 0.7 { 0.5 } else { 0. } * (1. - b); } q.push([x, y, z, match i { 0 => 0., 7 => gr * 0.85, 8 => 0., _ => gr }]); let l = 0.088; let ca = if a > 0.5 { 1. } else { cos(a2) }; x += sin(a1) * l * ca; z += cos(a1) * l * ca; if a <= 0.5 { y += sin(a2) * l; } }
        let r = q[0]; q.insert(1, [r[0], r[1], r[2] - 0.01, gr]); self.queue.forme(m, &q);
        // tête : elle reste stable pendant la marche, comme un vrai chat
        let ra = if e.v > 0.1 { 0. } else { sin(t * 0.45) * 0.22 * a * (1. - d) }; vers(&mut self.ra, ra, k(3.)); let hy = mel(haut + 0.24 - b * 0.1 - rebond * 0.8, 0.75, a) - d * 0.36; let hz = mel(0.42 + j * 0.08, 0.13 + d * 0.18, a); let (e1, e2) = if e.etourdi { (sin(t * 7.) * 0.12, cos(t * 7.) * 0.22) } else { (0., 0.) }; let h = &mut m[self.tete]; h.p = V(ond * 0.4, hy, hz); h.r = V(-p.haut * 0.5 + self.inc * 0.7 + d * 0.35 + e1, p.regard + self.ra, sin(t * 0.7) * 0.05 * a + e2 + d * 0.12);
        self.cligne -= dt; if self.cligne < 0. { self.cligne = de.entre(1.8, 5.); } let fe = if d > 0.5 { 0.06 } else if e.etourdi { 0.5 } else if self.cligne < 0.13 { 0.08 } else if e.malin { 0.72 } else { 1. }; for (o, pu) in &self.yeux { vers(&mut m[*o].e.1, fe, k(30.)); let s = mel(0.72, 1.25, b01(p.peur + if e.v < 0.1 { 0.25 } else { 0. })); m[*pu].e = V(s * (0.75 + p.peur * 0.25), s * 1.1, 0.4); }
        for (o, s) in self.oreilles.iter().zip([-1., 1.]) { m[*o].r = V(-0.12 - p.peur * 0.5 - b * 0.15, s * 0.35, -s * (0.24 + p.peur * 0.55 + if sin(t * 1.7 + s) > 0.985 { 0.25 } else { 0. })); }
        // pans du bandeau
        vers(&mut self.mou, e.v, k(5.)); let mou = self.mou; for (i, c) in self.pans.iter().enumerate() { let s = if i > 0 { 1. } else { -1. }; let (mut x, mut y, mut z) = (0., hy + 0.06, hz - 0.28); let b = -0.9 + (mou / 4.).min(1.) * 0.95 + j * 0.5; let l: Vec<P4> = (0..5).map(|n| { let u = n as f64; let r = [x, y, z, if n == 4 { 0.034 } else { 0.028 + u * 0.004 }]; let w = sin(t * (3. + mou * 2.4) - u * 1.1 + i as f64) * (0.15 + mou * 0.06); x += s * 0.035 + w * 0.05; y += sin(b + w * 0.6) * 0.075; z -= cos(b + w * 0.6) * 0.075; r }).collect(); c.forme(m, &l); }
        // les biscuits se balancent sur le dos
        m[self.pile].p = V(ond, mel((cy + ey) / 2. + 0.228, 0.5, a) + j * 0.03, mel(-0.08, -0.24, a)); m[self.pile].r.0 = -a * 0.3; vers(&mut self.tq, borne(e.virage, -5., 5.), k(5.)); for (i, (n, bt)) in self.bis.iter_mut().enumerate() { let i = i as f64; *bt = (*bt + dt * 4.).min(1.); let o = &mut m[*n]; o.taille(*bt * (1. + 0.3 * sin(*bt * PI))); o.p = V(self.tq * 0.0012 * i * i + sin(t * 5. + i * 0.6) * 0.004 * i * (0.4 + va), 0.03 + i * 0.062, -(va * 0.006 * i * i).min(0.15)); o.r = V(sin(i * 2.1) * 0.07, i * 1.7, cos(i * 1.7) * 0.07); }
    }
}

/* ── Le chien : il ronfle, une bulle au bout de la truffe ── */
#[derive(Clone, Copy, Default)] pub struct Humeur { pub v: f64, pub dort: bool, pub oeil: f64, pub regard: f64, pub surprise: f64, pub ecoute: f64, pub fache: bool, pub renifle: bool, pub langue: f64, pub joie: bool }
struct Oeil { p: N, l: N, c: N, o: f64 }
pub struct Chien { pub g: N, tete: N, tronc: Corde, queue: Corde, pat: Vec<Corde>, oreilles: Vec<(Corde, f64)>, bon: Corde, pom: N, yeux: Vec<Oeil>, langue: N, bulle: N, t: f64, d: f64, pas: f64, reg: f64, px: f64, pv: f64, lang: f64, bb: f64 }
impl Chien {
    pub fn nouveau(m: &mut Monde, de: &mut De) -> Chien { let c = |m: &mut Monde, n: &str, a, b, r| Corde::nouvelle(m, &format!("chien.{n}"), a, b, r); let g = m.n("chien.g"); m[g].vu = true; Chien { g, tete: m.n("chien.tete"), tronc: c(m, "tronc", 24, 20, HAUT), queue: c(m, "queue", 10, 10, HAUT), pat: (0..4).map(|i| c(m, &format!("pat.{i}"), 20, 12, COTE)).collect(), oreilles: (0..2).map(|i| (c(m, &format!("oreilles.{i}"), 14, 14, DEVANT), 0.)).collect(), bon: c(m, "bon", 22, 18, HAUT), pom: m.n("chien.pom"), yeux: (0..2).map(|i| { let n = |q: &str| m.n(&format!("chien.yeux.{i}.{q}")); Oeil { p: n("p"), l: n("l"), c: n("c"), o: 0. } }).collect(), langue: m.n("chien.langue"), bulle: m.n("chien.bulle"), t: de.entre(0., 9.), d: 1., pas: 0., reg: 0., px: 0., pv: 0., lang: 0., bb: 0.06 } }
    pub fn pose(&mut self, m: &mut Monde, dt: f64, e: &Humeur) {
        self.t += dt; let t = self.t; let k = |v| k(dt, v); vers(&mut self.d, oui(e.dort), k(if e.dort { 4. } else { 13. })); vers(&mut self.reg, e.regard, k(9.)); let d = self.d; let va = (e.v / 3.5).min(1.); if e.v > 0.05 { self.pas += dt * (5. + e.v * 2.5); } let f = self.pas; let s = sin(t * 1.9); let rb = sin(f).abs() * 0.1 * va; let br = s * 0.03 * d;
        let h = mel(0.62, 0.36, d) + rb; let c2 = sin(f) * 0.09 * va; let cz = mel(-0.46, -0.42, d); let ez = mel(0.36, 0.3, d);
        self.tronc.forme(m, &[[0., h - c2, cz - 0.3, 0.], [0., h - c2, cz - 0.27, 0.2], [0., h - c2, cz - 0.02, 0.33 + br * 0.5], [0., h + 0.02, -0.06, 0.335 + br], [0., h + c2, ez, 0.33 + br * 0.5], [0., h + c2 + 0.08 - d * 0.1, ez + 0.22, 0.25], [0., h + c2 + 0.14 - d * 0.14, ez + 0.36, 0.16], [0., h + c2 + 0.15 - d * 0.14, ez + 0.4, 0.]]);
        for (i, (x, hz)) in [(-0.2, ez + 0.02), (0.2, ez + 0.02), (-0.22, cz), (0.22, cz)].into_iter().enumerate() { let av = i < 2; let ph = f + if av { 0. } else { PI * 0.8 } + (i % 2) as f64 * 0.5; let y = 0.06 + cos(ph).max(0.) * 0.16 * va; let z = hz + if e.v > 0.05 { sin(ph) * (0.1 + 0.22 * va) } else { 0. }; let a = V(x * 0.9, h - 0.12, hz); let p = V(mel(x, x * 1.55, d), mel(y, 0.16, d), mel(z, hz + if av { 0.42 } else { 0.3 }, d)); let mut g = genou(a, p, 0.34, if av { -1. } else { 1. }); g.1 = mel(g.1.max(0.14), 0.22, d); g.0 = mel(g.0, p.0 * 1.1, d);
            self.pat[i].forme(m, &[[a.0, a.1 + 0.1, a.2, 0.], [a.0, a.1 + 0.06, a.2, 0.15], [g.0 + (p.0 - a.0) * 0.2, g.1, g.2, 0.12], [p.0, p.1 + 0.06, p.2 - 0.02, 0.1], [p.0, p.1 + 0.025, p.2 + 0.06, 0.112], [p.0, p.1 + 0.01, p.2 + 0.15, 0.08], [p.0, p.1, p.2 + 0.19, 0.]]); }
        let w = sin(t * if e.joie { 16. } else { 5. }) * if e.joie { 0.7 } else { 0.25 } * (1. - d * 0.8); let mut l = vec![[0., h + 0.1, cz - 0.2, 0.], [0., h + 0.1, cz - 0.22, 0.08]]; for i in 1..5 { let u = i as f64; l.push([sin(w * u * 0.4) * u * 0.11, mel(h + 0.1 + u * 0.11, 0.24, d), cz - 0.22 - u * mel(0.06, 0.12, d), match i { 4 => 0., 3 => 0.105, _ => 0.085 }]); } self.queue.forme(m, &l);
        let su = e.surprise; let q = &mut m[self.tete]; q.p = V(0., mel(1.02 + rb * 0.7, 0.46 + br, d) + su * 0.12, mel(0.74, 0.8, d)); q.r = V(mel(-0.05, 0.1, d) + if e.renifle { 0.45 + sin(t * 14.) * 0.06 } else { 0. } - su * 0.2, self.reg, d * 0.14 + sin(t * 0.8) * 0.02);
        // yeux : fermés quand il dort, un seul s'ouvre de temps en temps
        for (i, y) in self.yeux.iter_mut().enumerate() { let but = if e.dort { if i == 1 { e.oeil } else { 0. } } else { 1. }; vers(&mut y.o, but, k(16.)); m[y.l].r.0 = mel(1.62, -0.35 + if e.fache { 0.5 } else { 0. }, y.o); m[y.c].vu = y.o < 0.25; let p = &mut m[y.p]; p.vu = y.o > 0.2; p.p.0 = borne(self.reg, -0.4, 0.4) * 0.06; p.taille(if su > 0.3 { 0.7 } else { 1.15 }); }
        for ((c, a), s) in self.oreilles.iter_mut().zip([-1., 1.]) { vers(a, 0.15 + va * 0.55 + su * 0.9 + e.ecoute * 0.9, k(10.)); let a = *a; let y = 0.2; let b = sin(f * 2. + s) * 0.2 * va; c.forme(m, &[[s * 0.25, y + 0.03, -0.04, 0.], [s * 0.28, y + 0.03, -0.04, 0.07], [s * (0.37 + a * 0.09), y - 0.03 + a * 0.09 + b * 0.1, -0.02, 0.1], [s * (0.4 + a * 0.2), y - 0.18 + a * 0.22 + b * 0.2, 0., 0.125], [s * (0.39 + a * 0.27), y - 0.33 + a * 0.36 + b * 0.3, 0.02, 0.11], [s * (0.38 + a * 0.3), y - 0.42 + a * 0.43 + b * 0.3, 0.02, 0.]]); }
        self.pv += ((-e.v * 0.05 - 0.12 - self.px) * 60. - self.pv * 7.) * dt; self.px += self.pv * dt; let q = self.px; let tx = 0.3 + sin(t * 1.3) * 0.02; self.bon.forme(m, &[[0., 0.16, -0.05, 0.3], [0., 0.2, -0.055, 0.325], [0., 0.25, -0.06, 0.31], [0.02, 0.4, -0.09, 0.245], [0.1, 0.54, -0.16 + q * 0.25, 0.17], [tx * 0.72, 0.54, -0.24 + q * 0.6, 0.105], [tx + 0.06, 0.4 + rb, -0.3 + q, 0.05], [tx + 0.1, 0.32 + rb, -0.31 + q, 0.02]]); m[self.pom].p = V(tx + 0.1, 0.26 + rb, -0.31 + q);
        vers(&mut self.lang, e.langue, k(12.)); let l = &mut m[self.langue]; l.vu = self.lang > 0.1; l.e = V(0.8, 0.28, 1.5 * self.lang + sin(t * 18.) * 0.3 * self.lang);
        if e.dort && e.oeil <= 0.3 { vers(&mut self.bb, 0.06 + (s * 0.5 + 0.5) * 0.17, k(8.)); } else { self.bb = 0.; } let b = self.bb; let l = &mut m[self.bulle]; l.vu = b > 0.02; l.taille(b.max(0.0001)); l.p = V(-0.06 - b * 0.35, -0.03 + b * 0.3, 0.5 + b * 0.9);
    }
}

/* ── Le robot aspirateur : deux gros yeux de lumière et un gyrophare ── */
pub struct Robot { pub g: N, c: N, oe: Vec<N>, brosses: Vec<N>, lueurs: Vec<Vec<Mat>>, gyro: Vec<Mat>, t: f64, cl: f64 }
impl Robot {
    pub fn nouveau(m: &Monde, i: usize, de: &mut De) -> Robot { let n = |q: &str| format!("ro.{i}.{q}"); Robot { g: m.n(&n("g")), c: m.n(&n("c")), oe: m.liste(&n("oe")), brosses: m.liste(&n("brosses")), lueurs: m.liste_mats(&n("lueurs")), gyro: m.mats(&n("gyro")), t: de.entre(0., 9.), cl: 2. } }
    pub fn pose(&mut self, m: &mut Monde, dt: f64, f: bool, vu: f64, de: &mut De) {
        self.t += dt; let t = self.t; for (b, s) in self.brosses.iter().zip([-9., 9.]) { m[*b].r.1 += dt * s; } self.cl -= dt; if self.cl < 0. { self.cl = de.entre(1.5, 4.); }
        let c = teinte(if f { "#ff5a5a" } else if vu > 0.15 { "#ffd23f" } else { "#9ffcff" }); for (o, s) in self.oe.iter().zip([-0.55, 0.55]) { m[*o].e.1 = if self.cl < 0.12 { 0.15 } else if f { 0.8 } else { 1.15 }; m[*o].r.2 = if f { s } else { 0. }; } for l in self.lueurs.iter().flatten() { m.regler(*l, "diffuse", &c); }
        let g = teinte(if f { if sin(t * 14.) > 0. { "#ff3b4e" } else { "#ffd0d0" } } else if vu > 0.15 { "#ffd23f" } else { "#8ffff0" }); for l in &self.gyro { m.regler(*l, "diffuse", &g); } m[self.c].p.1 = sin(t * 11.).abs() * if f { 0.03 } else { 0.006 }; m[self.c].r.2 = if f { sin(t * 21.) * 0.03 } else { 0. };
    }
}

/* ── Le perroquet sur son perchoir : il tourne la tête et crie s'il voit le chat ── */
pub struct Perroquet { pub g: N, oiseau: N, tete: N, ailes: Vec<N>, yeux: Vec<(N, N)>, t: f64, cr: f64 }
impl Perroquet {
    pub fn nouveau(m: &Monde, i: usize, de: &mut De) -> Perroquet { let n = |q: &str| format!("pe.{i}.{q}"); Perroquet { g: m.n(&n("g")), oiseau: m.n(&n("oiseau")), tete: m.n(&n("tete")), ailes: m.liste(&n("ailes")), yeux: (0..2).map(|k| (m.n(&n(&format!("yeux.{k}.o"))), m.n(&n(&format!("yeux.{k}.p"))))).collect(), t: de.entre(0., 9.), cr: 0. } }
    /// `a` : de combien il a tourné la tête
    pub fn pose(&mut self, m: &mut Monde, dt: f64, a: f64, crie: bool, vu: f64) {
        self.t += dt; let t = self.t; vers(&mut self.cr, oui(crie), k(dt, 14.)); let cr = self.cr; let o = &mut m[self.oiseau]; o.r.1 = a * 0.55; o.p.1 = 1.12 + sin(t * 13.).abs() * 0.1 * cr + sin(t * 2.) * 0.008; m[self.tete].r = V(cr * -0.25 + sin(t * 26.) * 0.12 * cr, a * 0.45, sin(t * 1.1) * 0.1 * (1. - cr));
        for (w, s) in self.ailes.iter().zip([-1., 1.]) { m[*w].r.2 = s * (0.08 + cr * (1.3 + sin(t * 30.) * 0.7)); } let s = mel(if vu > 0.15 { 0.8 } else { 1.1 }, 0.55, cr); for (o, p) in &self.yeux { m[*o].taille(1. + cr * 0.35); m[*p].taille(s); }
    }
}
