//! Splatch : un monde blanc, des boules de peinture, et tout s'éveille en couleur. Repris de games/splatch/jeu.js et musique.js. Modèle des jeux qu'on touche du doigt : la main de `Curseur` vise, le clic lance.
use crate::{cadre::*, son::*}; use splatch::Partie; use vivant::Regles;
const COUL: [(&str, &str); 8] = [("#ff2e5b", "Rouge"), ("#ff8a14", "Orange"), ("#ffd21a", "Jaune"), ("#27c95e", "Vert"), ("#12a8ff", "Bleu"), ("#7b4bff", "Violet"), ("#ff6fcb", "Rose"), ("#ffffff", "Arc-en-ciel")]; const MONDES: usize = 4;
struct Air { bpm: f64, g: [f64; 10], a: [[f64; 4]; 4], m: [i8; 32] }
const AIRS: [Air; 4] = [
    Air { bpm: 104., g: [60., 62., 64., 67., 69., 72., 74., 76., 79., 81.], a: [[48., 55., 64., 67.], [45., 52., 60., 67.], [41., 48., 57., 64.], [43., 50., 59., 62.]], m: [4, -1, 5, 6, -1, 5, 4, -1, 3, -1, 4, 2, -1, -1, 3, -1, 5, -1, 6, 7, -1, 6, 5, -1, 4, -1, 3, 4, -1, -1, -1, -1] },
    Air { bpm: 88., g: [62., 64., 66., 69., 71., 74., 76., 78., 81., 83.], a: [[50., 57., 66., 69.], [47., 54., 62., 69.], [43., 50., 59., 66.], [45., 52., 61., 64.]], m: [5, -1, -1, 4, 3, -1, 4, -1, 5, -1, -1, 7, 6, -1, -1, -1, 5, -1, -1, 4, 3, -1, 2, -1, 3, -1, 1, -1, 2, -1, -1, -1] },
    Air { bpm: 122., g: [65., 67., 69., 72., 74., 77., 79., 81., 84., 86.], a: [[41., 53., 57., 60.], [48., 55., 58., 64.], [46., 53., 58., 62.], [48., 52., 58., 60.]], m: [5, 5, -1, 4, 3, -1, 2, -1, 3, 3, -1, 2, 1, -1, 0, -1, 5, 5, -1, 6, 7, -1, 6, 5, 4, -1, 3, -1, 5, -1, -1, -1] },
    Air { bpm: 80., g: [57., 60., 62., 64., 67., 69., 72., 74., 76., 79.], a: [[45., 52., 59., 64.], [41., 48., 57., 64.], [48., 55., 62., 64.], [43., 50., 57., 62.]], m: [5, -1, -1, -1, 7, -1, -1, 8, -1, -1, 6, -1, -1, -1, -1, -1, 5, -1, -1, -1, 6, -1, -1, 4, -1, -1, 3, -1, -1, -1, -1, -1] }];
/// la boîte à musique de chaque monde, qui s'étoffe à mesure qu'il se colore
struct Zic { s: Son, seq: Mesure, va: bool, i: usize, part: f64, fete: bool, der: f64 }
impl Zic {
    fn jouer(&mut self, oui: bool) { self.va = oui; self.seq.arreter(); }
    fn monde(&mut self, i: usize) { self.i = i % 4; self.seq.bpm = AIRS[self.i].bpm; self.seq.arreter(); (self.part, self.fete) = (0., false); }
    fn suivre(&mut self) { if !self.va { return; } let (s, a, part, fete) = (self.s.clone(), &AIRS[self.i], self.part, self.fete); self.seq.suivre(&self.s, |n, t| pas(&s, a, part, fete, n as usize, t)); }
    fn lance(&self) { self.s.bruit(Bruit { dur: 0.13, vol: 0.07, filtre: Filtre::Bande, f: 700., vers: 2200., q: 1.2, ..BRUIT }); }
    /// un « splatch » mouillé et la note de sa couleur
    fn tache(&mut self, c: usize, fort: bool) { let n = self.s.maintenant(); if n - self.der < 0.045 { return; } self.der = n; self.s.bruit(Bruit { dur: 0.11, vol: 0.3, filtre: Filtre::Grave, f: 1500., vers: 260., ..BRUIT }); self.s.bruit(Bruit { dur: 0.16, vol: 0.07, filtre: Filtre::Bande, f: 2600., vers: 900., at: 0.02, ..BRUIT }); self.s.ton(Ton { f: 260. + self.s.hasard() * 60., vers: 85., dur: 0.1, vol: 0.22, ..TON }); self.s.corde(midi(AIRS[self.i].g[c % 7 + if fort { 3 } else { 0 }]), 0.3, 0.55, 0., None, Bus::Jeu); }
    fn eveil(&self, quoi: &str, i: usize) { for (j, k) in [0, 2, 4, 7].into_iter().enumerate() { let f = midi(AIRS[self.i].g[(k + i % 3).min(9)] + 12.); let at = j as f64 * 0.07; self.s.ton(Ton { f, forme: Forme::Triangle, dur: 0.32, vol: 0.13, at, salle: true, ..TON }); self.s.ton(Ton { f: f * 2., dur: 0.4, vol: 0.05, at, salle: true, ..TON }); } self.cri(quoi); }
    fn fin(&self) { for (i, f) in [523., 659., 784., 1046., 784., 1046., 1318.].into_iter().enumerate() { let at = i as f64 * 0.1; self.s.ton(Ton { f, forme: Forme::Carre, dur: 0.16, vol: 0.12, at, ..TON }); self.s.ton(Ton { f: f / 2., forme: Forme::Triangle, dur: 0.16, vol: 0.14, at, ..TON }); } for i in 0..10 { self.s.corde(midi(AIRS[self.i].g[i] + 12.), 0.26, 0.7, 0.6 + i as f64 * 0.06, None, Bus::Jeu); } }
    fn cri(&self, quoi: &str) {
        use Forme::*; let s = |f: f64, vers: f64, forme: Forme, dur: f64, vol: f64, at: f64, attaque: f64| self.s.ton(Ton { f, vers, forme, dur, vol, at, attaque, salle: true, ..TON }); let b = |filtre, f, vers, dur, vol, at, attaque| self.s.bruit(Bruit { filtre, f, vers, dur, vol, at, attaque, ..BRUIT }); let k = 0.004;
        match quoi {
            "mouton" => for i in 0..7 { s(if i % 2 > 0 { 330. } else { 370. }, 0., Scie, 0.075, 0.07, 0.3 + i as f64 * 0.06, k); }, "oiseau" => for i in 0..4 { let i = i as f64; s(2100. + i * 160., 2900., Rond, 0.08, 0.08, 0.25 + i * 0.12, k); }, "cloche" => for at in [0.3, 1., 1.7] { for (m, v) in [(1., 0.16), (2.4, 0.07), (3., 0.05)] { s(392. * m, 0., Rond, 1.5, v, at, k); } }, "grave" => s(98., 82., Triangle, 0.9, 0.3, 0.3, k),
            "baleine" => { s(160., 420., Rond, 0.9, 0.18, 0.3, 0.2); s(420., 210., Rond, 0.9, 0.15, 1.1, 0.1); } "nuage" => b(Filtre::Aigu, 4000., 0., 1., 0.06, 0.3, 0.3), "manege" => for (i, n) in [0., 4., 7., 12., 7., 12., 16.].into_iter().enumerate() { s(midi(72. + n), 0., Carre, 0.12, 0.04, 0.3 + i as f64 * 0.11, k); }, "elephant" => { s(300., 620., Scie, 0.5, 0.09, 0.3, 0.06); s(304., 628., Carre, 0.5, 0.04, 0.3, 0.06); }
            "train" => for at in [0.3, 0.75] { for f in [523., 659., 784.] { s(f, 0., Triangle, 0.32, 0.09, at, 0.03); } }, "tambour" => for at in [0.25, 0.4, 0.55, 0.85] { self.s.taiko(0.4, 110., Some(self.s.maintenant() + at), Bus::Jeu); }, "fusee" => { b(Filtre::Grave, 300., 1800., 1.6, 0.22, 0.2, 0.4); s(110., 660., Rond, 1.5, 0.12, 0.3, 0.3); } "soucoupe" => for i in 0..8 { let (a, z) = if i % 2 > 0 { (640., 820.) } else { (820., 640.) }; s(a, z, Rond, 0.13, 0.09, 0.25 + i as f64 * 0.11, k); },
            "martien" => for (i, f) in [500., 760., 620., 980.].into_iter().enumerate() { s(f, f * 1.3, Carre, 0.07, 0.05, 0.28 + i as f64 * 0.1, k); }, "cristal" => for i in 0..6 { let i = i as f64; s(1568. * (1. + i * 0.25), 0., Rond, 0.7, 0.05, 0.25 + i * 0.08, k); }, _ => {} }
    }
}
fn pas(s: &Son, air: &Air, part: f64, fete: bool, n: usize, t: f64) {
    let (a, i, d) = (air.a[(n >> 3) % 4], n % 8, 30. / air.bpm); let o = |f: f64, dur: f64, vol: f64| Ton { f, dur, vol, t: Some(t), bus: Bus::Musique, ..TON }; let b = |filtre, f, dur, vol, salle| s.bruit(Bruit { filtre, f, dur, vol, salle, t: Some(t), bus: Bus::Musique, ..BRUIT });
    if part > 0.02 || i % 4 == 0 { s.corde(midi(a[[0, 2, 1, 3, 2, 3, 1, 2][i]] + 12.), if i % 4 > 0 { 0.13 } else { 0.2 }, 0.45, 0., Some(t), Bus::Musique); } if part > 0.15 && (i == 0 || i == 5) { s.ton(Ton { forme: Forme::Triangle, attaque: 0.01, ..o(midi(a[0] - if a[0] > 45. { 12. } else { 0. }), d * 2.4, 0.3) }); } if part > 0.3 && i % 2 > 0 { b(Filtre::Aigu, 7000., 0.035, 0.06, false); }
    if part > 0.45 && i == 0 { for q in &a[1..] { s.ton(Ton { attaque: d * 2., salle: true, ..o(midi(q + 12.), d * 8., 0.05) }); } } if part > 0.6 && i % 4 == 0 { s.ton(Ton { vers: 45., ..o(120., 0.18, 0.34) }); } if part > 0.6 && i % 4 == 2 { b(Filtre::Bande, 1800., 0.09, 0.09, true); }
    let q = air.m[n % 32]; if (part > 0.5 || fete) && q >= 0 { let g = air.g[q as usize]; s.ton(Ton { forme: Forme::Triangle, salle: true, ..o(midi(g + 12.), d * 1.7, if fete { 0.17 } else { 0.1 }) }); if fete { s.ton(Ton { salle: true, ..o(midi(g + 24.), d * 1.2, 0.07) }); } }
}
fn temps(s: f64) -> String { format!("{} min {:02}", s as u32 / 60, s as u32 % 60) }
struct Splatch { p: Partie, z: Zic, main: Curseur, t: Vec<f64>, /// le monde qui attend derrière l'écran fermé, et depuis quand
    vers: Option<(usize, f64)>, robot: bool, cadence: f64 }
pub fn ouvrir(o: &[u8], graine: u64, c: &mut Cadre) -> super::Ouvert { let p = splatch::ouvrir(o, graine, false)?; let t = p.tableau(); Ok((Decor::Monde(vec![]), Box::new(Splatch { p, z: Zic { s: c.son.clone(), seq: Mesure::nouvelle(104., 2.), va: false, i: 0, part: 0., fete: false, der: 0. }, main: Curseur::default(), t, vers: None, robot: false, cadence: 0. }))) }
impl Splatch {
    fn marque(&self, c: &Cadre) -> String { match c.lire("splatch:temps").and_then(|v| v.parse::<f64>().ok()).filter(|v| *v > 0.) { Some(t) => format!("les {MONDES} mondes en {}", temps(t)), None => format!("{} monde{} sur {MONDES}", nf(c.best), s(c.best)) } }
    fn suivant(&mut self, c: &mut Cadre) {
        let r = self.p.suivant(); if r == 0 { return; } if r & 1 > 0 { self.vers = Some((self.t[0] as usize + 1, 0.)); c.vue.iris = true; c.aide("", ""); return; }
        let t = self.t[5]; let neuf = c.lire("splatch:temps").and_then(|v| v.parse::<f64>().ok()).is_none_or(|a| a <= 0. || t < a); if neuf { c.ecrire("splatch:temps", format!("{}", t as u32)); } self.z.fin(); self.z.jouer(false); c.vue.phase = Phase::Fin; c.taire(); c.aide("", "");
        c.fiche(Fiche { titre: "Quel artiste !".into(), lignes: vec![format!("{MONDES} mondes coloriés en {}", temps(t))], record: if neuf { "Nouveau record !".into() } else { format!("Ton record : {}", self.marque(c)) }, rangs: vec![vec![principal("rejouer", "Rejouer"), quitter()]], ..Fiche::default() });
    }
}
impl Jeu for Splatch {
    fn image(&mut self) -> Image<'_> { Image::Vivant(&mut self.p) }
    fn accueil(&mut self, c: &mut Cadre) -> Fiche { c.vue.capsules.clear(); Fiche { titre: "Splatch".into(), lignes: vec!["Le monde est tout blanc.".into(), "Lance ta peinture, et tout s’éveille !".into()], gestes: vec![geste("manche", "viser, et tourner au bord de l’écran"), geste("a", "lancer la peinture"), geste("b", "changer de couleur")], record: if c.best > 0. { format!("Ton record : {}", self.marque(c)) } else { String::new() }, rangs: vec![vec![principal("jouer", "Jouer"), quitter()]], ..Fiche::default() } }
    fn commencer(&mut self, c: &mut Cadre) { self.vers = None; c.vue.iris = false; self.main = Curseur::default(); self.p.commencer(); self.t = self.p.tableau(); self.z.monde(0); self.z.jouer(true); }
    fn pause(&mut self, oui: bool, _: &mut Cadre) { self.p.pause(oui); self.z.jouer(!oui); }
    fn avancer(&mut self, dt: f64, k: &Commandes, aspect: f64, c: &mut Cadre) {
        if let Some((i, t)) = &mut self.vers { *t += dt; if *t > 0.4 { let i = *i; self.vers = None; self.p.charger(i); c.vue.iris = false; } }
        let gagne = self.t[6] > 0.; if c.vue.phase == Phase::Jeu && self.vers.is_none() {
            if gagne { if self.t[6] > 1.6 { c.aide("a", if self.t[0] as usize + 1 < MONDES { "Monde suivant" } else { "Fini !" }); if k.neuve(Touche::A) { self.suivant(c); } } c.vue.main = None; }
            else {
                self.main.mener(dt, k, aspect, &[]); let (x, y) = (self.main.x, self.main.y); self.p.viser(x, y); if k.neuve(Touche::A) { self.p.toucher(1, x, y, true); } if k.tient(Touche::A) { self.p.glisser(1, x, y); } else { self.p.lacher(1); } if k.neuve(Touche::B) { self.p.choisir(self.t[10] as i32 + 1); self.z.s.clic(); }
                let pousse = k.pousse().0; self.p.tourner(if k.tient(Touche::L) { -1. } else if k.tient(Touche::R) { 1. } else if x < 0.03 && pousse < -0.2 { pousse } else if x > 0.97 && pousse > 0.2 { pousse } else { 0. }); c.vue.main = self.main.montrer(k.tient(Touche::A));
                if self.robot { self.cadence += dt * 6.; if self.cadence > 1. { self.cadence -= 1.; let vu = self.p.robot(); self.p.tourner(if vu { 0. } else { 1. }); } }
            }
        }
        self.p.avancer(dt, 0, aspect); self.t = self.p.tableau();
        for f in lire_faits(&self.p.faits()) { match f.nom.as_str() {
            "monde" => { self.z.monde(f.n(0) as usize); } "lance" => self.z.lance(), "tache" => self.z.tache(f.n(0) as usize, f.oui(1)), "eveil" => if c.vue.phase == Phase::Jeu { self.z.eveil(f.mot(0), f.n(1) as usize); self.z.part = f.n(1) / self.t[2].max(1.); self.z.fete = f.oui(3); },
            "gagne" => { c.record(f.n(0)); self.z.fin(); (self.z.part, self.z.fete) = (1., true); c.gros("Bravo !"); } _ => {} } }
        if c.vue.phase == Phase::Jeu { let (i, q) = (self.t[10] as usize % 8, self.t[11] as usize % 7); c.vue.capsules = vec![jauge("gauche", "monde", self.t[0] as u32 + 1, MONDES as u32), capsule("centre", "", String::new()).part(self.t[1] / self.t[2].max(1.)).teinte(COUL[q].0), capsule("droite", "pinceau", COUL[i].1.into()).teinte(COUL[if i > 6 { q } else { i }].0)]; if !gagne { c.aide("", ""); } }
        self.z.suivre();
    }
    fn sortir(&mut self, _: &mut Cadre) { self.z.jouer(false); }
    fn robot(&mut self, a: f64) { self.robot = a >= 0.; }
}
