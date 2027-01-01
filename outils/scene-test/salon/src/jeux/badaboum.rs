//! Badaboum : la grue balance des objets, on les lâche pour bâtir la tour la plus haute. Repris de games/badaboum/jeu.js et bruits.js.
use crate::{cadre::*, son::*}; use badaboum::Partie; use vivant::Regles;
const TEMPO: f64 = 112.; const BALANCE: f64 = 0.3; const LIEUX: [&str; 3] = ["Les toits !", "Les nuages !", "Les étoiles !"];
const A1: [u8; 64] = [65, 0, 68, 69, 0, 72, 0, 69, 74, 0, 72, 0, 69, 0, 0, 0, 64, 0, 66, 67, 0, 70, 0, 67, 72, 0, 70, 0, 67, 0, 0, 0, 64, 0, 66, 67, 0, 70, 0, 67, 74, 0, 73, 0, 72, 0, 70, 0, 69, 0, 72, 0, 65, 0, 64, 0, 65, 0, 0, 0, 0, 0, 0, 0];
const B1: [u8; 64] = [58, 0, 62, 0, 65, 0, 62, 0, 67, 0, 65, 0, 62, 0, 0, 0, 57, 0, 60, 0, 65, 0, 60, 0, 69, 0, 65, 0, 60, 0, 0, 0, 59, 0, 62, 0, 67, 0, 62, 0, 71, 0, 67, 0, 65, 0, 62, 0, 60, 61, 62, 63, 64, 65, 66, 67, 72, 0, 0, 0, 72, 0, 0, 0];
const ACA: [[f64; 3]; 8] = [[41., 57., 60.], [41., 57., 60.], [36., 58., 64.], [36., 58., 64.], [36., 58., 64.], [36., 58., 64.], [41., 57., 60.], [41., 57., 60.]]; const ACB: [[f64; 3]; 8] = [[46., 58., 62.], [46., 58., 62.], [41., 57., 60.], [41., 57., 60.], [43., 59., 65.], [43., 59., 65.], [36., 58., 64.], [36., 58., 64.]];
/// une petite fanfare de dessin animé, et un cri rond pour chaque objet
struct Fanfare { s: Son, seq: Mesure, va: bool, etage: usize }
/// où et quand : instant donné ou retard, musique ou bruitage
#[derive(Clone, Copy)] struct Q { t: Option<f64>, at: f64, bus: Bus }
fn la(at: f64) -> Q { Q { t: None, at, bus: Bus::Jeu } }
fn ton(s: &Son, f: f64, vers: f64, forme: Forme, dur: f64, vol: f64, attaque: f64, salle: bool, q: Q) { s.ton(Ton { f, vers, forme, dur, vol, at: q.at, t: q.t, attaque, salle, bus: q.bus, ..TON }); }
/// un instrument à vent : la note glisse de `de` demi-tons ; sourd, donc plus doux qu'une scie nue
fn souffle(s: &Son, n: f64, de: f64, forme: Forme, dur: f64, vol: f64, q: Q) { let k = match forme { Forme::Scie => 0.5, Forme::Carre => 0.35, _ => 1. }; ton(s, midi(n + de * 0.3), midi(n), forme, dur * 1.35, vol * k, 0.018, false, q); ton(s, midi(n), 0., Forme::Rond, dur * 1.3, vol * (1. - k) * 0.9, 0.018, true, q); }
fn bois(s: &Son, n: f64, vol: f64, dur: f64, q: Q) { ton(s, midi(n), 0., Forme::Rond, dur, vol, 0.004, true, q); ton(s, midi(n) * 3.9, 0., Forme::Rond, 0.05, vol * 0.13, 0.004, false, q); }
fn wah(s: &Son, n: f64, dur: f64, vol: f64, q: Q) { ton(s, midi(n + 1.), midi(n - 1.5), Forme::Scie, dur * 1.3, vol * 0.5, 0.04, true, q); ton(s, midi(n + 1.), midi(n - 1.5), Forme::Rond, dur * 1.3, vol * 0.6, 0.04, false, q); }
/// une voix : une note qui passe par ces hauteurs
fn voix(s: &Son, l: &[f64], dur: f64, vol: f64, at: f64) { let d = dur / (l.len() - 1) as f64; for (i, w) in l.windows(2).enumerate() { let q = la(at + i as f64 * d); ton(s, w[0], w[1], Forme::Scie, d * 2., vol * 0.45, 0.03, false, q); ton(s, w[0] * 2., w[1] * 2., Forme::Rond, d * 1.8, vol * 0.35, 0.03, false, q); } }
impl Fanfare {
    fn jouer(&mut self, oui: bool) { self.va = oui; self.seq.arreter(); }
    fn suivre(&mut self) {
        if !self.va { return; } let (s, etage, croche) = (self.s.clone(), self.etage, 30. / TEMPO); use Forme::*;
        self.seq.suivre(&self.s, |n, t0| {
            let n = n as usize; let (k, i) = (n % 8, n % 64); let (mes, partie) = (i >> 3, (n >> 6) % 4); let pont = partie == 2; let (air, ac) = if pont { (&B1, &ACB) } else { (&A1, &ACA) }; let a = ac[mes]; let t = t0 + if k % 2 > 0 { croche * BALANCE } else { 0. }; let (m, arret) = (air[i] as f64, pont && mes == 7); let q = Q { t: Some(t), at: 0., bus: Bus::Musique }; let long = air[(i + 1) % 64] == 0 && air[(i + 2) % 64] == 0; let d = if long { croche * 1.5 } else { croche * 0.72 };
            let tuba = |n: f64, vol: f64, d: f64| souffle(&s, n, -2., Triangle, d, vol, q);
            if !arret { if k == 0 { tuba(a[0], 0.5, 0.2); } if k == 4 { tuba(a[0] + if a[0] > 40. { -5. } else { 7. }, 0.45, 0.2); } if k == 7 && mes % 2 > 0 { tuba(ac[(mes + 1) % 8][0] - 1., 0.32, 0.12); } if k == 2 || k == 6 { for n in &a[1..] { bois(&s, *n, 0.13, 0.16, q); } } if k % 2 == 0 { s.bruit(Bruit { filtre: Filtre::Bande, f: 2200., q: 0.6, dur: 0.05, vol: if k % 4 > 0 { 0.07 } else { 0.035 }, attaque: 0.01, t: q.t, bus: q.bus, ..BRUIT }); } }
            if etage > 0 && !arret && k % 4 == 0 { ton(&s, 105., 48., Rond, 0.14, 0.32, 0.004, false, q); } if k == 3 || k == 6 && mes % 4 == 3 { let f = if k == 3 { 430. } else { 340. }; ton(&s, f, f * 0.8, Rond, 0.06, 0.14, 0.004, false, q); }
            if m > 0. { if pont { souffle(&s, m, -1., Scie, d, 0.2, q); if etage > 0 { bois(&s, m + 12., 0.1, 0.32, q); } } else if etage < 2 { souffle(&s, m, -0.6, Carre, d, 0.17, q); if partie > 0 { bois(&s, m, 0.16, 0.32, q); } } else if etage == 2 { bois(&s, m, 0.3, 0.5, q); souffle(&s, m - 12., -0.6, Carre, d, 0.1, q); } else { ton(&s, midi(m - 1.), midi(m), Rond, croche * if long { 3. } else { 1.3 }, 0.2, 0.05, true, q); bois(&s, m, 0.12, 0.5, q); } }
            if !pont && mes == 7 && k == 2 { wah(&s, 60., croche * 1.3, 0.22, q); } if !pont && mes == 7 && k == 4 { wah(&s, if partie == 1 { 55. } else { 53. }, croche * 2.6, 0.22, q); } if !pont && mes % 4 == 1 && k == 5 { bois(&s, 65., 0.14, 0.32, q); bois(&s, 60., 0.14, 0.32, Q { t: Some(t + croche * 0.8), ..q }); }
            if etage > 2 && k == 0 { for n in &a[1..] { s.ton(Ton { f: midi(n + 12.), dur: croche * 8., vol: 0.025, nappe: true, salle: true, t: q.t, bus: q.bus, ..TON }); } }
        });
    }
    fn b(&self, filtre: Filtre, f: f64, vers: f64, dur: f64, vol: f64) { self.s.bruit(Bruit { filtre, f, vers, dur, vol, ..BRUIT }); }
    fn r(&self, f: f64, vers: f64, dur: f64, vol: f64, at: f64) { ton(&self.s, f, vers, Forme::Rond, dur, vol, 0.004, false, la(at)); }
    fn boum(&self, v: f64) { let k = (v / 9.).min(1.); self.r(120. + 30. * self.s.hasard(), 42., 0.22 + k * 0.15, 0.2 + k * 0.4, 0.); self.b(Filtre::Grave, 500., 120., 0.12, 0.08 + k * 0.14); }
    fn fanfare(&self, grande: bool) { let l: &[f64] = if grande { &[53., 57., 60., 65., 60., 65., 69.] } else { &[53., 57., 60., 65.] }; for (i, n) in l.iter().enumerate() { let q = la(i as f64 * 0.12); souffle(&self.s, *n, -1., Forme::Scie, if i + 1 == l.len() { 0.5 } else { 0.11 }, 0.2, q); bois(&self.s, n + 12., 0.14, 0.32, q); } }
    fn cri(&self, nom: &str) { let s = &self.s; let g = Filtre::Grave; match nom {
        "canape" => { self.r(150., 260., 0.16, 0.25, 0.); self.r(230., 120., 0.2, 0.2, 0.15); self.b(g, 600., 180., 0.3, 0.12); } "piano" => for n in [36., 48., 51., 54., 57., 60.] { ton(s, midi(n), 0., Forme::Triangle, 1.2, 0.1, 0.004, true, la(0.)); }, "vache" => voix(s, &[150., 175., 170., 118.], 0.95, 0.4, 0.), "gateau" => { self.b(g, 800., 180., 0.18, 0.22); self.r(280., 95., 0.18, 0.28, 0.); }
        "baignoire" => { for at in [0., 0.17] { voix(s, &[330., 420., 290.], 0.14, 0.25, at); } for i in 0..4 { let i = i as f64; self.r(200. + i * 60., 380. + i * 60., 0.07, 0.13, 0.3 + i * 0.07); } } "frigo" => { ton(s, 82., 60., Forme::Triangle, 0.4, 0.32, 0.004, false, la(0.)); bois(s, 64., 0.1, 0.35, la(0.05)); bois(s, 60., 0.1, 0.35, la(0.12)); } "laveuse" => for i in 0..6 { let (a, z) = if i % 2 > 0 { (150., 110.) } else { (210., 150.) }; self.r(a, z, 0.07, 0.2, i as f64 * 0.08); }, "elephant" => voix(s, &[200., 310., 390., 340., 280.], 0.75, 0.36, 0.),
        "voiture" => for at in [0., 0.2] { voix(s, &[233., 233.], 0.13, 0.28, at); voix(s, &[294., 294.], 0.13, 0.22, at); }, "tortue" => { self.r(380., 250., 0.12, 0.24, 0.); self.r(460., 300., 0.14, 0.22, 0.14); } "lit" => for i in 0..4 { let i = i as f64; ton(s, 170. + i * 25., 330. - i * 25., Forme::Triangle, 0.1, 0.2 / (1. + i * 0.3), 0.004, false, la(i * 0.11)); }, "hamburger" => voix(s, &[190., 110.], 0.24, 0.34, 0.), "theiere" => for (n, at, v) in [(72., 0., 0.16), (76., 0.07, 0.14), (74., 0.14, 0.12)] { bois(s, n, v, 0.35, la(at)); }, "livres" => { self.b(g, 900., 220., 0.1, 0.3); self.r(130., 80., 0.12, 0.2, 0.); }
        "tele" => for (i, n) in [60., 67., 64., 72.].into_iter().enumerate() { bois(s, n, 0.16, 0.2, la(i as f64 * 0.08)); }, "tambour" => for (at, v) in [(0., 0.6), (0.15, 0.35), (0.24, 0.4)] { self.r(150., 58., 0.3, v, at); }, "fromage" => for at in [0., 0.13] { voix(s, &[520., 640., 500.], 0.1, 0.18, at); }, "mouton" => voix(s, &[240., 262., 238., 258., 232., 248., 220.], 0.6, 0.36, 0.), _ => {} } }
}
struct Badaboum { p: Partie, z: Fanfare, t: Vec<f64> }
pub fn ouvrir(o: &[u8], graine: u64, c: &mut Cadre) -> super::Ouvert { let mut p = badaboum::ouvrir(o, graine, false, 16. / 9.)?; p.densite(1.); let t = p.tableau(); Ok((Decor::Monde(p.dessus()), Box::new(Badaboum { p, z: Fanfare { s: c.son.clone(), seq: Mesure::nouvelle(TEMPO, 2.), va: false, etage: 0 }, t }))) }
fn ton_record(c: &Cadre) -> String { if c.best > 0. { format!("Ton record : {} m", nf(c.best)) } else { String::new() } }
impl Jeu for Badaboum {
    fn image(&mut self) -> Image<'_> { Image::Vivant(&mut self.p) }
    fn accueil(&mut self, c: &mut Cadre) -> Fiche { c.vue.capsules.clear(); Fiche { titre: "Badaboum".into(), lignes: vec!["Empile tout, le plus haut possible.".into(), "Trois objets par terre, et badaboum !".into()], gestes: vec![geste("a", "lâcher l’objet")], record: ton_record(c), rangs: vec![vec![principal("jouer", "Jouer"), quitter()]], ..Fiche::default() } }
    fn commencer(&mut self, c: &mut Cadre) { self.p.record(c.best); self.p.commencer(); self.t = self.p.tableau(); self.z.etage = 0; self.z.jouer(true); }
    fn pause(&mut self, oui: bool, _: &mut Cadre) { self.p.pause(oui); self.z.jouer(!oui); }
    fn avancer(&mut self, dt: f64, k: &Commandes, aspect: f64, c: &mut Cadre) {
        if c.vue.phase == Phase::Jeu && (k.neuve(Touche::A) || k.neuve(Touche::B) || k.neuve(Touche::Bas)) { self.p.lacher(); } self.p.avancer(dt, 0, aspect); self.t = self.p.tableau();
        for f in lire_faits(&self.p.faits()) { let z = &mut self.z; match f.nom.as_str() {
            "lacher" => z.r(560., 190., 0.42, 0.12, 0.), "boum" => z.boum(f.n(0)), "cri" => z.cri(f.mot(0)), "eclate" => { z.b(Filtre::Bande, 900., 0., 0.06, 0.3); z.r(420., 110., 0.08, 0.22, 0.); } "plancher" => z.fanfare(false), "battu" => { c.mot("Record battu !"); z.fanfare(false); }
            "parfait" => { let n = f.n(0); for (i, q) in [0., 4., 7., 12.].into_iter().enumerate() { bois(&z.s, 60. + n.min(4.) * 2. + q, 0.22, 0.35, la(i as f64 * 0.06)); } c.mot(&if f.oui(1) { "Un cœur !".into() } else if n > 1. { format!("Parfait ×{n:.0}") } else { "Parfait !".into() }); } "perdu" => { wah(&z.s, 57., 0.2, 0.3, la(0.)); wah(&z.s, 53., 0.42, 0.3, la(0.22)); if f.n(0) > 0. { c.mot("Oups !"); } }
            "palier" => { let n = f.n(0) as usize; c.gros(LIEUX.get(n.wrapping_sub(1)).unwrap_or(&"Encore plus haut !")); z.etage = n.min(3); z.boum(5.); } "badaboum" => { z.jouer(false); for i in 0..8 { z.r(220. + z.s.hasard() * 160., 110., 0.06, 0.2, i as f64 * 0.07 + z.s.hasard() * 0.03); } voix(&z.s, &[75., 60., 120.], 0.8, 0.4, 0.); for (i, n) in [60., 59., 58., 57.].into_iter().enumerate() { wah(&z.s, n, if i == 3 { 0.9 } else { 0.27 }, 0.26, la(0.25 + i as f64 * 0.3)); } c.gros("Badaboum !"); }
            "fin" => { let (m, n) = (f.n(0), f.n(1)); let neuf = c.record(m); z.fanfare(neuf); c.vue.phase = Phase::Fin; c.taire(); c.fiche(Fiche { titre: format!("{} m", nf(m)), record: if neuf { "Nouveau record !".into() } else { ton_record(c) }, lignes: vec![format!("{} objet{} posé{}", nf(n), s(n), s(n))], rangs: vec![vec![principal("rejouer", "Rejouer"), quitter()]], ..Fiche::default() }); } _ => {} } }
        if c.vue.phase == Phase::Jeu { c.vue.capsules = vec![jauge("gauche", "coeur", self.t[1] as u32, 3), capsule("centre", "", format!("{} m", nf(self.t[0])))]; if c.best > 0. { c.vue.capsules.push(capsule("droite", "etoile", format!("{} m", nf(c.best)))); } } self.z.suivre();
    }
    fn sortir(&mut self, c: &mut Cadre) { c.record(self.t[0]); self.z.jouer(false); }
    fn robot(&mut self, a: f64) { self.p.robot(if a < 0. { -1. } else { 0.9 - a }); }
}
