//! Zou : l'avion en papier. Repris de games/zou/rust/jeu.js et musique.js ; la musique est jouée note par note.
use crate::{cadre::*, son::*}; use scene_paf::table::Regles; use zou::vue::Partie;
const LIEUX: [&str; 3] = ["La maison", "Le village", "La mer"];
/// quatre accords par lieu, du grave à l'aigu
const ACC: [[[f64; 5]; 4]; 3] = [[[48., 55., 64., 67., 71.], [45., 52., 60., 67., 72.], [41., 53., 60., 64., 69.], [43., 55., 62., 65., 71.]], [[50., 57., 66., 69., 73.], [47., 54., 62., 69., 74.], [43., 55., 62., 66., 71.], [45., 57., 64., 67., 73.]], [[45., 52., 61., 64., 68.], [42., 54., 61., 64., 69.], [50., 57., 62., 66., 73.], [40., 52., 59., 64., 68.]]];
const AIR: [[i8; 16]; 4] = [[4, -1, 3, -1, -1, 2, -1, 3, 4, -1, -1, -1, 2, -1, -1, -1], [2, -1, 3, 4, -1, -1, 3, -1, 2, -1, 1, -1, -1, -1, -1, -1], [3, -1, -1, 4, -1, 3, -1, -1, 2, -1, 3, -1, 4, -1, -1, -1], [4, -1, 3, -1, 2, -1, -1, 1, 2, -1, -1, -1, -1, -1, -1, -1]];
struct Zic { s: Son, seq: Mesure, lieu: usize, mes: usize, va: bool }
impl Zic {
    fn regle(&mut self, l: usize, nuit: f64) { self.lieu = l.min(2); self.seq.bpm = [76., 84., 66.][self.lieu] - nuit * 6.; }
    fn suivre(&mut self) { if !self.va { return; } let (s, lieu, mut mes) = (self.s.clone(), self.lieu, self.mes); let d = 15. / self.seq.bpm; self.seq.suivre(&self.s, |n, t| { mes = (n / 16) as usize; pas(&s, lieu, n as usize, d, t); }); self.mes = mes; }
    fn accord(&self) -> [f64; 5] { ACC[self.lieu][self.mes % 4] }
    fn souffle(&self, dur: f64, vol: f64, f: f64, vers: f64, q: f64, attaque: f64) { self.s.bruit(Bruit { dur, vol, filtre: Filtre::Bande, f, vers, q, attaque, ..BRUIT }); }
    fn rafale(&self) { self.souffle(1.2, 0.22, 350., 1900., 1.1, 0.3); }
    fn vent(&self, vit: f64, virage: f64, montee: f64) { let k = ((vit - 6.) / 15.).clamp(0., 1.); self.s.souffle(0, Filtre::Bande, 280. + k * 900. + montee * 260., 0.7, 0.025 + k * k * 0.2 + montee * 0.09, 0.12); self.s.souffle(1, Filtre::Bande, 620. + k * 800., 5., 0.012 * k + virage.abs() * 0.05 * k, 0.12); }
    fn anneau(&self, serie: i32) { let r = self.accord()[1] % 12. + 60.; let n = (serie - 1).max(0); let f = midi(r + [0., 2., 4., 7., 9.][n as usize % 5] + 12. * (n / 5).min(2) as f64); self.s.corde(f, 0.4, 0.7, 0., None, Bus::Jeu); self.s.ton(Ton { f: f * 2., dur: 0.7, vol: 0.1, salle: true, ..TON }); self.s.ton(Ton { f: f * 3., dur: 0.35, vol: 0.03, at: 0.04, salle: true, ..TON }); self.souffle(0.3, 0.07, 900., 3600., 1.2, 0.002); }
    fn courant(&self) { self.souffle(1.1, 0.2, 300., 1500., 1.4, 0.22); for (i, q) in self.accord()[1..].iter().enumerate() { self.s.ton(Ton { f: midi(q + 12.), dur: 0.8, vol: 0.05, at: i as f64 * 0.07, attaque: 0.05, salle: true, ..TON }); } }
    fn choc(&self) { for i in 0..5 { let i = i as f64; self.s.bruit(Bruit { dur: 0.06, vol: 0.24 - i * 0.03, filtre: Filtre::Bande, f: 1500. + self.s.hasard() * 2200., q: 1.2, at: i * 0.045, ..BRUIT }); } self.s.ton(Ton { f: 260., vers: 110., dur: 0.22, vol: 0.2, ..TON }); }
    fn plouf(&self) { self.s.bruit(Bruit { dur: 0.55, vol: 0.3, filtre: Filtre::Grave, f: 1700., vers: 260., ..BRUIT }); self.s.ton(Ton { f: 220., vers: 80., dur: 0.3, vol: 0.24, ..TON }); }
    fn arrivee(&self, l: usize) { for (i, q) in ACC[l.min(2)][0].iter().enumerate() { self.s.corde(midi(q + 12.), 0.26, 0.5, i as f64 * 0.09, None, Bus::Jeu); } }
    /// un record, comme audio.badge() de son.js
    fn badge(&self) { for (i, f) in [523., 659., 784., 1046., 784., 1046., 1318.].into_iter().enumerate() { let at = i as f64 * 0.1; self.s.ton(Ton { f, forme: Forme::Carre, dur: 0.16, vol: 0.12, at, ..TON }); self.s.ton(Ton { f: f / 2., forme: Forme::Triangle, dur: 0.16, vol: 0.14, at, ..TON }); } }
}
fn pas(s: &Son, lieu: usize, n: usize, d: f64, t: f64) {
    let (i, mes) = (n % 16, n / 16); let a = ACC[lieu][mes % 4]; let m = Ton { t: Some(t), bus: Bus::Musique, ..TON }; let tri = Ton { forme: Forme::Triangle, ..m };
    if i == 0 { for (k, q) in a[1..].iter().enumerate() { s.ton(Ton { f: midi(*q), dur: d * 17., vol: 0.055, attaque: d * 5., salle: true, ..m }); s.ton(Ton { f: midi(*q) * 1.003, dur: d * 16., vol: 0.02, attaque: d * 6., at: k as f64 * 0.02, salle: true, ..tri }); } }
    if i == 0 || (i == 10 && lieu == 1) { s.ton(Ton { f: midi(a[0]), dur: d * if i > 0 { 5. } else { 9. }, vol: 0.17, attaque: 0.02, ..tri }); }
    if i % 2 == 0 && !(lieu == 2 && i % 4 > 0) { let q = a[[0, 2, 3, 1, 4, 3, 2, 3][(i / 2 + mes) % 8]]; s.corde(midi(q + if lieu == 1 { 0. } else { 12. }), 0.15 + if i % 8 > 0 { 0. } else { 0.05 }, if lieu == 1 { 0.5 } else { 0.28 }, 0., Some(t), Bus::Musique); }
    let v = AIR[(mes / 2) % 4][i]; if v >= 0 && mes % 4 > 0 { let f = midi(a[v as usize] + 12.); match lieu { 0 => { s.ton(Ton { f: f * 2., dur: 0.9, vol: 0.07, salle: true, ..m }); s.ton(Ton { f: f * 6., dur: 0.12, vol: 0.018, ..m }); } 1 => s.corde(f, 0.24, 0.62, 0., Some(t), Bus::Musique), _ => s.ton(Ton { f, dur: 1.5, vol: 0.075, attaque: 0.06, salle: true, ..tri }) } }
    let b = Bruit { t: Some(t), bus: Bus::Musique, ..BRUIT }; if lieu == 1 && i % 4 == 2 { s.bruit(Bruit { dur: 0.05, vol: 0.035, f: 7000., ..b }); } if lieu == 2 && i == 0 { s.bruit(Bruit { dur: d * 15., vol: 0.05, filtre: Filtre::Grave, f: 320., vers: 900., q: 0.3, attaque: d * 7., ..b }); }
}
struct Zou { p: Partie, z: Zic }
pub fn ouvrir(o: &[u8], graine: u64, c: &mut Cadre) -> super::Ouvert { let (s, p) = zou::vue::ouvrir(o, graine)?; Ok((Decor::Scene(Box::new(s)), Box::new(Zou { p, z: Zic { s: c.son.clone(), seq: Mesure::nouvelle(76., 4.), lieu: 0, mes: 0, va: false } }))) }
fn ton_record(c: &Cadre) -> String { if c.best > 0. { format!("Ton record : {}", nf(c.best)) } else { String::new() } }
impl Zou {
    fn lancer(&mut self, oui: bool) { self.z.va = oui; if !oui { self.z.seq.arreter(); self.z.s.taire_souffles(); } }
    fn fin(&mut self, c: &mut Cadre) { let t = self.p.tableau(); let neuf = c.record(t[0]); self.lancer(false); c.vue.phase = Phase::Fin; self.z.badge(); c.fiche(Fiche { titre: nf(t[0]), record: if neuf { "Nouveau record !".into() } else { ton_record(c) }, lignes: vec![format!("{} mètres, {} anneau{}", nf(t[3]), t[4], if t[4] > 1. { "x" } else { "" })], rangs: vec![vec![principal("rejouer", "Rejouer"), quitter()]], ..Fiche::default() }); }
}
impl Jeu for Zou {
    fn image(&mut self) -> Image<'_> { Image::Scene(self.p.etat()) }
    fn accueil(&mut self, c: &mut Cadre) -> Fiche { c.vue.capsules.clear(); Fiche { titre: "Zou".into(), lignes: vec!["L’air chaud te fait remonter.".into(), "Les anneaux te donnent de l’élan.".into()], gestes: vec![geste("manche", "tourner, monter, plonger pour aller plus vite")], record: ton_record(c), rangs: vec![vec![principal("jouer", "Jouer"), quitter()]], ..Fiche::default() } }
    fn commencer(&mut self, _: &mut Cadre) { self.p.commencer(); self.z.regle(0, 0.); self.z.seq.arreter(); self.lancer(true); self.z.rafale(); }
    fn pause(&mut self, oui: bool, _: &mut Cadre) { self.p.pause(oui); self.p.tenir(None); self.lancer(!oui); }
    fn avancer(&mut self, dt: f64, k: &Commandes, aspect: f64, c: &mut Cadre) {
        if c.vue.phase == Phase::Jeu { let (x, y) = k.pousse(); self.p.tenir((x != 0. || y != 0.).then_some((x, -y))); } self.p.avancer(dt, 0, aspect);
        for f in faits(&self.p) { match f.nom.as_str() { "courant" => self.z.courant(), "rafale" | "releve" => self.z.rafale(), "frotte" => self.z.souffle(0.14, 0.12 + f.n(0) * 0.15, 2200., 900., 0.8, 0.002), "choc" => self.z.choc(), "plouf" => self.z.plouf(), "anneau" => self.z.anneau(f.n(0) as i32), "lieu" => { c.annoncer(LIEUX[(f.n(0) as usize).min(2)], true, 2.2); self.z.arrivee(f.n(0) as usize); } "fin" => self.fin(c), _ => {} } }
        if c.vue.phase == Phase::Jeu { let t = self.p.tableau(); c.vue.capsules = vec![Capsule { sous: if c.best > 0. { format!("Record {}", nf(c.best)) } else { String::new() }, ..capsule("gauche", "anneau", nf(t[0])) }, jauge("droite", "avion", t[1] as u32, 3)]; if t[2] > 1. { c.vue.capsules.push(capsule("centre", "", format!("×{}", t[2].min(5.)))); } self.z.regle(t[8] as usize, t[9]); self.z.vent(if t[10] > 0. { t[5] } else { 7. }, t[6], t[7]); self.z.suivre(); }
    }
    fn sortir(&mut self, c: &mut Cadre) { if c.vue.phase == Phase::Pause { c.record(self.p.tableau()[0]); } self.lancer(false); }
    fn robot(&mut self, a: f64) { self.p.robot((a >= 0.).then_some(a)); }
}
