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
impl Adouci { pub fn suivre(&mut self, but: V, k: f64) -> V { let m = &mut self.0; m[0] = m[0].vers(but, k); m[1] = m[1].vers(m[0], k); m[1] }
    /// on a montré autre chose : on repart de là
    pub fn caler(&mut self, v: V) { self.0[1] = v; self.0[0] = self.0[0].vers(v, 0.5); } }

const MARGE: f64 = 0.006;
/// de combien un bras entre dans le corps (négatif : il le traverse) : du milieu du bras au coude, puis jusqu'à la paume
pub fn jeu_du_bras(corps: &[Capsule], e: V, co: V, po: V) -> ((f64, V), (f64, V)) {
    let haut = Capsule { a: e.vers(co, 0.6), b: co, r: 0.048, r2: 0.046 }; let bas = Capsule { a: co, b: po + (po - co).unit() * 0.075, r: 0.046, r2: 0.041 }; (plus_pres(corps, |q| entre(&haut, q)), plus_pres(corps, |q| entre(&bas, q)))
}
/// ce que garde un bras d'une image à l'autre : l'écart de la main, celui du coude
#[derive(Clone, Copy, Default, Debug)] pub struct Detour { main: Adouci, coude: Adouci }
impl Detour {
    /// le bras part de `e` vers `main`, le coude du côté `vers` : rend le coude, le poignet et le côté, une fois la main et l'avant-bras sortis du corps. `k` : ce qu'on rattrape à cette image, 1 pour tout de suite
    pub fn bras(&mut self, corps: &[Capsule], g: &Gabarit, e: V, main: V, vers: V, k: f64) -> (V, V, V) {
        let vers = vers.unit(); let (mut c, mut w) = (main, vers); for _ in 0..12 {
            let (co, po) = pli(e, c, g.bras, g.avant, w); let (haut, bas) = jeu_du_bras(corps, e, co, po); let (a, b) = ((MARGE - haut.0).max(0.), (MARGE - bas.0).max(0.)); if a <= 0. && b <= 0. { break; }
            c = po + bas.1 * b; w = (w + haut.1 * (a * 6.) + bas.1 * (b * 3.)).unit();
        }
        let c = main + self.main.suivre(c - main, k); let w = (vers + self.coude.suivre(w - vers, k)).unit(); let (co, po) = pli(e, c, g.bras, g.avant, w); (co, po, w)
    }
}
