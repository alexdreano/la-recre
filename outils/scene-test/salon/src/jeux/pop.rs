//! Pop : trois bulles pareilles éclatent. Repris de games/pop/jeu.js et musique.js ; un air calme par ciel, joué note par note.
use crate::{cadre::*, son::*}; use pop::Partie; use vivant::Regles;
/// gamme de cinq notes, pour que les éclatements sonnent toujours juste
const GAMME: [f64; 16] = [60., 62., 64., 67., 69., 72., 74., 76., 79., 81., 84., 86., 88., 91., 93., 96.];
#[derive(Clone, Copy)] enum Chant { Kalimba, Perle, Flute, Boite, Verre } #[derive(Clone, Copy)] enum Nature { Oiseaux, Brise, Vagues, Grillons, Scintille }
struct Theme { bpm: f64, chant: Chant, nature: Nature, acc: [[f64; 4]; 4], /// huit croches par mesure ; 0 : silence
    air: [u8; 64] }
const THEMES: [Theme; 5] = [
    Theme { bpm: 72., chant: Chant::Kalimba, nature: Nature::Oiseaux, acc: [[48., 55., 64., 71.], [45., 55., 60., 64.], [41., 53., 60., 64.], [43., 55., 59., 62.]], air: [76, 0, 0, 79, 0, 0, 74, 0, 72, 0, 0, 0, 76, 0, 0, 0, 69, 0, 0, 72, 0, 0, 76, 0, 74, 0, 0, 0, 0, 0, 0, 0, 76, 0, 0, 79, 0, 0, 84, 0, 79, 0, 0, 0, 76, 0, 0, 0, 72, 0, 0, 69, 0, 0, 72, 0, 74, 0, 0, 0, 67, 0, 0, 0] },
    Theme { bpm: 66., chant: Chant::Perle, nature: Nature::Brise, acc: [[41., 53., 57., 64.], [48., 55., 60., 64.], [45., 52., 60., 67.], [43., 55., 60., 62.]], air: [0, 0, 72, 0, 76, 0, 0, 0, 79, 0, 0, 0, 76, 0, 74, 0, 72, 0, 0, 0, 69, 0, 72, 0, 74, 0, 0, 0, 0, 0, 0, 0, 0, 0, 72, 0, 76, 0, 0, 0, 84, 0, 0, 0, 79, 0, 76, 0, 74, 0, 0, 0, 72, 0, 69, 0, 67, 0, 0, 0, 0, 0, 0, 0] },
    Theme { bpm: 60., chant: Chant::Flute, nature: Nature::Vagues, acc: [[45., 52., 60., 64.], [41., 53., 60., 69.], [48., 55., 64., 67.], [43., 55., 62., 67.]], air: [69, 0, 0, 0, 0, 0, 72, 0, 76, 0, 0, 0, 0, 0, 0, 0, 74, 0, 0, 0, 72, 0, 0, 0, 67, 0, 0, 0, 0, 0, 0, 0, 69, 0, 0, 0, 0, 0, 72, 0, 79, 0, 0, 0, 76, 0, 0, 0, 74, 0, 0, 0, 0, 0, 72, 0, 74, 0, 0, 0, 0, 0, 0, 0] },
    Theme { bpm: 56., chant: Chant::Boite, nature: Nature::Grillons, acc: [[48., 55., 64., 67.], [40., 52., 59., 67.], [41., 53., 57., 60.], [48., 55., 60., 64.]], air: [79, 0, 76, 0, 72, 0, 0, 0, 74, 0, 71, 0, 67, 0, 0, 0, 69, 0, 72, 0, 76, 0, 0, 0, 72, 0, 0, 0, 0, 0, 0, 0, 79, 0, 76, 0, 84, 0, 0, 0, 83, 0, 79, 0, 74, 0, 0, 0, 76, 0, 72, 0, 69, 0, 0, 0, 72, 0, 0, 0, 0, 0, 0, 0] },
    Theme { bpm: 52., chant: Chant::Verre, nature: Nature::Scintille, acc: [[38., 50., 57., 64.], [45., 52., 59., 64.], [41., 53., 60., 67.], [48., 55., 62., 67.]], air: [81, 0, 0, 0, 0, 0, 76, 0, 0, 0, 0, 0, 74, 0, 0, 0, 72, 0, 0, 0, 0, 0, 0, 0, 79, 0, 0, 0, 0, 0, 0, 0, 74, 0, 0, 0, 0, 0, 81, 0, 0, 0, 0, 0, 76, 0, 0, 0, 84, 0, 0, 0, 0, 0, 79, 0, 74, 0, 0, 0, 0, 0, 0, 0] },
];
struct Zic { s: Son, seq: Mesure, th: usize, n0: u32, danger: f64, niveau: usize, va: bool }
impl Zic {
    fn jouer(&mut self, oui: bool) { self.va = oui; self.seq.arreter(); self.s.doux(oui); if oui { self.th = (self.niveau - 1) % 5; self.n0 = 0; self.seq.bpm = THEMES[self.th].bpm; } }
    fn suivre(&mut self) { if !self.va { return; } let (s, danger, voulu) = (self.s.clone(), self.danger, (self.niveau - 1) % 5); let (mut th, mut n0) = (self.th, self.n0); self.seq.suivre(&self.s, |n, t| { if (n - n0) % 8 == 0 && th != voulu { th = voulu; n0 = n; } pas(&s, &THEMES[th], n - n0, danger, t); }); (self.th, self.n0) = (th, n0); self.seq.bpm = THEMES[th].bpm; }
    fn note(&self, i: f64) -> f64 { midi(GAMME[(i.max(0.) as usize).min(15)]) }
    fn t(&self, f: f64, vers: f64, dur: f64, vol: f64, at: f64, attaque: f64) { self.s.ton(Ton { f, vers, dur, vol, at, attaque, ..TON }); }
    /// une note qui résonne
    fn r(&self, f: f64, dur: f64, vol: f64, at: f64, attaque: f64) { self.s.ton(Ton { f, dur, vol, at, attaque, salle: true, ..TON }); }
    fn b(&self, filtre: Filtre, f: f64, vers: f64, dur: f64, vol: f64, attaque: f64, salle: bool) { self.s.bruit(Bruit { filtre, f, vers, dur, vol, attaque, salle, ..BRUIT }); }
    fn goutte(&self, f: f64, vol: f64, at: f64) { self.t(f * 0.6, f * 1.3, 0.09, vol, at, 0.008); }
    fn carillon(&self, l: &[f64], ecart: f64, vol: f64) { for (i, n) in l.iter().enumerate() { let at = i as f64 * ecart; self.r(midi(*n), 0.9, vol, at, 0.008); self.r(midi(n + 12.), 0.5, vol * 0.22, at, 0.008); } }
    fn fait(&self, f: &Fait) { match f.nom.as_str() {
        "tir" => { self.t(300., 620., 0.13, 0.19, 0., 0.012); self.b(Filtre::Bande, 700., 1500., 0.12, 0.025, 0.02, false); } "rebond" => { self.r(523., 0.5, 0.13, 0., 0.006); self.r(1318., 0.35, 0.018, 0., 0.006); } "pose" => self.t(300., 220., 0.11, 0.24, 0., 0.008), "echange" => { self.goutte(440., 0.09, 0.); self.goutte(587., 0.08, 0.08); }
        "pop" => { let f = self.note(f.n(0)); self.goutte(f * 1.4, 0.12, 0.); self.b(Filtre::Bande, 2200., 0., 0.035, 0.03, 0.002, false); self.r(f, 0.75, 0.15, 0., 0.005); self.r(f * 2., 0.4, 0.035, 0., 0.005); }
        "plouf" => { let f = self.note(f.n(0)); self.r(f, 0.7, 0.11, 0., 0.008); self.goutte(f * 0.8, 0.08, 0.); self.b(Filtre::Grave, 900., 300., 0.22, 0.03, 0.02, true); }
        "bombe" => { self.t(130., 42., 0.6, 0.38, 0., 0.01); self.b(Filtre::Grave, 1100., 150., 0.5, 0.12, 0.012, true); } "cadeau" | "propre" => self.carillon(&[72., 76., 79., 84.], 0.08, 0.07), "coin" => for at in [0., 0.15] { self.s.ton(Ton { f: 420., vers: 320., forme: Forme::Triangle, dur: 0.1, vol: 0.07, at, attaque: 0.012, ..TON }); },
        "vite" => self.carillon(&[76., 72.], 0.16, 0.08), "niveau" => self.carillon(&[67., 72., 76., 79.], 0.13, 0.08), "perdu" => self.carillon(&[67., 64., 62., 60.], 0.28, 0.1), "fin" => self.carillon(&[60., 64., 67., 72., 76.], 0.12, 0.09), _ => {} } }
}
fn pas(s: &Son, th: &Theme, i: u32, danger: f64, t: f64) {
    let (p, q) = ((i % 64) as usize, i % 8); let a = th.acc[(p / 8) % 4]; let mesure = 240. / th.bpm; let h = |a: f64, b: f64| a + s.hasard() * (b - a);
    let v = |f: f64, dur: f64, vol: f64, t: f64, attaque: f64, vers: f64| s.ton(Ton { f, vers, dur, vol, t: Some(t), attaque, bus: Bus::Doux, ..TON }); let tri = |f: f64, dur, vol, attaque, nappe| s.ton(Ton { f, forme: Forme::Triangle, dur, vol, t: Some(t), attaque, nappe, bus: Bus::Doux, ..TON });
    if q == 0 {
        for m in &a[1..] { for d in [-4f64, 4.] { tri(midi(m + d / 100.), mesure * 1.35, 0.026, 0., true); } } v(midi(a[0]), mesure * 0.85, 0.2, t, 0.06, 0.);
        let t = t + h(0.2, mesure * 0.5); let souffle = |filtre, f, vers, q, dur, vol, attaque| s.bruit(Bruit { filtre, f, vers, q, dur, vol, attaque, t: Some(t), bus: Bus::Doux, ..BRUIT });
        match th.nature { Nature::Oiseaux => if s.hasard() < 0.4 { let f = h(2100., 2900.); for i in 0..2 + (s.hasard() * 3.) as i32 { let i = i as f64; v(f * (1. + i * 0.04), 0.09, 0.011, t + i * 0.13, 0.02, f * 1.18); } }, Nature::Brise => souffle(Filtre::Bande, 500., 900., 0.7, 3.6, 0.022, 1.6), Nature::Vagues => souffle(Filtre::Grave, 420., 240., 0.4, 4., 0.05, 1.7), Nature::Grillons => if s.hasard() < 0.6 { for i in 0..6 { v(3900., 0.05, 0.005, t + i as f64 * 0.085, 0.015, 0.); } }, Nature::Scintille => for _ in 0..3 { if s.hasard() < 0.5 { v(midi(GAMME[10 + (s.hasard() * 6.) as usize]), 1.3, 0.013, t + h(0., 3.), 0.02, 0.); } } }
    }
    if q == 3 || q == 6 { v(midi(a[if q == 3 { 2 } else { 3 }]), 1., 0.05, t, 0.012, 0.); }
    if th.air[p] > 0 && (i / 64) % 3 < 2 { let f = midi(th.air[p] as f64); let t = t + s.hasard() * 0.012; match th.chant { Chant::Kalimba => { v(f, 1.5, 0.16, t, 0.014, 0.); v(f * 2., 0.5, 0.014, t, 0.016, 0.); } Chant::Perle => { v(f, 1.9, 0.14, t, 0.022, 0.); v(f * 2., 0.8, 0.016, t, 0.03, 0.); v(f / 2., 1.5, 0.035, t, 0.04, 0.); } Chant::Flute => { v(f, 2., 0.13, t, 0.14, 0.); v(f * 2., 1.3, 0.018, t, 0.2, 0.); tri(f * 1.003, 1.8, 0.025, 0.18, false); } Chant::Boite => { v(f * 2., 1.8, 0.055, t, 0.012, 0.); v(f, 1.6, 0.08, t, 0.016, 0.); } Chant::Verre => { v(f, 3.2, 0.1, t, 0.05, 0.); v(f * 2.004, 2.4, 0.03, t, 0.08, 0.); v(f, 2.2, 0.03, t + 0.55, 0.05, 0.); } } }
    if danger > 0.35 && q % 4 == 0 { v(70., 0.22, 0.2 * danger, t, 0.015, 52.); v(66., 0.2, 0.13 * danger, t + 0.2, 0.015, 50.); } // un cœur qui bat, sans affoler
}
struct Pop { p: Partie, z: Zic }
pub fn ouvrir(o: &[u8], graine: u64, c: &mut Cadre) -> super::Ouvert { let p = pop::ouvrir(o, graine)?; Ok((Decor::Monde(p.dessus()), Box::new(Pop { p, z: Zic { s: c.son.clone(), seq: Mesure::nouvelle(72., 2.), th: 0, n0: 0, danger: 0., niveau: 1, va: false } }))) }
fn ton_record(c: &Cadre) -> String { if c.best > 0. { format!("Ton record : {}", nf(c.best)) } else { String::new() } }
impl Jeu for Pop {
    fn image(&mut self) -> Image<'_> { let (i, ombres) = (self.p.image(), self.p.ombres()); Image::Monde { m: self.p.monde(), i, ombres } }
    fn accueil(&mut self, c: &mut Cadre) -> Fiche { c.vue.capsules.clear(); Fiche { titre: "Pop".into(), lignes: vec!["Trois bulles pareilles, et pop !".into(), "Les gros coups donnent une surprise.".into()], gestes: vec![geste("cote", "viser"), geste("a", "lancer"), geste("b", "prendre l’autre bulle")], record: ton_record(c), rangs: vec![vec![principal("jouer", "Jouer"), quitter()]], ..Fiche::default() } }
    fn commencer(&mut self, _: &mut Cadre) { self.p.commencer(); (self.z.danger, self.z.niveau) = (0., 1); self.z.jouer(true); }
    fn pause(&mut self, oui: bool, _: &mut Cadre) { self.p.pause(oui); self.z.jouer(!oui); }
    fn avancer(&mut self, dt: f64, k: &Commandes, aspect: f64, c: &mut Cadre) {
        // la croix vise comme les flèches du site ; le manche et le pouce dosent
        let mut t = 0; if c.vue.phase == Phase::Jeu { t = k.tient(Touche::Gauche) as u32 | (k.tient(Touche::Droite) as u32) << 1; for (q, d) in [(Touche::Gauche, -0.01), (Touche::Droite, 0.01)] { if k.neuve(q) { self.p.viser(self.p.angle() + d); } } if t == 0 { let x = k.manche.0; self.p.viser(self.p.angle() + x * x.abs() * 1.7 * dt); } if k.neuve(Touche::A) { self.p.tirer(); } if k.neuve(Touche::B) || k.neuve(Touche::X) { self.p.echanger(); } }
        self.p.avancer(dt, t, aspect); let l = lire_faits(&self.p.faits());
        for f in l { self.z.fait(&f); let (x, y) = (f.n(1) / 100., f.n(2) / 100.); match f.nom.as_str() { "plus" => c.envol(format!("+{}", nf(f.n(0))), x, y, false, false), "grosplus" => c.envol(format!("+{}", nf(f.n(0))), x, y, true, false), "vite" => c.envol(format!("Vite ! {:.0}", f.n(0)), x, y, true, true), "ouf" => c.mot("Ouf !"), "magnifique" => c.gros("Magnifique !"), "splendide" => c.mot("Splendide !"), "propre" => c.gros("Tout propre ! +1\u{a0}000"), "niveau" => c.gros(&format!("Niveau {:.0}", f.n(0))), "perdu" => { c.taire(); self.z.jouer(false); c.vue.capsules.clear(); }
            "fin" => { let neuf = c.record(f.n(0)); c.vue.phase = Phase::Fin; c.taire(); self.z.jouer(false); c.fiche(Fiche { titre: nf(f.n(0)), record: if neuf { "Nouveau record !".into() } else { ton_record(c) }, lignes: vec![format!("{} bulle{}, niveau {:.0}", nf(f.n(1)), s(f.n(1)), f.n(2))], rangs: vec![vec![principal("rejouer", "Rejouer"), quitter()]], ..Fiche::default() }); } _ => {} } }
        if c.vue.phase == Phase::Jeu { let t = self.p.tableau(); c.vue.capsules = vec![capsule("gauche", "bulle", nf(t[0]))]; if c.best > 0. { c.vue.capsules.push(capsule("droite", "etoile", nf(c.best))); } c.voile("#ff1f4c", if t[5] > 0. { 0.65 + (t[8] * 9.).sin() * 0.2 } else { (t[4] - 0.3).max(0.) * 0.7 * (0.8 + 0.2 * (t[8] * 5.).sin()) }); (self.z.danger, self.z.niveau) = (t[4], t[3].max(1.) as usize); self.z.suivre(); }
    }
    fn sortir(&mut self, c: &mut Cadre) { if c.vue.phase == Phase::Pause { c.record(self.p.tableau()[1]); } self.z.jouer(false); }
    fn robot(&mut self, a: f64) { self.p.robot(a, 1.2); }
}
