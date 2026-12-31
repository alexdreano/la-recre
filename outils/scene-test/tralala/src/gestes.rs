//! Les gestes du musicien : toute la partition est répartie entre ses deux maillets, qui se lèvent avant la note et tombent dessus à l'instant juste.
use crate::{bete::Cible, morceaux::Note, scene::Marimba}; use libm::{exp, sin}; use std::f64::consts::PI; use vivant::*;
/// un coup : son instant, sa lame, la note de la partition qu'il joue ; `suite` : une petite note qui la suit
#[derive(Clone, Copy, Debug)] struct Coup { t: f64, b: usize, n: usize, suite: bool }
type Mains = [Vec<usize>; 2];
pub struct Gestes { l: Vec<Coup>, mains: Mains, /// le coup de chaque note
    de: Vec<usize>, ptr: [usize; 2], air: Vec<Coup>, libre: Mains, tl: f64, frappes: Vec<usize>, roule: Option<usize>, cibles: [Cible; 2] }
const BOUCLE: f64 = 32. * 0.3;
/// quelle main : la plus proche si elle a le temps, sinon l'autre
fn repartir(l: &[Coup]) -> Mains {
    let mut m: Mains = [vec![], vec![]]; let mut der = [-9.; 2]; let mut i = 0;
    while i < l.len() { let c = l[i]; if i + 1 < l.len() && (l[i + 1].t - c.t).abs() < 0.01 { let (a, b) = if c.b < l[i + 1].b { (i, i + 1) } else { (i + 1, i) }; m[0].push(a); m[1].push(b); der = [c.t; 2]; i += 2; continue; } let mut h = (c.b >= 4) as usize; if c.t - der[h] < 0.32 && der[1 - h] <= der[h] { h = 1 - h; } m[h].push(i); der[h] = c.t; i += 1; } m
}
/// un point frappé sur la lame `b`, vu de l'animal
fn lieu(m: &Marimba, b: usize, k: f64) -> V { m.vu_de_la_bete(b, k) + V(0., 0.1, 0.) }
fn cote(i: usize) -> f64 { if i == 1 { 0.22 } else { -0.05 } }
/// où doit être le maillet `i` à l'instant `t` ; rend le rang du prochain coup
fn main(ma: &Marimba, i: usize, l: &[Coup], m: &[usize], t: f64, ptr: usize) -> (usize, Cible) {
    let mut k = ptr; while k < m.len() && l[m[k]].t <= t { k += 1; } let av = k.checked_sub(1).map(|j| l[m[j]]); let ap = m.get(k).map(|j| l[*j]);
    let a = av.map_or_else(|| lieu(ma, if i == 1 { 5 } else { 2 }, 0.1), |c| lieu(ma, c.b, cote(i))); let d0 = av.map_or(9., |c| t - c.t); let d1 = ap.map_or(9., |c| c.t - t); let ec = ap.map_or(9., |p| p.t - av.map_or(-9., |c| c.t)); let mut p = a;
    if let Some(c) = ap { let du = (ec * 0.9).min(0.42); p = a.vers(lieu(ma, c.b, cote(i)), doux(du, du * 0.22, d1)); }
    let haut = (0.2 + ec.min(0.9) * 0.9).min(0.72); let mo = 1. - exp(-d0 * 9.); let r = 1. - b01(d1 / 0.15); let e = (d1 - 0.24) / 0.1; (k, Cible { p, h: (mo.min(1.) * (1. - r * r) * haut * (1. + 0.28 * exp(-e * e))).max(0.) })
}
impl Gestes {
    pub fn nouveau() -> Gestes { // un petit air pour l'accueil et la fin
        const A: [usize; 16] = [0, 2, 4, 6, 7, 5, 3, 1, 2, 4, 3, 5, 4, 6, 5, 7]; let air: Vec<Coup> = (0..32).filter(|i| i % 8 != 7 && i % 16 != 11).map(|i| Coup { t: i as f64 * 0.3 + 0.3, b: A[(i * 3 + (i >> 3)) % 16], n: 0, suite: false }).collect();
        Gestes { l: vec![], mains: [vec![], vec![]], de: vec![], ptr: [0; 2], libre: repartir(&air), air, tl: 0., frappes: vec![], roule: None, cibles: [Cible { p: V(-1., 0., 1.), h: 0.5 }, Cible { p: V(1., 0., 1.), h: 0.5 }] }
    }
    pub fn morceau(&mut self, notes: &[Note]) {
        let rangs: Vec<Vec<i32>> = (0..4).map(|v| { let mut l: Vec<i32> = notes.iter().filter(|n| n.v == v).map(|n| n.n).collect(); l.sort(); l.dedup(); l }).collect(); let lame = |v: usize, n: i32| v * 2 + rangs[v].iter().position(|x| *x == n).is_some_and(|i| i as f64 >= rangs[v].len() as f64 / 2.) as usize; let mut l: Vec<Coup> = vec![];
        for (i, n) in notes.iter().enumerate() { l.push(Coup { t: n.t, b: lame(n.v, n.n), n: i, suite: false }); for s in &n.suite { let q = notes.iter().filter(|o| o.k == n.k).fold(n, |a, o| if (o.n - s.1).abs() < (a.n - s.1).abs() { o } else { a }); l.push(Coup { t: s.0, b: (lame(q.v, q.n) as i32 + (s.1 - q.n).signum()).clamp(0, 7) as usize, n: i, suite: true }); } }
        l.sort_by(|a, b| a.t.total_cmp(&b.t)); self.de = vec![0; notes.len()]; for (i, c) in l.iter().enumerate() { if !c.suite { self.de[c.n] = i; } } self.mains = repartir(&l); self.l = l; self.ptr = [0; 2]; self.roule = None; self.frappes.clear();
    }
    /// l'enfant a réussi la note : la lame sonne tout de suite, le maillet finit son geste
    pub fn joue(&mut self, i: usize, n: &Note, t: f64, m: &mut Marimba) { let g = &mut self.l[self.de[i]]; g.t = g.t.min(t + 0.02); m.frappe(g.b, 1.); for h in &self.mains { for c in h { if self.l[*c].n == i && self.l[*c].suite { self.frappes.push(*c); } } } if n.tenue > 0. { self.roule = Some(i); } }
    /// `t` : l'instant du morceau, rien hors partie ; `tient` : la note qui roule est-elle encore tenue ?
    pub fn vivre(&mut self, dt: f64, t: Option<f64>, tient: impl Fn(usize) -> bool, m: &mut Marimba, de: &mut De) -> [Cible; 2] {
        if let Some(t) = t {
            for i in 0..2 { let (k, c) = main(m, i, &self.l, &self.mains[i], t, self.ptr[i]); self.ptr[i] = k; self.cibles[i] = c; } let l = &self.l; self.frappes.retain(|c| { let c = l[*c]; if c.t > t { return true; } m.frappe(c.b, 0.7); false });
            if self.roule.is_some_and(|i| !tient(i)) { self.roule = None; } if let Some(n) = self.roule { let b = self.l[self.de[n]].b & 6; for i in 0..2 { let f = sin(t * 26. + i as f64 * PI); self.cibles[i] = Cible { p: lieu(m, b + i, cote(i)), h: 0.05 + 0.3 * f.max(0.) }; if f < -0.9 && de.un() < 0.3 { m.frappe(b + i, 0.45); } } }
        } else { let av = self.tl; self.tl = (self.tl + dt) % BOUCLE; for i in 0..2 { self.cibles[i] = main(m, i, &self.air, &self.libre[i], self.tl, 0).1; for c in &self.libre[i] { let c = self.air[*c]; if c.t > av && c.t <= self.tl { m.frappe(c.b, 0.6); } } } }
        self.cibles
    }
}
