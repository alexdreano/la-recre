//! Les timbres doux que se partagent plusieurs jeux (fin de leurs musique.js) : note arrondie, marimba, cloche, bois, pincées au hasard.
use crate::son::*;
/// une note qui glisse vers `vers`, adoucie au-dessus de `lp` hertz. Le filtre du site devient un volume : sur une note seule, c'est la même chose
#[derive(Clone, Copy)] pub struct N { pub f: f64, pub vers: f64, pub forme: Forme, pub dur: f64, pub vol: f64, pub at: f64, pub attaque: f64, pub salle: bool, pub lp: f64 }
pub const N0: N = N { f: 440., vers: 0., forme: Forme::Rond, dur: 0.1, vol: 0.2, at: 0., attaque: 0.006, salle: false, lp: 1600. };
#[derive(Clone)] pub struct Timbres(pub Son);
impl Timbres {
    pub fn hz(&self, a: f64, b: f64) -> f64 { a + self.0.hasard() * (b - a) }
    pub fn n(&self, n: N) { let m = if n.vers > 0. { (n.f * n.vers).sqrt() } else { n.f }; self.0.ton(Ton { f: n.f, vers: n.vers, forme: n.forme, dur: n.dur, vol: n.vol / (1. + (m / n.lp).powi(4)).sqrt(), at: n.at, attaque: n.attaque, salle: n.salle, ..TON }); }
    pub fn b(&self, filtre: Filtre, f: f64, vers: f64, dur: f64, vol: f64, at: f64, attaque: f64) { self.0.bruit(Bruit { filtre, f, vers, dur, vol, at, attaque, ..BRUIT }); }
    pub fn marimba(&self, n: f64, vol: f64, at: f64) { let f = midi(n); self.n(N { f, dur: 0.5, vol, at, attaque: 0.004, salle: true, ..N0 }); self.n(N { f: f * 3.93, dur: 0.06, vol: vol * 0.14, at, attaque: 0.003, lp: 2400., ..N0 }); }
    pub fn cloche(&self, n: f64, vol: f64, at: f64, dur: f64) { let f = midi(n); self.n(N { f, dur, vol, at, attaque: 0.008, salle: true, lp: 3000., ..N0 }); self.n(N { f: f * 2., dur: dur * 0.5, vol: vol * 0.18, at, attaque: 0.008, lp: 3000., ..N0 }); }
    pub fn bois(&self, f: f64, vol: f64, at: f64) { self.n(N { f, vers: f * 0.55, forme: Forme::Triangle, dur: 0.07, vol, at, attaque: 0.003, lp: 1100., ..N0 }); }
    /// une suite de notes, espacées de `ecart`
    pub fn marimbas(&self, l: &[f64], vol: f64, ecart: f64, at: f64) { for (i, n) in l.iter().enumerate() { self.marimba(*n, vol, at + i as f64 * ecart); } }
    pub fn cloches(&self, l: &[f64], vol: f64, ecart: f64, at: f64, dur: f64) { for (i, n) in l.iter().enumerate() { self.cloche(*n, vol, at + i as f64 * ecart, dur); } }
}
