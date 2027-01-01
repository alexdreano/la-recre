//! Hop : une gerboise court, saute et rebondit à travers cinq mondes. Repris de games/hop/jeu.js et musique.js. Modèle des jeux qui changent de lieu et jouent des musiques enregistrées.
use crate::{cadre::*, son::*}; use hop::{BAS, DROITE, GAUCHE, Partie, SAUT}; use serde::{Deserialize, Serialize};
/// nom du fichier et de l'air, titre, couleur, fichier, tonique
pub const MONDES: [(&str, &str, &str, &str, f64); 5] = [("clairiere", "La clairière", "#8fe08a", "clairiere-complet.bin", 2.), ("vent", "Le grand vent", "#ffb08a", "vent-complet.bin", 7.), ("glace", "Le lac gelé", "#8fe6f2", "glace-complet.bin", 7.), ("grotte", "La grotte", "#b79bff", "grotte-complet.bin", 0.), ("fete", "La fête", "#ff8fb1", "fete-complet.bin", 5.)];
const AIRS: [(&str, f64); 5] = [("clairiere", 32. * 4. * 60. / 92.), ("vent", 48. * 3. * 60. / 108.), ("glace", 24. * 4. * 60. / 72.), ("grotte", 24. * 4. * 60. / 66.), ("fete", 64.)];
const GAM: [f64; 10] = [60., 62., 64., 67., 69., 72., 74., 76., 79., 81.]; /// une grande étoile vaut dix petites
const GRANDE: u32 = 10; const COEURS: u32 = 3;
/// « hop:mondes », comme sur le site : le dernier monde ouvert, les étoiles de chacun, les trois grandes de chacun
#[derive(Serialize, Deserialize, Default, Clone)] #[serde(default)] struct Gardees { f: usize, e: Vec<u32>, g: Vec<Vec<u32>> }
impl Gardees { fn lire(t: Option<&str>) -> Gardees { let mut p: Gardees = t.and_then(|t| serde_json::from_str(t).ok()).unwrap_or_default(); p.e.resize(5, 0); p.g.resize(5, vec![]); for g in &mut p.g { g.resize(3, 0); } p.f = p.f.min(4); p } fn bits(&self, i: usize) -> u32 { self.g[i].iter().enumerate().fold(0, |a, (k, v)| a | ((*v > 0) as u32) << k) } fn total(&self) -> f64 { (self.e.iter().sum::<u32>() + GRANDE * (0..5).map(|i| self.bits(i).count_ones()).sum::<u32>()) as f64 } }
pub fn depart(g: &super::Garde) -> usize { Gardees::lire(g.get("hop:mondes").map(|s| s.as_str())).f }
struct Hop { p: Partie, s: Son, d: Disque, g: Gardees, i: usize, /// jouer dès l'arrivée
    lance: bool, t: Vec<f64> }
pub fn ouvrir(o: &[u8], graine: u64, c: &mut Cadre) -> super::Ouvert {
    let g = Gardees::lire(c.lire("hop:mondes")); let i = g.f; c.ici(MONDES[i].0); let p = hop::ouvrir(o, graine, false, 16. / 9.)?; let mut h = Hop { p, s: c.son.clone(), d: Disque::nouveau(&c.son, "hop", &AIRS, 1.2), g, i, lance: false, t: vec![0.; 11] }; h.installer(); Ok((Decor::Monde(vec![]), Box::new(h)))
}
fn etoiles(n: f64) -> String { format!("{} étoile{}", nf(n), s(n)) }
impl Hop {
    fn installer(&mut self) { self.d.air(MONDES[self.i].0); self.p.deja(self.g.bits(self.i)); self.t = vivant::Regles::tableau(&self.p); }
    fn sauver(&mut self, c: &mut Cadre) -> bool { c.ecrire("hop:mondes", serde_json::to_string(&self.g).unwrap_or_default()); c.record(self.g.total()) }
    fn aller(&mut self, i: usize, c: &mut Cadre) { if i != self.i { self.i = i; c.aller(MONDES[i].0); } }
    fn lancer(&mut self, c: &mut Cadre) { self.p.commencer(); self.d.niveau(0.95); c.gros(MONDES[self.i].1); }
    /* ── Bruitages : tout en rondeur, dans la tonalité du morceau ── */
    fn note(&self, n: f64, vol: f64, at: f64, dur: f64) { let f = midi(n + MONDES[self.i].4); self.s.ton(Ton { f, dur, vol, at, attaque: 0.008, salle: true, ..TON }); self.s.ton(Ton { f: f * 2., dur: dur * 0.4, vol: vol * 0.16, at, attaque: 0.006, ..TON }); }
    fn suite(&self, l: &[f64], vol: f64, ecart: f64, dur: f64) { for (i, n) in l.iter().enumerate() { self.note(*n, vol, i as f64 * ecart, dur); } }
    fn r(&self, f: f64, vers: f64, dur: f64, vol: f64, at: f64, attaque: f64) { self.s.ton(Ton { f, vers, dur, vol, at, attaque, ..TON }); }
    fn b(&self, f: f64, vers: f64, dur: f64, vol: f64, at: f64, attaque: f64) { self.s.bruit(Bruit { filtre: Filtre::Grave, f, vers, dur, vol, at, attaque, ..BRUIT }); }
    fn bruiter(&self, f: &Fait) { match f.nom.as_str() {
        "saut" => { self.r(260., 470., 0.17, 0.17, 0., 0.012); self.b(900., 0., 0.1, 0.035, 0., 0.02); } "pose" => self.b(480., 0., 0.07, (f.n(0) * 0.009).min(0.16), 0., 0.002), "pas" => self.s.pas(),
        "boing" => { let k = f.oui(0); self.r(150., if k { 560. } else { 430. }, 0.36, 0.3, 0., 0.01); self.r(226., if k { 840. } else { 640. }, 0.26, 0.07, 0.03, 0.015); } "pouic" => { self.r(420., 190., 0.12, 0.2, 0., 0.006); self.r(280., 620., 0.2, 0.16, 0.08, 0.015); self.b(800., 0., 0.07, 0.09, 0., 0.002); }
        "etoile" => self.note(GAM[(f.n(0) as usize).min(9)], 0.12, 0., 0.5), "grande" => self.suite(&[60., 64., 67., 72., 76., 79.], 0.13, 0.09, 1.), "aie" => { self.r(330., 130., 0.26, 0.22, 0., 0.008); self.b(600., 0., 0.12, 0.14, 0., 0.002); } "reprise" => self.suite(&[60., 64., 67., 72.], 0.15, 0.1, 0.9), "lampe" => self.suite(&[55., 60., 64., 67., 72.], 0.12, 0.12, 1.2),
        "plouf" => { self.r(400., 100., 0.45, 0.17, 0., 0.02); self.b(900., 200., 0.4, 0.17, 0.12, 0.002); } "secret" => self.suite(&[60., 62., 67., 69., 74., 76.], 0.11, 0.1, 1.1),
        "cloche" => { let f = midi(60. + MONDES[self.i].4); for k in 0..3 { let k = k as f64; for (m, v) in [(1., 0.2), (2., 0.07), (3., 0.025)] { self.s.ton(Ton { f: f * m, dur: 2.2 / m, vol: v * (1. - k * 0.2), at: k * 0.65, attaque: 0.01, salle: true, ..TON }); } } for (i, n) in [60., 64., 67., 72., 76., 72., 76., 79.].into_iter().enumerate() { self.note(n, 0.12, 0.15 + i as f64 * 0.15, 1.1); } } _ => {} } }
}
impl Jeu for Hop {
    fn image(&mut self) -> Image<'_> { Image::Vivant(&mut self.p) }
    fn accueil(&mut self, c: &mut Cadre) -> Fiche {
        self.p.accueil(); self.t = vivant::Regles::tableau(&self.p); self.d.niveau(0.75); c.vue.capsules.clear(); let i = self.i;
        let l = MONDES.iter().enumerate().map(|(k, m)| option(format!("monde:{k}"), &format!("{}", k + 1), k == i).couleur(m.2).etoiles(self.g.bits(k)).ferme(k > self.g.f)).collect();
        Fiche { titre: "Hop".into(), lignes: vec![format!("{} : {} sur {}", MONDES[i].1, etoiles(self.g.e[i] as f64), self.t[1])], gestes: vec![geste("cote", "courir"), geste("a", "sauter, et plus haut en appuyant longtemps")], record: if c.best > 0. { format!("Ton record : {}", etoiles(c.best)) } else { String::new() }, rangs: vec![l, vec![principal("jouer", "Jouer"), quitter()]], ..Fiche::default() }
    }
    fn commencer(&mut self, c: &mut Cadre) { self.lancer(c); }
    fn choix(&mut self, id: &str, c: &mut Cadre) { if let Some(k) = id.strip_prefix("monde:").and_then(|k| k.parse().ok()) { self.aller(k, c); } else if id == "suivant" { self.lance = true; c.vue.fiche = None; self.aller((self.i + 1).min(4), c); } }
    fn quitter_lieu(&mut self) { self.p.quitter(); }
    fn arriver(&mut self, _: &str, c: &mut Cadre) { self.p.monter(self.i); self.installer(); if std::mem::take(&mut self.lance) { c.vue.phase = Phase::Jeu; c.taire(); self.lancer(c); } else { let f = self.accueil(c); let foyer = (0, self.i); c.fiche(f); if let Some(f) = &mut c.vue.fiche { f.foyer = foyer; } } }
    fn pause(&mut self, oui: bool, _: &mut Cadre) { self.p.pause(oui); self.d.niveau(if oui { 0.22 } else { 0.95 }); }
    fn fiche_pause(&self, _: &Cadre) -> Fiche { Fiche { titre: "Pause".into(), rangs: vec![vec![principal("reprendre", "Reprendre"), bouton("recommencer", "Recommencer"), bouton("accueil", "Mondes"), quitter()]], ..Fiche::default() } }
    fn avancer(&mut self, dt: f64, k: &Commandes, aspect: f64, c: &mut Cadre) {
        use vivant::Regles; let mut t = 0; if c.vue.phase == Phase::Jeu { let [g, d, _, b] = k.sens(); t = g as u32 * GAUCHE | d as u32 * DROITE | (b && !g && !d) as u32 * BAS | (k.tient(Touche::A) || k.tient(Touche::B) || k.tient(Touche::Haut)) as u32 * SAUT; }
        self.p.avancer(dt, t, aspect); self.t = self.p.tableau(); let i = self.i;
        for f in lire_faits(&self.p.faits()) { self.bruiter(&f); match f.nom.as_str() {
            "secret" => c.mot("Passage secret !"), "grande" => { self.g.g[i][(f.n(0) as usize).min(2)] = 1; self.sauver(c); c.gros("Grande étoile !"); } "ferme" => c.vue.iris = true, "ouvre" => c.vue.iris = false, "cloche" => self.d.niveau(0.4),
            "fin" => { let (n, tout) = (f.n(0), f.n(1)); self.g.e[i] = self.g.e[i].max(n as u32); self.g.f = self.g.f.max((i + 1).min(4)); let avant = c.best; self.sauver(c); c.vue.phase = Phase::Fin; c.taire(); self.d.niveau(0.7); let dernier = i == 4; let complet = n == tout && self.g.bits(i) == 7;
                c.fiche(Fiche { titre: if dernier { "Tous les mondes sont en fête !" } else if complet { "Tout trouvé, bravo !" } else { "Monde réussi !" }.into(), bilan: (0..3).map(|k| (self.g.bits(i) >> k & 1 > 0, format!("Grande étoile {}", k + 1))).collect(), lignes: vec![format!("{} sur {tout}", etoiles(n))], record: if c.best > avant { format!("Nouveau record : {} !", etoiles(c.best)) } else { format!("Ton record : {}", etoiles(c.best)) }, rangs: vec![if dernier { vec![principal("rejouer", "Rejouer"), bouton("accueil", "Mondes"), quitter()] } else { vec![principal("suivant", "Monde suivant"), bouton("rejouer", "Rejouer"), quitter()] }], ..Fiche::default() }); }
            _ => {} } }
        if c.vue.phase == Phase::Jeu { let g = self.t[3] as u32; c.vue.capsules = vec![capsule("gauche", "etoile", nf(self.t[0])), jauge("centre", "grande", g.count_ones(), 3), jauge("droite", "coeur", self.t[2] as u32, COEURS)]; }
    }
    fn sortir(&mut self, c: &mut Cadre) { self.sauver(c); }
    fn robot(&mut self, a: f64) { if a >= 0. { self.p.robot(); } }
}
