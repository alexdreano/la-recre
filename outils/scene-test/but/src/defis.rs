//! La coupe et la suite sans fin des défis.
use crate::{ballon::*, gardiens::NOMS}; use libm::{cos, exp, sin};
pub const LIEUX: [&str; 4] = ["pre", "plage", "neige", "nuit"];
fn melange(o: &mut Alea, mut l: [usize; 4]) -> [usize; 4] { for i in (1..4).rev() { let j = o.parmi(i + 1); l.swap(i, j); } l }
/* ── La coupe : quatre rencontres, quatre terrains, des adversaires de plus en plus coriaces ── */
/// tirs, difficulté : premier tour, quart, demi-finale, finale
pub const TOURS: [(usize, f64); 4] = [(3, 0.), (3, 1.5), (4, 3.), (5, 4.5)];
#[derive(Clone, Copy, Debug)] pub struct Tour { pub tirs: usize, pub n: f64, pub gardien: usize, pub lieu: usize }
pub fn coupe(graine: u64, avant: &[usize]) -> [Tour; 4] { let mut o = Alea::graine(graine); for _ in 0..4 { o.un(); } let lieux = melange(&mut o, [0, 1, 2, 3]); std::array::from_fn(|i| { let l = [i * 2, i * 2 + 1]; let neuf: Vec<usize> = l.iter().copied().filter(|x| !avant.contains(x)).collect(); let c = if neuf.is_empty() { &l[..] } else { &neuf[..] }; let gardien = c[o.parmi(c.len())]; Tour { tirs: TOURS[i].0, n: TOURS[i].1, gardien, lieu: lieux[i] } }) }
/// 1 si c'est gagné, -1 perdu, 0 tant que rien n'est joué
pub fn verdict(moi: &[bool], eux: &[bool], nb: usize) -> i32 { let c = |l: &[bool]| l.iter().filter(|v| **v).count(); let (a, b) = (c(moi), c(eux)); let (ra, rb) = (nb.saturating_sub(moi.len()), nb.saturating_sub(eux.len())); if ra > 0 || rb > 0 { return if a > b + rb { 1 } else if b > a + ra { -1 } else { 0 }; } if moi.len() == eux.len() { (a as i32 - b as i32).signum() } else { 0 } }

/* ── Les défis : n commence à 0 et ne s'arrête jamais ── */
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Epreuve { Gardien, Cibles, Seaux, Mur, Garde, Vent } use Epreuve::*;
const DEBUT: [Epreuve; 10] = [Gardien, Cibles, Seaux, Mur, Garde, Vent, Cibles, Gardien, Seaux, Garde]; const SUITE: [Epreuve; 5] = [Gardien, Mur, Cibles, Vent, Seaux];
#[derive(Clone, Debug)] pub struct Cible { pub x: f64, pub y: f64, pub r: f64, ax: f64, ay: f64, f: f64, ph: f64, pub touche: bool, pub ou: [f64; 2], pub d: f64 }
impl Cible { pub fn tout(&self) -> [f64; 7] { [self.x, self.y, self.r, self.ax, self.ay, self.f, self.ph] } pub fn place(&self, t: f64) -> [f64; 2] { [self.x + sin(t * self.f + self.ph) * self.ax, borne(self.y + cos(t * self.f * 0.8 + self.ph) * self.ay, self.r + 0.05, H - self.r - 0.02)] } }
#[derive(Clone, Debug)] pub struct Quille { pub x: f64, pub z: f64, pub h: f64, pub r: f64, pub y: f64, pub saute: f64, pub touche: bool }
#[derive(Clone, Debug)] pub struct Defi { pub n: usize, pub genre: Epreuve, pub lieu: usize, pub balle: usize, pub vent: f64, pub gardien: Option<usize>, pub niv: f64, pub cibles: Vec<Cible>, pub seaux: Vec<Seau>, pub faut: usize, pub mur: Vec<Quille> }
pub fn defi(n: usize, graine: u64) -> Defi {
    let mut a = Alea::graine(graine + n as u64 * 7919); let o = &mut a; for _ in 0..5 { o.un(); } let cote = o.cote(); let nf = n as f64; let k = 1. - exp(-nf * 0.045);
    let genre = if n < 10 { DEBUT[n] } else if n % 5 == 4 { Garde } else { SUITE[o.parmi(5)] }; let lieu = (graine as usize % 4 + n / 5) % 4; let mut d = Defi { n, genre, lieu, balle: BALLON, vent: 0., gardien: None, niv: (nf * 0.32 - 0.5).max(0.), cibles: vec![], seaux: vec![], faut: 0, mur: vec![] };
    // un ballon étrange de temps en temps, jamais quand on garde ; la boule de neige se plaît surtout dans la neige
    if genre != Garde && (n == 6 || n == 8 || n > 10 && o.un() < 0.42) { d.balle = if n == 6 { PLAGE } else if n == 8 { PASTEQUE } else if lieu == 2 && o.un() < 0.6 { NEIGE } else { [PLAGE, PASTEQUE, NEIGE][o.parmi(3)] }; }
    let qui = |o: &mut Alea| if n == 0 { if cote > 0. { 0 } else { 1 } } else { o.parmi(if n < 5 { 2 } else if n < 12 { 6 } else { NOMS.len() }) };
    if genre == Gardien || genre == Garde { d.gardien = Some(qui(o)); }
    if genre == Cibles { let nb = if n < 12 { 3 } else if n < 24 { 2 } else { 1 }; let r = mel(0.46, 0.25, k); for i in 0..nb { let cx = if nb > 1 { mel(-1.8, 1.8, i as f64 / (nb - 1) as f64) } else { o.entre(-1.8, 1.8) }; let x = borne(cx + o.entre(-0.2, 0.2), -L + r, L - r); let y = o.entre(0.55, 1.65); let ax = if n > 8 { o.entre(0.2, 0.5) + k * 0.4 } else { 0. }; let ay = if n > 16 { o.entre(0., 0.3) } else { 0. }; let f = o.entre(1., 1.6) * (1. + k * 0.6); d.cibles.push(Cible { x, y, r, ax, ay, f, ph: o.entre(0., 6.), touche: false, ou: [0.; 2], d: 0. }); } if n > 26 && o.un() < 0.4 { d.gardien = Some(o.parmi(6)); d.niv *= 0.3; } }
    if genre == Seaux { let x0 = if n < 3 { 0. } else { o.entre(-1.6, 1.6) }; let pas = SEAU_R * 2. + 0.04; let f = if n < 3 { 0 } else if n < 9 { o.parmi(2) } else { o.parmi(4) }; let mut pile = |x: f64, b: usize| for e in 0..b { for i in 0..b - e { d.seaux.push(seau(x + (i as f64 - (b - e - 1) as f64 / 2.) * pas, e as f64 * SEAU_H, -0.35)); } }; match f { 0 => pile(x0, 3), 1 => { pile(-1.7, 2); pile(1.7, 2); } 2 => for e in 0..4 { d.seaux.push(seau(x0, e as f64 * SEAU_H, -0.35)); }, _ => for x in [-1.5, 0., 1.5] { d.seaux.push(seau(x, H + 0.14, 0.)); } } d.faut = if f == 0 && n > 12 { 4 } else { [3, 2, 2, 1][f] }; }
    if genre == Mur || (n > 14 && genre != Garde && genre != Seaux && o.un() < 0.22) { let nb = if n < 8 { 3 } else { 3 + (o.un() * 2.4) as usize }; let haut = mel(0.92, 1.5, k) + o.entre(-0.05, 0.1); let mx = o.entre(-0.7, 0.7) * if n < 8 { 0.4 } else { 1. }; for i in 0..nb { d.mur.push(Quille { x: mx + (i as f64 - (nb - 1) as f64 / 2.) * 0.56, z: 5.4, h: haut * (1. - 0.06 * (i % 2) as f64), r: 0.27, y: 0., saute: if n > 18 { o.entre(0.25, 0.55) } else { 0. }, touche: false }); } if genre == Mur && n > 9 { d.gardien = Some(o.parmi(6)); d.niv *= 0.55; } }
    if genre == Vent || (n > 11 && genre != Garde && o.un() < 0.25) { d.vent = cote * (mel(3., 8.5, k) + o.entre(-0.5, 0.8)) * if genre == Vent { 1. } else { 0.6 }; if d.balle == PLAGE { d.vent *= if d.cibles.is_empty() { 0.6 } else { 0. }; } if genre == Vent { d.gardien = Some(if n > 6 { qui(o) } else { 0 }); d.niv *= 0.5; } }
    d
}
/// les quilles du mur ; `tir` : temps depuis le départ du ballon, quand elles sautent
pub fn corps_mur(m: &mut [Quille], tir: f64, r: &mut Vec<Corps>) { for q in m { let u = tir - 0.06; q.y = if q.saute > 0. && u > 0. { (3.1 * u - 4.9 * u * u).max(0.) * q.saute * 1.6 } else { 0. }; r.push(Corps { fixe: true, e: 0.35, ..corps(MUR, [q.x, q.y + q.r, q.z], [q.x, q.y + q.h - q.r, q.z], q.r) }); } }
