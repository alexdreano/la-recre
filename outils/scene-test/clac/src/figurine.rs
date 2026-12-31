//! Les figurines des cartes : une peau et ses poils posés sur douze os. Ici, leurs gestes ; leurs mesures viennent du relevé (`plus.figurines`).
use crate::cartes::CARTES; use libm::{cos, exp, sin}; use std::f64::consts::PI; use vivant::*;
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Geste { Repos, Joie, Danse, Dort, Assis, Frappe, Saut }
/// ce qui distingue une espèce : sa hauteur une fois posée, la longueur de ses jambes, ses oreilles au repos, la place de ses os
#[derive(Clone, Debug)] pub struct Mesures { pub t: f64, pub hauteur: f64, pub aile: bool, pub j: f64, pub oz: [f64; 2], pub piv: [V; 12] }
pub fn mesures(m: &Monde) -> Vec<Mesures> { CARTES.iter().map(|c| { let f = &m.plus["figurines"][c.id]; let n = |v: &serde_json::Value| v.as_f64().unwrap_or(0.); Mesures { t: n(&f["t"]), hauteur: n(&f["hauteur"]), aile: f["aile"].as_bool().unwrap_or(false), j: n(&f["j"]), oz: [n(&f["oz"][0]), n(&f["oz"][1])], piv: std::array::from_fn(|i| V(n(&f["piv"][i][0]), n(&f["piv"][i][1]), n(&f["piv"][i][2]))) } }).collect() }
pub fn mou(dt: f64, k: f64) -> f64 { 1. - exp(-dt * k) }
#[derive(Clone, Copy, Default)] struct Os { r: [f64; 3], e: [f64; 3] }
pub struct Figurine { b: [Os; 12], y: f64, clin: f64, lid: f64, bo: f64, ph: f64, pub geste: Geste, pub regard: f64 }
impl Figurine {
    pub fn nouvelle(de: &mut De) -> Figurine { Figurine { b: [Os { r: [0.; 3], e: [1.; 3] }; 12], y: 0., clin: de.un() * 3., lid: 0., bo: 0.02, ph: de.un() * 6., geste: Geste::Repos, regard: 0. } }
    /// avance ses gestes et range ses douze os
    pub fn pose(&mut self, q: &Mesures, os: &mut [M], dt: f64, t: f64, de: &mut De) {
        let k = mou(dt, 11.); let tt = t + self.ph; let (mut y, mut rz, mut ry, mut tx, mut ty, mut tz) = (0., 0., 0., 0., self.regard, sin(tt * 0.9) * 0.03); let (mut bg, mut bd) = (0.22 + sin(tt * 1.6) * 0.03, 0.22 + sin(tt * 1.6 + 1.) * 0.03); let (mut ax, mut jx) = ([0.; 2], [0.; 2]); let mut rx = 0.; let (mut lid, mut bo, mut sy, mut qz) = (0., 0.02, 1. + sin(tt * 2.3) * 0.014, sin(tt * 2.1) * 0.12);
        match self.geste {
            Geste::Repos => {}
            Geste::Joie => { let u = sin(t * 6.5).abs(); y += u * 0.2; bg = 2.35 + sin(t * 14.) * 0.25; bd = bg; bo = 1.25; sy *= mel(0.9, 1.05, u); tz += sin(t * 6.5) * 0.1; qz = sin(t * 15.) * 0.4; jx = [-0.35 * u, 0.35 * u]; }
            Geste::Danse => { let u = sin(t * 5.2); y += u.abs() * 0.07; rz += u * 0.13; ry += sin(t * 2.6) * 0.5; bg = 1.3 + u * 0.8; bd = 1.3 - u * 0.8; bo = 1.; tz -= u * 0.14; jx = [u.max(0.) * -0.5, (-u).max(0.) * -0.5]; qz = u * 0.4; }
            Geste::Dort => { tx = 0.32; ty = 0.12; tz = 0.16; lid = 1.; sy = 1. + sin(tt * 1.25) * 0.03; y -= q.j * 0.55 * q.t * 0.5; jx = [-1.35; 2]; bg = 0.1; bd = 0.1; ax = [-0.35; 2]; qz = 0.3; }
            Geste::Assis => { y -= q.j + 0.015; jx = [-1.4; 2]; ax = [-0.5; 2]; }
            Geste::Frappe => { let u = sin(t * 11.).max(0.) * (sin(t * 1.9) > -0.3) as u8 as f64; ax = [-0.2, -1.75 - u * 0.5]; bd = 0.05; rx = 0.05 + u * 0.04; bo = 0.5; }
            Geste::Saut => { ax = [-0.4; 2]; bg = 1.7; bd = 1.7; jx = [-0.55, 0.4]; bo = 1.; sy *= 1.05; }
        }
        self.clin -= dt; if self.clin < 0. { self.clin = 1.6 + de.un() * 3.4; } if self.clin < 0.13 { lid = 1.; } let f = |o: &mut f64, v: f64| *o += (v - *o) * k; self.lid += (lid - self.lid) * mou(dt, 32.); f(&mut self.bo, bo); f(&mut self.y, y);
        let b = &mut self.b; f(&mut b[0].r[0], rx); f(&mut b[0].r[2], rz); f(&mut b[0].r[1], ry); let l = 1. / sy.sqrt(); b[0].e = [l, sy, l]; f(&mut b[1].r[0], tx); f(&mut b[1].r[1], borne(ty, -1., 1.)); f(&mut b[1].r[2], tz);
        for (i, s, r, a) in [(2, -1., bg, ax[0]), (3, 1., bd, ax[1])] { f(&mut b[i].r[2], s * r); f(&mut b[i].r[0], a * if q.aile { 0.6 } else { 1. }); } f(&mut b[4].r[0], jx[0]); f(&mut b[5].r[0], jx[1]); b[6].r = [0., qz, 0.]; b[7].e[1] = self.lid.max(0.02); b[11].e = [if self.lid > 0.45 { 0.001 } else { 1. }; 3]; b[10].e = [1., self.bo, 1.]; let eo = if sin(tt * 3.1) > 0.96 { 0.16 } else { 0. }; let sau = self.y * 0.8; b[8].r[2] = q.oz[0] + eo + sau; b[9].r[2] = q.oz[1] - eo - sau;
        let ici = |i: usize| { let o = &b[i]; let mut p = q.piv[i]; if i == 0 { p.1 = self.y; } composer(p, euler(V::from(o.r), *b"XYZ"), V::from(o.e)) }; os[0] = ici(0); for i in 1..7 { os[i] = mul(&os[0], &ici(i)); } for i in 7..12 { os[i] = mul(&os[1], &ici(i)); } if self.lid < 0.06 { os[7] = composer(V(0., 0., 0.), [0., 0., 0., 1.], V(0., 0., 0.)); }
    }
}
/// d'un angle à l'autre, par le plus court
pub fn tournant(a: f64) -> f64 { libm::atan2(sin(a), cos(a)) } pub const DEMI: f64 = PI / 2.;
