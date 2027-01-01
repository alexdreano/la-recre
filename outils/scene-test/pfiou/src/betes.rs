//! Les animaux : douze os, un geste à la fois, la tête sculptée du moteur posée sur le cou. Le geste décide des angles à viser, et tout y va en douceur.
use libm::{exp, sin, sqrt}; use std::f64::consts::PI; use vivant::*;
pub fn mou(dt: f64, k: f64) -> f64 { 1. - exp(-dt * k) }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Geste { Repos, Marche, Saut, Joie, Dort, Assis, Frappe, Nage, Glisse, Salue }
#[derive(Clone, Copy, Debug)] struct Os { p: V, r: V, e: V }
/// 0 corps, 1 tête, 2 et 3 bras, 4 et 5 jambes, 6 queue, puis portés par la tête : 7 paupières, 8 et 9 oreilles, 10 bouche, 11 éclat des yeux, 12 chapeau
#[derive(Clone, Debug)] pub struct Bete { pub g: N, porte: Option<N>, palette: usize, sculptee: bool, t: f64, jambe: f64, oiseau: bool, oreilles: [f64; 2], pub taille: f64, os: [Os; 13], pub geste: Geste, pub regard: [f64; 2], pub porteur: bool, pub clin: f64, lid: f64, bo: f64, pas: f64, ph: f64, am: f64, de: De, /// où sont les os, dans le repère de la bête
    pub places: [M; 13] }
const O: V = V(0., 0., 0.); const NUL: M = { let mut m = [0.; 16]; m[15] = 1.; m };
impl Bete {
    pub fn nouvelle(m: &Monde, nom: &str, graine: u64) -> Bete {
        let q = &m.plus["betes"][nom]; let f = |k: &str| q[k].as_f64().unwrap(); let mut de = De::nouveau(graine); let porte = m.cherche(&format!("animaux.{nom}.porte")); let peau = m.n(&format!("animaux.{nom}.peau"));
        Bete { g: m.n(&format!("animaux.{nom}.g")), porte, palette: m[peau].palette.unwrap(), sculptee: porte.is_some_and(|p| m.descendants(p).iter().any(|n| m[*n].sculpte.is_some())), t: f("t"), jambe: f("J"), oiseau: q["aile"].as_bool().unwrap(), oreilles: [0, 1].map(|k| q["oz"][k].as_f64().unwrap()), taille: f("taille"), os: std::array::from_fn(|i| Os { p: V(q["os"][i][0].as_f64().unwrap(), q["os"][i][1].as_f64().unwrap(), q["os"][i][2].as_f64().unwrap()), r: O, e: V(1., 1., 1.) }), geste: Geste::Repos, regard: [0.; 2], porteur: false, clin: de.entre(0., 3.), lid: 0., bo: 0.02, pas: de.entre(0., 6.), ph: de.entre(0., 6.), am: 0., de, places: [UN; 13] }
    }
    /// la même, une deuxième fois
    pub fn double(&self, m: &mut Monde, parent: N) -> Bete { let peau = m.descendants(self.g).into_iter().find(|n| m[*n].palette.is_some()).unwrap(); let (g, t) = m.cloner(self.g, parent); Bete { g, porte: self.porte.map(|p| t[&p]), palette: m[t[&peau]].palette.unwrap(), ..self.clone() } }
    pub fn pose(&mut self, m: &mut Monde, dt: f64, t: f64) {
        use Geste::*; let ge = self.geste; let k = mou(dt, 11.); let tt = t + self.ph; if ge == Marche { self.pas += dt * (7. + 4.2) / sqrt(self.t); } let p = self.pas; let sp = sin(p); self.am = mel(self.am, if ge == Marche { 1. } else { 0. }, k); let am = self.am; let j = self.jambe;
        let mut y = sp.abs() * 0.045 * am; let mut rx = 0.06 * am; let rz = sp * 0.055 * am; let (mut tx, mut ty) = (self.regard[1], self.regard[0]); let mut tz = sin(tt * 0.9) * 0.03; let mut bg = 0.22 + sin(tt * 1.6) * 0.03; let mut bd = 0.22 + sin(tt * 1.6 + 1.) * 0.03; let mut ax = [-sp * 0.75 * am, sp * 0.75 * am]; let mut jx = [sp * 0.8 * am, -sp * 0.8 * am]; let mut lid = 0.; let mut bo = 0.02; let mut sy = 1. + sin(tt * 2.3) * 0.014; let mut qz = sin(tt * 2.1) * 0.12;
        match ge {
            Joie => { let u = sin(t * 6.5).abs(); y += u * 0.2; bg = 2.35 + sin(t * 14.) * 0.25; bd = bg; bo = 1.25; sy *= mel(0.9, 1.05, u); tz += sin(t * 6.5) * 0.1; qz = sin(t * 15.) * 0.4; jx = [-0.35 * u, 0.35 * u]; }
            Dort => { rx = 0.; tx = 0.32; ty = 0.12; tz = 0.16; lid = 1.; sy = 1. + sin(tt * 1.25) * 0.03; y -= j * 0.55 * self.t * 0.5; jx = [-1.35; 2]; bg = 0.1; bd = 0.1; ax = [-0.35; 2]; qz = 0.3; }
            Assis => { y -= j + 0.015; jx = [-1.4; 2]; ax = [-0.5; 2]; }
            Frappe => { let u = sin(t * 11.).max(0.) * if sin(t * 1.9) > -0.3 { 1. } else { 0. }; ax = [-0.2, -1.75 - u * 0.5]; bd = 0.05; rx = 0.05 + u * 0.04; bo = 0.5; }
            Nage => { y -= 0.24; rx = 0.12; ax = [sin(t * 4.5) * 0.7, sin(t * 4.5 + PI) * 0.7]; jx = [sin(t * 5.) * 0.5, -sin(t * 5.) * 0.5]; bg = 0.7; bd = 0.7; y += sin(tt * 1.7) * 0.02; }
            Saut => { ax = [-0.4; 2]; bg = 1.7; bd = 1.7; jx = [-0.55, 0.4]; bo = 1.; sy *= 1.05; }
            Glisse => { y -= j; jx = [-1.35; 2]; bg = 2.5; bd = 2.5; bo = 1.3; rx = -0.12; }
            Salue => { bd = 2.3 + sin(t * 11.) * 0.38; bo = 1.; tz = 0.1; }
            Repos | Marche => {}
        }
        if self.porteur { ax[1] = -1.05 + sin(tt * 1.6) * 0.05 + am * sin(p * 2.) * 0.06; bd = 0.16; }
        self.clin -= dt; if self.clin < 0. { self.clin = 1.6 + self.de.un() * 3.4; } if self.clin < 0.13 { lid = 1.; } let f = |o: &mut f64, v: f64| *o += (v - *o) * k; self.lid += (lid - self.lid) * mou(dt, 32.); f(&mut self.bo, bo);
        let b = &mut self.os; f(&mut b[0].p.1, y); f(&mut b[0].r.0, rx); f(&mut b[0].r.2, rz); f(&mut b[0].r.1, 0.); let q = 1. / sqrt(sy); b[0].e = V(q, sy, q); f(&mut b[1].r.0, tx); f(&mut b[1].r.1, ty.clamp(-1., 1.)); f(&mut b[1].r.2, tz);
        for (i, s, r, a) in [(2, -1., bg, ax[0]), (3, 1., bd, ax[1])] { f(&mut b[i].r.2, s * r); f(&mut b[i].r.0, a * if self.oiseau { 0.6 } else { 1. }); } f(&mut b[4].r.0, jx[0]); f(&mut b[5].r.0, jx[1]); b[6].r = V(0., qz, 0.); b[7].e.1 = self.lid.max(0.02); let e = if self.lid > 0.45 { 0.001 } else { 1. }; b[11].e = V(e, e, e); b[10].e = V(1., self.bo, 1.); let eo = if sin(tt * 3.1) > 0.96 { 0.16 } else { 0. }; let sau = b[0].p.1 * 0.8; b[8].r.2 = self.oreilles[0] + eo + sau; b[9].r.2 = self.oreilles[1] - eo - sau;
        for i in 0..13 { let q = composer(b[i].p, euler(b[i].r, *b"XYZ"), b[i].e); self.places[i] = match i { 0 => q, 1..=6 => mul(&self.places[0], &q), _ => mul(&self.places[1], &q) }; } let l = &mut m.palettes[self.palette]; let n = l.len().min(13); l[..n].copy_from_slice(&self.places[..n]); if self.lid < 0.06 { l[7] = NUL; }
        if let Some(q) = self.porte.filter(|_| self.sculptee) { let eveil = ge != Dort; m[q].vu = eveil; if eveil { m[q].matrice = Some(self.places[1]); for i in [1, 7, 8, 9, 10, 11] { m.palettes[self.palette][i] = NUL; } if let Some(s) = m.sculpte(q) { s.vivre(dt, match ge { Joie | Salue | Glisse => Humeur::Joie, Frappe => Humeur::Effort, _ => Humeur::Calme }, 0., 0., 0.); } } } // endormi, il garde ses yeux clos à lui
    }
}
