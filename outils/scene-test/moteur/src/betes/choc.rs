//! Ce qui ne doit pas se traverser, commun à tous les animaux sculptés : le corps en capsules, un bras qui en fait le tour, et de quoi montrer un écart sans à-coup.
use super::{bete::*, squelette::*};
use crate::geo::*;

/// une capsule dans le monde ; ses deux bouts peuvent avoir des grosseurs différentes
#[derive(Clone, Copy, Debug)] pub struct Capsule { pub a: V, pub b: V, pub r: f64, pub r2: f64 }
pub fn sur(a: V, b: V, p: V) -> f64 { let d = b - a; b01((p - a).dot(d) / d.dot(d).max(1e-12)) }
/// points les plus proches de deux segments : où sur le premier, où sur le second
fn proches(a: V, b: V, c: V, d: V) -> (f64, f64) {
    let (u, v, w) = (b - a, d - c, a - c); let (uu, uv, vv, uw, vw) = (u.dot(u).max(1e-12), u.dot(v), v.dot(v).max(1e-12), u.dot(w), v.dot(w)); let q = uu * vv - uv * uv;
    let mut s = if q > 1e-12 { b01((uv * vw - vv * uw) / q) } else { 0.5 }; let mut t = b01((uv * s + vw) / vv); s = b01((uv * t - uw) / uu); t = b01((uv * s + vw) / vv); (s, t)
}
/// distance entre surfaces (négative : elles se traversent) et direction où pousser la première
pub fn entre(p: &Capsule, q: &Capsule) -> (f64, V) {
    let (s, t) = proches(p.a, p.b, q.a, q.b); let d = p.a.vers(p.b, s) - q.a.vers(q.b, t); let l = d.long(); let n = if l > 1e-9 { d * (1. / l) } else { (p.b - p.a).croix(q.b - q.a).unit() }; (l - mel(p.r, p.r2, s) - mel(q.r, q.r2, t), n)
}
pub fn plus_pres(l: &[Capsule], f: impl Fn(&Capsule) -> (f64, V)) -> (f64, V) { let mut m = (9., HAUT); for c in l { let d = f(c); if d.0 < m.0 { m = d; } } m }
/// les volumes de choc, posés comme le squelette `o`. `defaire` : du repos à l'origine, os par os
pub fn capsules(volumes: &[Volume], defaire: &[Rep], o: &[Rep], garde: impl Fn(&str) -> bool) -> Vec<Capsule> { volumes.iter().filter(|v| garde(&v.quoi)).map(|v| { let q = o[v.os] * defaire[v.os]; Capsule { a: q * V::from(v.a), b: q * V::from(v.b), r: v.r, r2: v.r2 } }).collect() }

/// un écart montré en douceur : deux lissages à la suite, ni saut, ni cassure de vitesse. Une correction peut hésiter d'une image à l'autre, l'œil ne doit pas le voir
#[derive(Clone, Copy, Debug)] pub struct Adouci([V; 2]);
impl Default for Adouci { fn default() -> Self { Adouci([NUL; 2]) } }
impl Adouci {
    pub fn a(v: V) -> Adouci { Adouci([v; 2]) }
    pub fn vu(&self) -> V { self.0[1] }
    pub fn suivre(&mut self, but: V, k: f64) -> V { let m = &mut self.0; m[0] = m[0].vers(but, k); m[1] = m[1].vers(m[0], k); m[1] }
    /// on a montré autre chose : on repart de là
    pub fn caler(&mut self, v: V) { self.0[1] = v; self.0[0] = self.0[0].vers(v, 0.5); } }

const MARGE: f64 = 0.012;
/// de combien un bras entre dans le corps (négatif : il le traverse) : du milieu du bras au coude, puis jusqu'à la paume
pub fn jeu_du_bras(corps: &[Capsule], e: V, co: V, po: V) -> ((f64, V), (f64, V)) {
    let haut = Capsule { a: e.vers(co, 0.6), b: co, r: 0.048, r2: 0.046 }; let bas = Capsule { a: co, b: po + (po - co).unit() * 0.075, r: 0.046, r2: 0.041 }; (plus_pres(corps, |q| entre(&haut, q)), plus_pres(corps, |q| entre(&bas, q)))
}
/// ce que garde un bras d'une image à l'autre : l'écart de la main, et de combien le coude tourne autour de l'axe épaule-main
#[derive(Clone, Copy, Default, Debug)] pub struct Detour { main: Adouci, tour: Adouci }
impl Detour {
    /// le bras part de `e` vers `main`, le coude du côté `vers` : rend le coude, le poignet et le côté, une fois la main et l'avant-bras sortis du corps. `k` : ce qu'on rattrape à cette image, 1 pour tout de suite
    pub fn bras(&mut self, corps: &[Capsule], g: &Gabarit, e: V, main: V, vers: V, k: f64) -> (V, V, V) {
        let pose = |c: V, a: f64| { let u = (c - e).unit(); let v = vers.le_long(u); let v = if v.long() > 1e-6 { v.unit() } else { V(0., 0., 1.).le_long(u).unit() }; let w = v * libm::cos(a) + u.croix(v) * libm::sin(a); let (co, po) = pli(e, c, g.bras, g.avant, w); (co, po, w) };
        let libre = |c: V, a: f64| { let (co, po, _) = pose(c, a); let (haut, bas) = jeu_du_bras(corps, e, co, po); if haut.0 < bas.0 { haut } else { bas } };
        // la main d'abord : la paume et le poignet hors du corps
        let sortir = |mut c: V, a: f64| { for _ in 0..10 { let (co, po, _) = pose(c, a); let u = (po - co).unit(); let (d, n) = plus_pres(corps, |q| entre(&Capsule { a: po - u * 0.03, b: po + u * 0.075, r: 0.044, r2: 0.041 }, q)); if d >= MARGE { break; } c = po + n * (MARGE - d + 1e-4); } c };
        let avant = self.tour.vu().0; let mut c = sortir(main, avant); let (mut a, mut mieux) = (0., 1e9); for i in -20..=20 { let q = i as f64 * 0.12; let cout = q.abs() * 0.05 + (q - avant).abs() * 0.06 + (MARGE - libre(c, q).0).max(0.) * 40.; if cout < mieux { mieux = cout; a = q; } }
        for _ in 0..12 { let (d, n) = libre(c, a); if d > -0.003 { break; } let (_, po, _) = pose(c, a); c = po + n * (0.002 - d); }
        // l'écart adouci ; plus il laisse le bras entrer dans le corps, plus on se rapproche de la place trouvée, sans jamais basculer d'un coup
        let dc = c - main; let mc = self.main.suivre(dc, k); let ma = self.tour.suivre(V(a, 0., 0.), k * 0.4).0; let u = b01((-libre(main + mc, ma).0 - 0.002) / 0.016); pose(main + mc.vers(dc, u), mel(ma, a, u))
    }
}
/// contrôle : regarde les deux bras d'un animal image après image, vus de sa poitrine
#[derive(Clone, Default)] pub struct Temoin { avant: Vec<[V; 4]>, pub images: u32, /// images où un bras entre de plus d'un centimètre, et le pire, en mètres
    pub dedans: u32, pub pire: f64, /// changements de vitesse de plus de 8 mm d'une image à l'autre, et le pire
    pub secousses: u32, pub coup: f64, pub quand: f64 }
impl Temoin {
    pub fn voir(&mut self, volumes: &[Volume], defaire: &[Rep], o: &[Rep], t: f64) {
        self.images += 1; let corps = capsules(volumes, defaire, o, |q| matches!(q, "tronc" | "tete")); let vue = o[POITRINE].inv(); let l: [V; 4] = std::array::from_fn(|i| vue * o[BRAS[i / 2] + [AVANT, MAIN][i % 2]].p);
        for b in BRAS { let (h, m) = jeu_du_bras(&corps, o[b].p, o[b + AVANT].p, o[b + MAIN].p); let d = -h.0.min(m.0); if d > 0.01 { self.dedans += 1; } if d > self.pire { self.pire = d; self.quand = t; } }
        if let [.., a, b] = self.avant[..] { for i in 0..4 { let c = (l[i] - b[i] * 2. + a[i]).long(); if c > 0.008 { self.secousses += 1; } self.coup = self.coup.max(c); } } self.avant.push(l); if self.avant.len() > 2 { self.avant.remove(0); }
    }
    pub fn dire(&self, nom: &str) -> bool { /* un geste vif peut frôler le corps le temps d'une image ou deux */ let ok = self.dedans * 12 <= self.images && self.pire < 0.12; println!("{} {nom:28} : un bras entre de {:.1} cm au pire ({} images sur {}, {:.1} s) ; {} à-coups, {:.0} mm au plus", if ok { "✓" } else { "✗" }, self.pire * 100., self.dedans, self.images, self.quand, self.secousses, self.coup * 1000.); ok }
}
