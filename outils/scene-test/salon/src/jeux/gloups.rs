//! Gloups : une chenille gourmande dans un potager. Repris de games/gloups/jeu.js et musique.js ; l'orchestre accélère avec elle.
use crate::{cadre::*, son::*}; use gloups::Jardin; use vivant::Regles;
/// contre quoi elle s'est cognée : le muret, les quatre obstacles, sa queue
const CHOCS: [(&str, &str); 6] = [("Boing !", "Le muret, lui, n’a pas bougé."), ("Bonk !", "Le champignon était là avant."), ("Bonk !", "Le caillou va très bien."), ("Bonk !", "Le pot de fleurs va très bien."), ("Bonk !", "La souche n’a rien senti."), ("Aïe, ma queue !", "Une queue, ce n’est pas un fruit.")];
const AIR: [[u8; 64]; 2] = [
    [76, 0, 79, 0, 81, 79, 76, 0, 74, 0, 76, 0, 72, 0, 0, 0, 77, 0, 81, 0, 84, 0, 81, 0, 83, 0, 81, 0, 79, 0, 0, 0, 84, 0, 83, 81, 79, 0, 76, 0, 77, 0, 81, 0, 79, 0, 76, 0, 74, 0, 77, 0, 76, 0, 74, 0, 72, 0, 0, 67, 72, 0, 0, 0],
    [72, 76, 79, 0, 84, 0, 79, 0, 81, 0, 84, 81, 76, 0, 0, 0, 81, 0, 77, 0, 72, 77, 81, 0, 79, 0, 74, 0, 71, 0, 0, 0, 76, 0, 76, 77, 79, 0, 81, 0, 84, 0, 81, 77, 81, 0, 0, 0, 79, 77, 74, 0, 71, 0, 74, 0, 72, 0, 76, 0, 72, 0, 0, 0]];
const ACC: [[f64; 3]; 8] = [[48., 64., 67.], [45., 60., 64.], [41., 60., 65.], [43., 59., 65.], [45., 60., 64.], [41., 60., 65.], [43., 59., 65.], [48., 64., 67.]]; const GAM: [f64; 10] = [72., 74., 76., 79., 81., 84., 86., 88., 91., 93.];
const CHENILLE: u32 = 0; const PAPILLON: u32 = 2;
/// trois timbres ronds ; `o` porte volume, durée, moment et sortie
fn marimba(s: &Son, m: f64, o: Ton) { let f = midi(m); s.ton(Ton { f, attaque: 0.008, salle: true, ..o }); s.ton(Ton { f: f * 4., dur: o.dur * 0.16, vol: o.vol * 0.1, attaque: 0.005, ..o }); }
fn flute(s: &Son, m: f64, o: Ton) { let f = midi(m); s.ton(Ton { f, attaque: 0.045, salle: true, ..o }); s.ton(Ton { f: f * 2., dur: o.dur * 0.8, vol: o.vol * 0.12, attaque: 0.06, ..o }); }
fn basse(s: &Son, m: f64, o: Ton) { let f = midi(m); s.ton(Ton { f, attaque: 0.02, ..o }); s.ton(Ton { f: f * 2., dur: o.dur * 0.7, vol: o.vol * 0.4, attaque: 0.02, ..o }); }
struct Zic { s: Son, seq: Mesure, va: bool, mode: u32, pas: f64, tour: usize, n: usize }
impl Zic {
    fn jouer(&mut self, oui: bool) { self.va = oui; self.seq.arreter(); }
    fn suivre(&mut self) { if !self.va { return; } self.seq.bpm = match self.mode { PAPILLON => 132., CHENILLE => (24. / self.pas.max(0.05)).min(168.).round(), _ => 100. }; let (s, mode, tour, d) = (self.s.clone(), self.mode, self.tour, 30. / self.seq.bpm); self.seq.suivre(&self.s, |n, t| pas(&s, mode, tour, n as usize, d, t)); }
    fn t(&self, f: f64, vers: f64, dur: f64, vol: f64, at: f64) { self.s.ton(Ton { f, vers, dur, vol, at, ..TON }); }
    fn tri(&self, f: f64, vers: f64, dur: f64, vol: f64, at: f64) { self.s.ton(Ton { f, vers, dur, vol, at, forme: Forme::Triangle, ..TON }); }
    fn b(&self, filtre: Filtre, f: f64, dur: f64, vol: f64, at: f64) { self.s.bruit(Bruit { filtre, f, dur, vol, at, ..BRUIT }); }
    fn m(&self, m: f64, vol: f64, dur: f64, at: f64) { marimba(&self.s, m, Ton { vol, dur, at, ..TON }); }
    fn suivante(&mut self) -> f64 { self.n += 1; GAM[(self.n - 1) % 10] }
    fn fait(&mut self, f: &Fait) { match f.nom.as_str() {
        "gloups" => { self.t(250., 560., 0.08, 0.26, 0.); self.t(470., 130., 0.15, 0.3, 0.08); self.b(Filtre::Bande, 1800., 0.05, 0.12, 0.); let m = self.suivante(); self.m(m, 0.2, 0.5, 0.03); } "nectar" => { let m = self.suivante() + 5.; self.m(m, 0.17, 0.5, 0.); } "etoile" => for (i, m) in [79., 84., 88., 91., 96.].into_iter().enumerate() { self.m(m, 0.14, 0.5, i as f64 * 0.055); },
        "citron" | "acide" => { self.tri(900., 1700., 0.1, 0.13, 0.08); self.tri(1600., 500., 0.28, 0.13, 0.18); for i in 0..4 { let i = i as f64; self.t(500. - i * 60., 900. - i * 80., 0.06, 0.16, 0.3 + i * 0.07); } } "dodo" => for (i, m) in [79., 76., 72., 67.].into_iter().enumerate() { self.s.ton(Ton { f: midi(m), dur: 0.5, vol: 0.14, at: i as f64 * 0.13, salle: true, ..TON }); },
        "bout" => self.t(320., 640., 0.07, 0.1, 0.), "virage" => self.b(Filtre::Bande, 1300., 0.025, 0.045, 0.), "pousse" => { self.tri(120., 210., 0.22, 0.09, 0.); self.b(Filtre::Grave, 700., 0.16, 0.06, 0.); } "bulle" => self.t(700., 1100., 0.12, 0.06, 0.), "hic" => self.tri(420., 900., 0.07, 0.07, 0.), "naissance" => { self.t(200., 900., 0.22, 0.2, 0.); self.t(600., 1200., 0.1, 0.14, 0.2); }
        "cocon" => { for i in 0..12 { let i = i as f64; self.tri(300. + i * 60., 420. + i * 70., 0.09, 0.1, i * 0.09); } for i in 0..5 { let i = i as f64; self.b(Filtre::Bande, 900. + i * 200., 0.07, 0.1, 1.4 + i * 0.22); } } "papillon" => for i in 0..12 { self.m(48. + [0., 4., 7.][i % 3] + 12. * (i / 3) as f64, 0.15, 0.8, i as f64 * 0.06); },
        "mort" => { let c = f.n(0) as usize; if c == 5 { self.tri(700., 1300., 0.16, 0.2, 0.); self.tri(1300., 500., 0.3, 0.2, 0.16); } else { self.b(Filtre::Grave, 900., 0.08, 0.4, 0.); self.t(if c == 0 { 150. } else { 420. }, 60., 0.2, 0.5, 0.); } for i in 0..7 { let v = 0.22 * 0.82f64.powi(i); let i = i as f64; self.tri(170. + i * 25., 420. + i * 30., 0.09, v, 0.2 + i * 0.13); self.tri(420. + i * 30., 190., 0.1, v * 0.8, 0.29 + i * 0.13); } for (i, f) in [1500., 1700., 1450., 1650., 1500.].into_iter().enumerate() { self.t(f, f * 1.12, 0.09, 0.04, 0.9 + i as f64 * 0.14); } } _ => {} } }
}
fn pas(s: &Son, mode: u32, tour: usize, n: usize, d: f64, t: f64) {
    let (i, a, tr, air) = (n % 64, ACC[n % 64 / 8], [0., 2., -3., 5.][tour % 4], &AIR[n / 64 % 2]); let o = |vol, dur| Ton { vol, dur, t: Some(t), bus: Bus::Musique, ..TON }; let bruit = |f, dur, vol| s.bruit(Bruit { filtre: Filtre::Bande, f, dur, vol, t: Some(t), bus: Bus::Musique, ..BRUIT });
    if mode != CHENILLE { let l = [a[0] + 12., a[1], a[2], a[1] + 12., a[2] + 12., a[1] + 12., a[2], a[1]]; marimba(s, l[i % 8] + tr, o(0.2, 0.7)); if i % 8 == 0 { for m in a { s.ton(Ton { f: midi(m + 12. + tr), attaque: 0.25, salle: true, ..o(0.07, d * 8.) }); } } if mode == PAPILLON && air[i] > 0 { flute(s, air[i] as f64 + tr, o(0.16, d * 2.4)); } return; }
    if i % 4 == 0 { basse(s, if i % 8 > 0 { a[0] - 5. } else { a[0] } + tr, o(0.3, 0.5)); } if i % 4 == 2 { for m in &a[1..] { marimba(s, m + tr, o(0.11, 0.3)); } } if air[i] > 0 { flute(s, air[i] as f64 + tr, o(0.22, d * if air[(i + 1) % 64] > 0 { 1.5 } else { 2.6 })); }
    bruit(4500., 0.025, if i % 2 > 0 { 0.022 } else { 0.01 }); if tour > 0 && i % 8 == 4 { bruit(1300., 0.06, 0.06); } if tour > 0 && i % 8 == 0 { s.ton(Ton { f: 120., vers: 50., ..o(0.3, 0.13) }); } if tour > 1 && i % 2 > 0 { s.ton(Ton { f: midi(a[1 + i / 2 % 2] + 24. + tr), salle: true, ..o(0.06, 0.12) }); }
}
struct Gloups { p: Jardin, z: Zic, sens: Option<usize>, mort: usize, neuf: bool }
pub fn ouvrir(o: &[u8], graine: u64, c: &mut Cadre) -> super::Ouvert { let mut p = gloups::ouvrir(o, graine, false, 16. / 9.)?; p.fenetre(800., 450.); /* des marges à la mesure du tableau de bord */ Ok((Decor::Monde(p.dessus()), Box::new(Gloups { p, z: Zic { s: c.son.clone(), seq: Mesure::nouvelle(120., 2.), va: false, mode: 0, pas: 0.2, tour: 0, n: 0 }, sens: None, mort: 0, neuf: false }))) }
fn ton_record(c: &Cadre) -> String { if c.best > 0. { format!("Ton record : {}", nf(c.best)) } else { String::new() } }
impl Jeu for Gloups {
    fn image(&mut self) -> Image<'_> { let (i, ombres) = (self.p.image(), self.p.ombres()); Image::Monde { m: self.p.monde(), i, ombres } }
    fn accueil(&mut self, c: &mut Cadre) -> Fiche { c.vue.capsules.clear(); Fiche { titre: "Gloups".into(), lignes: vec!["Mange des fruits, grandis…".into(), "et deviens papillon !".into()], gestes: vec![geste("manche", "tourner"), geste("etoile", "+10, vite !"), geste("myrtille", "ralentit"), geste("citron", "raccourcit")], record: ton_record(c), rangs: vec![vec![principal("jouer", "Jouer"), quitter()]], ..Fiche::default() } }
    fn commencer(&mut self, _: &mut Cadre) { self.p.commencer(); self.sens = None; self.z.jouer(true); }
    fn pause(&mut self, oui: bool, _: &mut Cadre) { self.p.pause(oui); self.sens = None; self.z.jouer(!oui); }
    fn avancer(&mut self, dt: f64, k: &Commandes, aspect: f64, c: &mut Cadre) {
        // 0 droite, 1 bas, 2 gauche, 3 haut ; une touche brève compte, le manche ne parle que s'il change de côté
        if c.vue.phase == Phase::Jeu { let breve = [Touche::Droite, Touche::Bas, Touche::Gauche, Touche::Haut].iter().position(|t| k.neuve(*t)); let (x, y) = k.pousse(); let s = if x.hypot(y) < 0.45 { None } else if x.abs() > y.abs() * 1.15 { Some(if x > 0. { 0 } else { 2 }) } else if y.abs() > x.abs() * 1.15 { Some(if y > 0. { 1 } else { 3 }) } else { self.sens }; if let Some(b) = breve { self.p.tourner(b); } else if let Some(v) = s && s != self.sens { self.p.tourner(v); } self.sens = s; }
        self.p.avancer(dt, 0, aspect); let l = lire_faits(&self.p.faits());
        for f in l { self.z.fait(&f); let ici = |i: usize| ((f.n(i) + 1.) / 2., (1. - f.n(i + 1)) / 2.); let mut e = |t: &str, i: usize, gros: bool| { let (x, y) = ici(i); c.envol(t.into(), x, y, gros, false); }; match f.nom.as_str() { "un" => e("+1", 0, false), "etoile" => e("+10", 0, true), "citron" => e("+3", 0, false), "acide" => e("Acide !", 0, false), "dodo" => e("Tout doux…", 0, false), "papillon" => e("Papillon !", 0, true), "nectar" => e("+2", 0, false),
            "mort" => { self.mort = (f.n(0) as usize).min(5); e(CHOCS[self.mort].0, 1, true); self.neuf = c.record(f.n(3)); self.z.jouer(false); }
            "fin" => { let score = f.n(0); let neuf = self.neuf; c.vue.phase = Phase::Fin; c.taire(); for (i, m) in if neuf { &[60., 64., 67., 72., 76., 79., 84.][..] } else { &[67., 72.] }.iter().enumerate() { self.z.m(*m, 0.2, 0.8, i as f64 * 0.1); } let metas = if f.n(2) > 0. { format!(", {} papillon{}", f.n(2), s(f.n(2))) } else { String::new() }; c.fiche(Fiche { titre: nf(score), record: if neuf { "Nouveau record !".into() } else { ton_record(c) }, lignes: vec![CHOCS[self.mort].1.into(), format!("{} fruit{}{metas}, longueur {}", f.n(1), s(f.n(1)), f.n(3))], rangs: vec![vec![principal("rejouer", "Rejouer"), quitter()]], ..Fiche::default() }); } _ => {} } }
        if c.vue.phase == Phase::Jeu { let t = self.p.tableau(); let vol = t[3] == 1. || t[3] == 2.; c.vue.capsules = vec![capsule("gauche", "fruit", nf(t[0])), Capsule { part: Some((t[2] * 100.).round() / 100.), ..capsule("centre", if vol { "papillon" } else { "chenille" }, if t[3] > 1. || vol { String::new() } else { format!("{}", t[1]) }) }]; if c.best > 0. { c.vue.capsules.push(capsule("droite", "etoile", nf(c.best))); } c.voile("#4a63e0", if t[4] > 0. { 0.55 } else { 0. }); (self.z.mode, self.z.pas, self.z.tour) = (t[3] as u32, t[5], t[6] as usize); self.z.suivre(); }
    }
    fn sortir(&mut self, c: &mut Cadre) { if c.vue.phase == Phase::Pause { c.record(self.p.tableau()[0]); } self.z.jouer(false); }
    fn robot(&mut self, a: f64) { self.p.auto = a >= 0.; }
}
